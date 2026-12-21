"use client";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { login, type AuthState } from "../actions";
import { Button, Field, Notice } from "@/components/Field";

export function LoginForm() {
  const params = useSearchParams();
  const linkError = params.get("error") === "link" ? "That link has expired. Please log in or sign up again." : undefined;
  const [state, action, pending] = useActionState<AuthState, FormData>(login, { error: linkError });
  return (
    <form action={action} className="space-y-4">
      <Notice {...state} />
      <input type="hidden" name="next" value={params.get("next") ?? ""} />
      <Field label="Email" name="email" type="email" required />
      <Field label="Password" name="password" type="password" required />
      <Button pending={pending}>Log in</Button>
    </form>
  );
}
