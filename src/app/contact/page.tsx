import { ContactForm } from "./ContactForm";

export const metadata = { title: "Contact · Spielbridge" };

export default function ContactPage() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-12">
      <h1 className="mb-2 text-2xl font-bold">Talk to the founders</h1>
      <p className="mb-6 text-sm text-zinc-600">Tell us about yourself and we&apos;ll get back to you.</p>
      <ContactForm />
    </main>
  );
}
