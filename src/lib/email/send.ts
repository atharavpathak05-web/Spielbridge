import "server-only";
import { Resend } from "resend";
import { env } from "@/lib/env";

type Mail = { to: string | string[]; subject: string; html: string };

/** Sends an email via Resend. If no API key is set (local dev), logs instead. */
export async function sendEmail({ to, subject, html }: Mail) {
  const key = env.resendApiKey();
  const recipients = Array.isArray(to) ? to : [to];
  if (recipients.length === 0) return;
  if (!key) {
    console.info(`[email:dev] to=${recipients.join(",")} subject="${subject}"`);
    return;
  }
  const resend = new Resend(key);
  const { error } = await resend.emails.send({ from: env.emailFrom(), to: recipients, subject, html });
  if (error) console.error("[email] send failed", error);
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const layout = (body: string) =>
  `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:auto;color:#111">
    <h2 style="color:#0a7d3b">Spielbridge</h2>${body}
    <p style="color:#666;font-size:12px;margin-top:32px">Spielbridge · Berlin</p></div>`;

export const templates = {
  welcome: (name: string | null) => ({
    subject: "Welcome to Spielbridge",
    html: layout(`<p>Hi ${esc(name ?? "there")},</p>
      <p>Your account is ready. Complete your football and education profile so we can prepare your Pathway Plan.</p>
      <p><a href="${process.env.NEXT_PUBLIC_SITE_URL}/dashboard">Open your dashboard</a></p>`),
  }),
  paymentReceived: (name: string | null, amount: string) => ({
    subject: "Payment received: your Pathway Plan",
    html: layout(`<p>Hi ${esc(name ?? "there")},</p>
      <p>We received your payment of ${esc(amount)}. Our team will review your profile and send your Pathway Plan within 7 days.</p>
      <p>Please make sure your profile and documents are up to date.</p>`),
  }),
  enquiryReceived: (name: string) => ({
    subject: "We got your message",
    html: layout(`<p>Hi ${esc(name)},</p><p>Thanks for contacting Spielbridge. We usually reply within 2 working days.</p>`),
  }),
  adminAlert: (title: string, lines: Record<string, string | null | undefined>) => ({
    subject: `[Spielbridge] ${title}`,
    html: layout(
      `<p><strong>${esc(title)}</strong></p><ul>${Object.entries(lines)
        .map(([k, v]) => `<li>${esc(k)}: ${esc(v ?? "-")}</li>`)
        .join("")}</ul>`,
    ),
  }),
};
