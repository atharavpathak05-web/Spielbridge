import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { addNote, setStage } from "../../actions";
import { STAGES } from "@/lib/stages";

export default function PlayerPage(props: PageProps<"/admin/players/[id]">) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <Link href="/admin" className="text-sm underline">← All players</Link>
      <Suspense fallback={<p>Loading…</p>}>
        <Player params={props.params} />
      </Suspense>
    </main>
  );
}

const FIELDS: [string, string][] = [
  ["email", "Email"], ["phone", "Phone"], ["date_of_birth", "Date of birth"], ["home_city", "City"], ["home_state", "State"],
  ["position", "Position"], ["playing_level", "Level"], ["current_club", "Club"], ["highlight_video_url", "Video"],
  ["highest_qualification", "Qualification"], ["field_of_study", "Field"], ["graduation_year", "Graduated"],
  ["english_level", "English"], ["german_level", "German"], ["target_route", "Route"], ["target_intake", "Start"],
  ["budget_eur", "Budget €"], ["consent_privacy_at", "Privacy consent"], ["consent_marketing", "Marketing OK"],
];

async function Player({ params }: { params: PageProps<"/admin/players/[id]">["params"] }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { data: p } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  if (!p) notFound();

  const [{ data: docs }, { data: notes }, { data: orders }] = await Promise.all([
    supabase.from("documents").select("*").eq("player_id", id).order("created_at"),
    supabase.from("player_notes").select("id, body, created_at, author:profiles!player_notes_author_id_fkey(full_name)")
      .eq("player_id", id).order("created_at", { ascending: false }),
    supabase.from("orders").select("*").eq("player_id", id).order("created_at", { ascending: false }),
  ]);
  // Short-lived download links for private files
  const links = docs?.length
    ? (await supabase.storage.from("documents").createSignedUrls(docs.map((d) => d.storage_path), 600)).data ?? []
    : [];

  return (
    <div className="mt-4 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">{p.full_name ?? p.email}</h1>
        <form action={setStage} className="flex gap-2">
          <input type="hidden" name="id" value={p.id} />
          <select name="stage" defaultValue={p.stage} className="rounded border px-2 py-1 text-sm">
            {STAGES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <button className="rounded bg-green-700 px-3 py-1 text-sm font-semibold text-white">Update stage</button>
        </form>
      </div>

      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {FIELDS.map(([k, label]) => (
          <div key={k} className="flex gap-2"><dt className="w-32 text-zinc-500">{label}</dt><dd>{String(p[k] ?? "-")}</dd></div>
        ))}
      </dl>

      <section>
        <h2 className="mb-2 font-semibold">Documents</h2>
        <ul className="text-sm">
          {(docs ?? []).map((d, i) => (
            <li key={d.id}>{d.kind}: {links[i]?.signedUrl ? <a href={links[i].signedUrl} className="underline" target="_blank" rel="noreferrer">{d.file_name}</a> : d.file_name}</li>
          ))}
          {!docs?.length && <li className="text-zinc-500">None uploaded.</li>}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Payments</h2>
        <ul className="text-sm">
          {(orders ?? []).map((o) => <li key={o.id}>{o.product_id} · €{(o.amount_cents / 100).toFixed(2)} · {o.status}</li>)}
          {!orders?.length && <li className="text-zinc-500">None.</li>}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Notes</h2>
        <form action={addNote} className="mb-4 space-y-2">
          <input type="hidden" name="player_id" value={p.id} />
          <textarea name="body" rows={3} required className="w-full rounded border p-2 text-sm" placeholder="Call notes, next steps…" />
          <button className="rounded bg-green-700 px-3 py-1 text-sm font-semibold text-white">Add note</button>
        </form>
        <ul className="space-y-2 text-sm">
          {(notes ?? []).map((n) => (
            <li key={n.id} className="rounded border p-2">
              <p className="whitespace-pre-wrap">{n.body}</p>
              <p className="mt-1 text-xs text-zinc-500">{(n.author as { full_name?: string } | null)?.full_name ?? "Admin"} · {new Date(n.created_at).toLocaleString("de-DE")}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
