import { getClubs } from "@/lib/catalogue";

export const metadata = { title: "Berlin amateur clubs · Spielbridge" };

export default async function ClubsPage() {
  const clubs = await getClubs();
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold">Berlin amateur clubs</h1>
      <p className="mb-6 text-sm text-zinc-600">{clubs.length} clubs. Training times change each season, so always confirm with the club.</p>
      <table className="w-full text-left text-sm">
        <thead className="border-b"><tr><th className="py-2">Club</th><th>District</th><th>League</th><th>Training</th></tr></thead>
        <tbody>
          {clubs.map((c) => (
            <tr key={c.id} className="border-b">
              <td className="py-2">{c.website ? <a href={c.website} className="underline" target="_blank" rel="noreferrer">{c.name}</a> : c.name}</td>
              <td>{c.district ?? "-"}</td><td>{c.league ?? "-"}</td><td>{c.training_days ?? "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
