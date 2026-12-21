import { getProgrammes } from "@/lib/catalogue";

export const metadata = { title: "Study programmes in Berlin · Spielbridge" };

export default async function ProgrammesPage() {
  const programmes = await getProgrammes();
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-bold">Study programmes</h1>
      <ul className="grid gap-4 sm:grid-cols-2">
        {programmes.map((p) => (
          <li key={p.id} className="rounded-lg border p-4 text-sm">
            <h2 className="font-semibold">{p.url ? <a href={p.url} className="underline" target="_blank" rel="noreferrer">{p.title}</a> : p.title}</h2>
            <p>{p.institution}, {p.city}</p>
            <p className="text-zinc-600">
              {[p.degree, p.language && `taught in ${p.language}`,
                p.tuition_eur_per_semester != null && `€${p.tuition_eur_per_semester}/semester`,
                p.application_deadline && `deadline ${p.application_deadline}`].filter(Boolean).join(" · ")}
            </p>
          </li>
        ))}
      </ul>
      {!programmes.length && <p className="text-sm text-zinc-500">Programmes are being added.</p>}
    </main>
  );
}
