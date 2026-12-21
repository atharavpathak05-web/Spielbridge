"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";

import { STAGES } from "@/lib/stages";

export async function setStage(formData: FormData) {
  const { supabase } = await requireAdmin();
  const parsed = z.object({ id: z.uuid(), stage: z.enum(STAGES) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  await supabase.from("profiles").update({ stage: parsed.data.stage }).eq("id", parsed.data.id);
  revalidatePath("/admin");
  revalidatePath(`/admin/players/${parsed.data.id}`);
}

export async function addNote(formData: FormData) {
  const { supabase, profile } = await requireAdmin();
  const parsed = z.object({ player_id: z.uuid(), body: z.string().trim().min(1).max(5000) })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  await supabase.from("player_notes").insert({ ...parsed.data, author_id: profile.id });
  revalidatePath(`/admin/players/${parsed.data.player_id}`);
}

export async function markEnquiryHandled(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  await supabase.from("enquiries").update({ handled: true }).eq("id", id.data);
  revalidatePath("/admin");
}
