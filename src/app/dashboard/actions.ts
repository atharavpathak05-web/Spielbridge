"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export type FormState = { error?: string; message?: string };

const opt = z.string().trim().max(300).optional().transform((v) => (v ? v : null));
const optInt = z.string().optional().transform((v) => (v ? Number.parseInt(v, 10) : null))
  .refine((v) => v === null || Number.isFinite(v), "Please enter a number");

const profileSchema = z.object({
  full_name: z.string().trim().min(2, "Please enter your full name").max(120),
  phone: opt,
  date_of_birth: z.string().optional().transform((v) => (v ? v : null)),
  home_city: opt,
  home_state: opt,
  position: opt,
  playing_level: opt,
  current_club: opt,
  highlight_video_url: z.union([z.literal(""), z.url("Video link must be a full URL")]).optional()
    .transform((v) => (v ? v : null)),
  highest_qualification: opt,
  field_of_study: opt,
  graduation_year: optInt,
  english_level: opt,
  german_level: opt,
  target_route: z.enum(["study", "ausbildung", "skilled_work"]).default("study"),
  target_intake: opt,
  budget_eur: optInt,
  consent_marketing: z.string().optional().transform((v) => v === "on"),
});

export async function saveProfile(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, profile } = await requireUser();
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const dob = parsed.data.date_of_birth;
  if (dob) {
    const eighteen = new Date();
    eighteen.setFullYear(eighteen.getFullYear() - 18);
    if (new Date(dob) > eighteen) return { error: "Spielbridge is only for players aged 18 or over." };
  }

  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", profile.id);
  if (error) return { error: "Could not save your profile. Please try again." };
  revalidatePath("/dashboard");
  return { message: "Profile saved." };
}

const docSchema = z.object({
  kind: z.enum(["passport", "marksheet", "degree", "cv", "language_cert", "other"]),
  storage_path: z.string().min(1),
  file_name: z.string().min(1).max(200),
});

/** Called after the browser has uploaded the file to Storage. */
export async function recordDocument(input: z.input<typeof docSchema>): Promise<FormState> {
  const { supabase, profile } = await requireUser();
  const parsed = docSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid document." };
  if (!parsed.data.storage_path.startsWith(`${profile.id}/`)) return { error: "Invalid file path." };
  const { error } = await supabase.from("documents").insert({ ...parsed.data, player_id: profile.id });
  if (error) return { error: "Could not save the document." };
  revalidatePath("/dashboard");
  return { message: "Document uploaded." };
}

export async function deleteDocument(formData: FormData) {
  const { supabase, profile } = await requireUser();
  const id = String(formData.get("id") ?? "");
  const { data: doc } = await supabase.from("documents").select("storage_path")
    .eq("id", id).eq("player_id", profile.id).single();
  if (!doc) return;
  await supabase.storage.from("documents").remove([doc.storage_path]);
  await supabase.from("documents").delete().eq("id", id);
  revalidatePath("/dashboard");
}

/** GDPR: delete the account and every file and row linked to it. */
export async function deleteAccount(formData: FormData) {
  const { profile } = await requireUser();
  if (formData.get("confirm") !== "DELETE") return;
  const admin = createAdminClient();
  const { data: files } = await admin.storage.from("documents").list(profile.id, { limit: 1000 });
  if (files?.length) {
    await admin.storage.from("documents").remove(files.map((f) => `${profile.id}/${f.name}`));
  }
  // Deleting the auth user cascades to profiles, documents, orders and notes.
  await admin.auth.admin.deleteUser(profile.id);
  redirect("/?deleted=1");
}
