import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/(auth)/actions";
import { ProfileForm } from "./ProfileForm";
import { DocumentUpload } from "./DocumentUpload";
import { deleteAccount, deleteDocument } from "./actions";

export const metadata = { title: "My dashboard · Spielbridge" };

const STAGE_LABEL: Record<string, string> = {
  enquiry: "Profile in progress",
  paid: "Paid: we're preparing your plan",
  plan_sent: "Plan delivered",
  applying: "Applying",
  enrolled: "Admission confirmed",
  club_matched: "Club matched",
  closed: "Closed",
};

export default function DashboardPage(props: PageProps<"/dashboard">) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <Suspense fallback={<p>Loading your dashboard…</p>}>
        <Dashboard searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/dashboard">["searchParams"] }) {
  const { supabase, profile } = await requireUser();
  const { paid } = await searchParams;
  const [{ data: documents }, { data: orders }, { data: product }] = await Promise.all([
    supabase.from("documents").select("id, kind, file_name, created_at").eq("player_id", profile.id).order("created_at"),
    supabase.from("orders").select("id, product_id, amount_cents, currency, status, paid_at").eq("player_id", profile.id).order("created_at", { ascending: false }),
    supabase.from("products").select("id, name, description, price_cents, currency").eq("id", "pathway_plan").single(),
  ]);
  const hasPlan = orders?.some((o) => o.product_id === "pathway_plan" && o.status === "paid");
  const money = (cents: number, cur: string) =>
    new Intl.NumberFormat("de-DE", { style: "currency", currency: cur }).format(cents / 100);

  return (
    <div className="space-y-10">
      <header className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Hi {profile.full_name ?? "there"}</h1>
          <p className="text-sm text-zinc-600">Status: {STAGE_LABEL[profile.stage] ?? profile.stage}</p>
        </div>
        <form action={logout}><button className="text-sm underline">Log out</button></form>
      </header>

      {paid === "1" && <p className="rounded-md bg-green-50 p-3 text-sm text-green-800">Thanks! Your payment is being confirmed. You&apos;ll get an email shortly.</p>}
      {paid === "0" && <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">Payment was cancelled. You can try again any time.</p>}

      {product && !hasPlan && (
        <section className="rounded-lg border border-green-700 p-5">
          <h2 className="text-lg font-semibold">{product.name}: {money(product.price_cents, product.currency)}</h2>
          <p className="mt-1 text-sm text-zinc-700">{product.description}</p>
          <form action="/api/checkout" method="post" className="mt-4">
            <input type="hidden" name="product_id" value={product.id} />
            <button className="rounded-md bg-green-700 px-4 py-2 text-sm font-semibold text-white">Get my Pathway Plan</button>
          </form>
        </section>
      )}

      <section>
        <h2 className="mb-4 text-lg font-semibold">My profile</h2>
        <ProfileForm profile={profile as never} />
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">My documents</h2>
        <ul className="mb-4 divide-y rounded-md border">
          {(documents ?? []).map((d) => (
            <li key={d.id} className="flex items-center justify-between px-3 py-2 text-sm">
              <span><b>{d.kind}</b> · {d.file_name}</span>
              <form action={deleteDocument}><input type="hidden" name="id" value={d.id} /><button className="text-red-700 underline">Remove</button></form>
            </li>
          ))}
          {!documents?.length && <li className="px-3 py-2 text-sm text-zinc-500">No documents yet.</li>}
        </ul>
        <DocumentUpload userId={profile.id} />
      </section>

      {!!orders?.length && (
        <section>
          <h2 className="mb-4 text-lg font-semibold">My payments</h2>
          <ul className="divide-y rounded-md border text-sm">
            {orders.map((o) => (
              <li key={o.id} className="flex justify-between px-3 py-2">
                <span>{o.product_id === "pathway_plan" ? "Pathway Plan" : o.product_id}</span>
                <span>{money(o.amount_cents, o.currency)} · {o.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-lg border border-zinc-200 p-5 text-sm">
        <h2 className="mb-2 font-semibold">My data</h2>
        <a href="/api/account/export" className="underline">Download all my data</a>
        <form action={deleteAccount} className="mt-4 flex flex-wrap items-center gap-2">
          <span>To delete your account and all data, type DELETE:</span>
          <input name="confirm" className="rounded border px-2 py-1" />
          <button className="rounded bg-red-700 px-3 py-1 font-semibold text-white">Delete account</button>
        </form>
      </section>
    </div>
  );
}
