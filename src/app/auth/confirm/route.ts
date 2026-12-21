import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail, templates } from "@/lib/email/send";
import { env } from "@/lib/env";

/** Handles the link in the sign-up confirmation email. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  const code = params.get("code");
  const nextParam = params.get("next") ?? "/dashboard";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/dashboard";

  const supabase = await createClient();
  let ok = false;
  if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  } else if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  }
  if (!ok) return NextResponse.redirect(new URL("/login?error=link", request.url));

  // First confirmation: send welcome mail and alert the founders.
  if (type === "signup" || type === "email" || code) {
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (user?.email) {
      const { data: profile } = await createAdminClient()
        .from("profiles").select("full_name, created_at").eq("id", user.id).single();
      const isNew = profile && Date.now() - new Date(profile.created_at).getTime() < 7 * 864e5;
      if (isNew) {
        await sendEmail({ to: user.email, ...templates.welcome(profile.full_name) });
        await sendEmail({
          to: env.adminAlertEmails(),
          ...templates.adminAlert("New player sign-up", { name: profile.full_name, email: user.email }),
        });
      }
    }
  }
  return NextResponse.redirect(new URL(next, request.url));
}
