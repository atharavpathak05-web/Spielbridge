import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripe } from "@/lib/stripe";
import { env } from "@/lib/env";

/** Starts a Stripe Checkout for a product (default: the €99 Pathway Plan). */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return NextResponse.redirect(new URL("/login?next=/dashboard", request.url), 303);

  const form = await request.formData();
  const productId = String(form.get("product_id") ?? "pathway_plan");

  const admin = createAdminClient();
  const [{ data: product }, { data: profile }, { data: alreadyPaid }] = await Promise.all([
    admin.from("products").select("*").eq("id", productId).eq("active", true).single(),
    admin.from("profiles").select("email").eq("id", userId).single(),
    admin.from("orders").select("id").eq("player_id", userId).eq("product_id", productId).eq("status", "paid").maybeSingle(),
  ]);
  if (!product || !profile) return NextResponse.json({ error: "Unknown product" }, { status: 400 });
  if (alreadyPaid) return NextResponse.redirect(new URL("/dashboard?paid=already", request.url), 303);

  const { data: order, error } = await admin.from("orders").insert({
    player_id: userId,
    product_id: product.id,
    amount_cents: product.price_cents,
    currency: product.currency,
  }).select("id").single();
  if (error || !order) return NextResponse.json({ error: "Could not create order" }, { status: 500 });

  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    customer_email: profile.email,
    client_reference_id: order.id,
    metadata: { order_id: order.id, player_id: userId, product_id: product.id },
    line_items: [{
      quantity: 1,
      price_data: {
        currency: product.currency,
        unit_amount: product.price_cents,
        product_data: { name: product.name, description: product.description ?? undefined },
      },
    }],
    success_url: `${env.siteUrl()}/dashboard?paid=1`,
    cancel_url: `${env.siteUrl()}/dashboard?paid=0`,
  });

  await admin.from("orders").update({ stripe_checkout_session_id: session.id }).eq("id", order.id);
  return NextResponse.redirect(session.url!, 303);
}
