import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-16">
      <h1 className="max-w-2xl text-4xl font-bold leading-tight">Study in Germany. Keep playing football.</h1>
      <p className="mt-4 max-w-xl text-lg text-zinc-700">
        Spielbridge helps Indian footballers aged 18+ get into a German university and find an amateur club in Berlin.
      </p>
      <div className="mt-8 flex gap-3">
        <Link href="/signup" className="rounded-md bg-green-700 px-5 py-3 font-semibold text-white">Create free profile</Link>
        <Link href="/contact" className="rounded-md border px-5 py-3 font-semibold">Talk to us</Link>
      </div>
      <ol className="mt-16 grid gap-6 sm:grid-cols-3">
        {[
          ["1. Build your profile", "Tell us about your football, education and budget. Free."],
          ["2. Get your Pathway Plan (€99)", "Programme shortlist, document checklist, timeline and club options, prepared by the founders."],
          ["3. Apply, arrive, play", "Apply with your plan and join a Berlin club when you arrive."],
        ].map(([t, d]) => (
          <li key={t} className="rounded-lg border p-5"><h2 className="font-semibold">{t}</h2><p className="mt-2 text-sm text-zinc-600">{d}</p></li>
        ))}
      </ol>
    </main>
  );
}
