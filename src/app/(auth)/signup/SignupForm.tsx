"use client";
import Link from "next/link";
import { useActionState } from "react";
import { signup, type AuthState } from "../actions";
import { Button, Field, Notice } from "@/components/Field";

export function SignupForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(signup, {});
  return (
    <form action={action} className="space-y-4">
      <Notice {...state} />
      <Field label="Full name" name="full_name" required />
      <Field label="Email" name="email" type="email" required />
      <Field label="Password" name="password" type="password" required />
      <label className="flex gap-2 text-sm"><input type="checkbox" name="adult" required /> I am 18 or older.</label>
      <label className="flex gap-2 text-sm">
        <input type="checkbox" name="consent" required />
        <span>I agree to the <Link href="/privacy" className="underline">privacy policy</Link> and to Spielbridge storing my data to prepare my plan.</span>
      </label>
      <Button pending={pending}>Create account</Button>
    </form>
  );
}
