"use server";

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail, templates } from "@/lib/email/send";
import { env } from "@/lib/env";

export type EnquiryState = { error?: string; message?: string };

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.email("Please enter a valid email"),
  phone: z.string().trim().max(40).optional().transform((v) => v || null),
  route: z.enum(["study", "ausbildung", "skilled_work"]).optional().or(z.literal("")).transform((v) => v || null),
  message: z.string().trim().max(3000).optional().transform((v) => v || null),
  consent: z.literal("on", { error: "Please accept the privacy policy" }),
  website: z.string().max(0).optional(), // honeypot: bots fill this hidden field
});

export async function submitEnquiry(_: EnquiryState, formData: FormData): Promise<EnquiryState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    if (parsed.error.issues.some((i) => i.path[0] === "website")) return { message: "Thanks, we'll be in touch." };
    return { error: parsed.error.issues[0].message };
  }
  const { name, email, phone, route, message } = parsed.data;
  const data = { name, email, phone, route, message };
  const { error } = await createAdminClient().from("enquiries")
    .insert({ ...data, consent_privacy_at: new Date().toISOString() });
  if (error) return { error: "Something went wrong. Please email us instead." };

  await sendEmail({ to: data.email, ...templates.enquiryReceived(data.name) });
  await sendEmail({
    to: env.adminAlertEmails(),
    ...templates.adminAlert("New enquiry", { name: data.name, email: data.email, phone: data.phone, route: data.route, message: data.message }),
  });
  return { message: "Thanks! We usually reply within 2 working days." };
}
