"use client";
import Link from "next/link";
import { useActionState } from "react";
import { submitEnquiry, type EnquiryState } from "./actions";
import { Button, Field, Notice } from "@/components/Field";

export function ContactForm() {
  const [state, action, pending] = useActionState<EnquiryState, FormData>(submitEnquiry, {});
  if (state.message) return <Notice message={state.message} />;
  return (
    <form action={action} className="space-y-4">
      <Notice error={state.error} />
      <Field label="Name" name="name" required />
      <Field label="Email" name="email" type="email" required />
      <Field label="Phone / WhatsApp" name="phone" />
      <Field label="I'm interested in" name="route" options={[
        { value: "study", label: "Studying in Germany" },
        { value: "ausbildung", label: "Ausbildung" },
        { value: "skilled_work", label: "Skilled work" },
      ]} />
      <Field label="Message" name="message" type="textarea" />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="flex gap-2 text-sm">
        <input type="checkbox" name="consent" required />
        <span>I agree to the <Link href="/privacy" className="underline">privacy policy</Link>.</span>
      </label>
      <Button pending={pending}>Send</Button>
    </form>
  );
}
