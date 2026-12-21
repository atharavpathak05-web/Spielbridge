"use client";
import { useActionState } from "react";
import { saveProfile, type FormState } from "./actions";
import { Button, Field, Notice } from "@/components/Field";

type P = Record<string, string | number | boolean | null>;
const v = (p: P, k: string) => (p[k] as string | number | null) ?? "";

export function ProfileForm({ profile }: { profile: P }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfile, {});
  return (
    <form action={action} className="space-y-6">
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 font-semibold">About you</legend>
        <Field label="Full name" name="full_name" defaultValue={v(profile, "full_name")} required />
        <Field label="Phone / WhatsApp" name="phone" defaultValue={v(profile, "phone")} />
        <Field label="Date of birth" name="date_of_birth" type="date" defaultValue={v(profile, "date_of_birth")} />
        <Field label="Home city" name="home_city" defaultValue={v(profile, "home_city")} />
        <Field label="Home state" name="home_state" defaultValue={v(profile, "home_state")} />
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 font-semibold">Football</legend>
        <Field label="Position" name="position" defaultValue={v(profile, "position")}
          options={["Goalkeeper", "Defender", "Midfielder", "Forward"].map((x) => ({ value: x, label: x }))} />
        <Field label="Highest level played" name="playing_level" defaultValue={v(profile, "playing_level")}
          placeholder="e.g. state league, college, I-League 3" />
        <Field label="Current club" name="current_club" defaultValue={v(profile, "current_club")} />
        <Field label="Highlight video link" name="highlight_video_url" type="url" defaultValue={v(profile, "highlight_video_url")} />
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 font-semibold">Education and languages</legend>
        <Field label="Highest qualification" name="highest_qualification" defaultValue={v(profile, "highest_qualification")} placeholder="e.g. 12th, B.Com" />
        <Field label="Field of study" name="field_of_study" defaultValue={v(profile, "field_of_study")} />
        <Field label="Graduation year" name="graduation_year" type="number" defaultValue={v(profile, "graduation_year")} />
        <Field label="English level" name="english_level" defaultValue={v(profile, "english_level")} placeholder="e.g. IELTS 6.5" />
        <Field label="German level" name="german_level" defaultValue={v(profile, "german_level")}
          options={["None", "A1", "A2", "B1", "B2", "C1"].map((x) => ({ value: x, label: x }))} />
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 font-semibold">Your plan</legend>
        <Field label="Route" name="target_route" defaultValue={v(profile, "target_route")} required options={[
          { value: "study", label: "Study in Germany" },
          { value: "ausbildung", label: "Ausbildung (vocational training)" },
          { value: "skilled_work", label: "Skilled work" },
        ]} />
        <Field label="Target start" name="target_intake" defaultValue={v(profile, "target_intake")} placeholder="e.g. Winter 2027" />
        <Field label="Budget for the first year (€)" name="budget_eur" type="number" defaultValue={v(profile, "budget_eur")} />
      </fieldset>
      <label className="flex gap-2 text-sm">
        <input type="checkbox" name="consent_marketing" defaultChecked={Boolean(profile.consent_marketing)} />
        Send me occasional updates about trials and intakes.
      </label>
      <Notice {...state} />
      <Button pending={pending}>Save profile</Button>
    </form>
  );
}
