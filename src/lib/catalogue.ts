import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/** Public, cookie-free client so catalogue pages can be cached. */
function publicClient() {
  return createClient(env.supabaseUrl(), env.supabaseAnonKey(), { auth: { persistSession: false } });
}

export async function getClubs() {
  "use cache";
  cacheLife("hours");
  cacheTag("clubs");
  const { data } = await publicClient().from("clubs")
    .select("id, name, district, league, website, training_days, accepts_international")
    .eq("active", true).order("district").order("name");
  return data ?? [];
}

export async function getProgrammes() {
  "use cache";
  cacheLife("hours");
  cacheTag("programmes");
  const { data } = await publicClient().from("programmes")
    .select("id, title, institution, city, degree, language, tuition_eur_per_semester, application_deadline, url")
    .eq("active", true).order("institution");
  return data ?? [];
}
