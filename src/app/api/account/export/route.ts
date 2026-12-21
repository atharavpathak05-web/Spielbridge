import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** GDPR: lets a player download everything we store about them as JSON. */
export async function GET() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const id = auth?.claims?.sub;
  if (!id) return NextResponse.json({ error: "Not logged in" }, { status: 401 });

  const [profile, documents, orders] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).single(),
    supabase.from("documents").select("kind, file_name, created_at").eq("player_id", id),
    supabase.from("orders").select("product_id, amount_cents, currency, status, created_at, paid_at").eq("player_id", id),
  ]);

  return new NextResponse(
    JSON.stringify({ profile: profile.data, documents: documents.data, orders: orders.data }, null, 2),
    {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": 'attachment; filename="spielbridge-my-data.json"',
        "Cache-Control": "no-store",
      },
    },
  );
}
