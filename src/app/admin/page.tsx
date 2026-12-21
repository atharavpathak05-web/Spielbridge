import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { markEnquiryHandled } from "./actions";

export const metadata = { title: "Admin · Spielbridge" };

import { STAGES } from "@/lib/stages";

export default function AdminPage(props: PageProps<"/admin">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-bold">Spielbridge admin</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <Admin searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function Admin({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const { supabase } = await requireAdmin();
  const { stage } = await searchParams;
  let query = supabase.from("profiles")
    .select("id, full_name, email, position, target_route, stage, created_at")
    .eq("role", "player").order("created_at", { ascending: false }).limit(500);
  if (typeof stage === "string" && (STAGES as readonly string[]).includes(stage)) query = query.eq("stage", stage);

  const [{ data: players }, { data: enquiries }, { data: paid }] = await Promise.all([
    query,
    supabase.from("enquiries").select("*").eq("handled", false).order("created_at", { ascending: false }),
    supabase.from("orders").select("amount_cents").eq("status", "paid"),
  ]);
  const revenue = (paid ?? []).reduce((s, o) => s + o.amount_cents, 0) / 100;

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-3 gap-4 text-center">
        <Stat label="Players" value={players?.length ?? 0} />
        <Stat label="Paid plans" value={paid?.length ?? 0} />
        <Stat label="Revenue" value={`€${revenue.toFixed(0)}`} />
      </div>

      <section>
        <div className="mb-3 flex flex-wrap gap-2 text-sm">
          <Link href="/admin" className="rounded border px-2 py-1">All</Link>
          {STAGES.map((s) => (
            <Link key={s} href={`/admin?stage=${s}`} className={`rounded border px-2 py-1 ${stage === s ? "bg-green-700 text-white" : ""}`}>{s}</Link>
          ))}
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b"><tr><th className="py-2">Name</th><th>Email</th><th>Position</th><th>Route</th><th>Stage</th><th>Joined</th></tr></thead>
          <tbody>
            {(players ?? []).map((p) => (
              <tr key={p.id} className="border-b">
                <td className="py-2"><Link href={`/admin/players/${p.id}`} className="underline">{p.full_name ?? "(no name)"}</Link></td>
                <td>{p.email}</td><td>{p.position ?? "-"}</td><td>{p.target_route}</td><td>{p.stage}</td>
                <td>{new Date(p.created_at).toLocaleDateString("de-DE")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Open enquiries ({enquiries?.length ?? 0})</h2>
        <ul className="space-y-3">
          {(enquiries ?? []).map((e) => (
            <li key={e.id} className="rounded border p-3 text-sm">
              <div className="flex justify-between">
                <b>{e.name} · {e.email}{e.phone ? ` · ${e.phone}` : ""}</b>
                <form action={markEnquiryHandled}><input type="hidden" name="id" value={e.id} /><button className="underline">Mark handled</button></form>
              </div>
              <p className="text-zinc-600">{e.route ?? "no route"} · {new Date(e.created_at).toLocaleString("de-DE")}</p>
              {e.message && <p className="mt-1 whitespace-pre-wrap">{e.message}</p>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return <div className="rounded-lg border p-4"><div className="text-2xl font-bold">{value}</div><div className="text-sm text-zinc-600">{label}</div></div>;
}
