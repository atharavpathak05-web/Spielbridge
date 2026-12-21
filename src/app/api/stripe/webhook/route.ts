import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail, templates } from "@/lib/email/send";

/**
 * Stripe calls this after a payment. In Stripe -> Developers -> Webhooks,
 * point an endpoint at https://<your-domain>/api/stripe/webhook and select
 * checkout.session.completed, checkout.session.async_payment_succeeded,
 * checkout.session.async_payment_failed and charge.refunded.
 */
export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await request.text(), signature, env.stripeWebhookSecret());
  } catch {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }

  const admin = createAdminClient();

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      if (session.payment_status !== "paid") break; // e.g. SEPA still processing
      const orderId = session.metadata?.order_id;
      if (!orderId) break;

      // Only the first time this order flips to paid.
      const { data: order } = await admin.from("orders")
        .update({
          status: "paid",
          paid_at: new Date().toISOString(),
          stripe_payment_intent_id: typeof session.payment_intent === "string" ? session.payment_intent : null,
        })
        .eq("id", orderId).neq("status", "paid")
        .select("player_id, amount_cents, currency").maybeSingle();
      if (!order) break;

      const { data: profile } = await admin.from("profiles")
        .select("email, full_name, stage").eq("id", order.player_id).single();
      if (profile?.stage === "enquiry") {
        await admin.from("profiles").update({ stage: "paid" }).eq("id", order.player_id);
      }
      const amount = new Intl.NumberFormat("de-DE", { style: "currency", currency: order.currency })
        .format(order.amount_cents / 100);
      if (profile) {
        await sendEmail({ to: profile.email, ...templates.paymentReceived(profile.full_name, amount) });
        await sendEmail({
          to: env.adminAlertEmails(),
          ...templates.adminAlert("New payment", { name: profile.full_name, email: profile.email, amount }),
        });
      }
      break;
    }
    case "checkout.session.async_payment_failed": {
      const orderId = event.data.object.metadata?.order_id;
      if (orderId) await admin.from("orders").update({ status: "failed" }).eq("id", orderId);
      break;
    }
    case "charge.refunded": {
      const pi = event.data.object.payment_intent;
      if (typeof pi === "string") {
        await admin.from("orders").update({ status: "refunded" }).eq("stripe_payment_intent_id", pi);
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
