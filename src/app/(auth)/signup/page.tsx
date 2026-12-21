import Link from "next/link";
import { SignupForm } from "./SignupForm";

export const metadata = { title: "Sign up · Spielbridge" };

export default function SignupPage() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-12">
      <h1 className="mb-6 text-2xl font-bold">Create your player account</h1>
      <SignupForm />
      <p className="mt-6 text-sm">Already have an account? <Link href="/login" className="underline">Log in</Link></p>
    </main>
  );
}
