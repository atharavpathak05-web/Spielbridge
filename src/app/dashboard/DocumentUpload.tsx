"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { recordDocument } from "./actions";
import { Notice } from "@/components/Field";

const KINDS = [
  { value: "passport", label: "Passport" },
  { value: "marksheet", label: "10th / 12th marksheet" },
  { value: "degree", label: "Degree certificate" },
  { value: "cv", label: "CV / football CV" },
  { value: "language_cert", label: "Language certificate" },
  { value: "other", label: "Other" },
] as const;
const MAX_MB = 10;

export function DocumentUpload({ userId }: { userId: string }) {
  const [state, setState] = useState<{ error?: string; message?: string }>({});
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const file = data.get("file") as File | null;
    const kind = String(data.get("kind")) as (typeof KINDS)[number]["value"];
    if (!file || file.size === 0) return setState({ error: "Please choose a file." });
    if (file.size > MAX_MB * 1024 * 1024) return setState({ error: `Files must be under ${MAX_MB} MB.` });

    setBusy(true);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${userId}/${crypto.randomUUID()}-${safeName}`;
    const { error } = await createClient().storage.from("documents").upload(path, file);
    if (error) {
      setBusy(false);
      return setState({ error: "Upload failed. Please try again." });
    }
    setState(await recordDocument({ kind, storage_path: path, file_name: file.name }));
    setBusy(false);
    form.reset();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-3">
      <label className="text-sm font-medium">
        Type
        <select name="kind" className="mt-1 block rounded-md border border-zinc-300 px-2 py-2 text-sm">
          {KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
        </select>
      </label>
      <input type="file" name="file" accept=".pdf,.jpg,.jpeg,.png" className="text-sm" />
      <button disabled={busy} className="rounded-md bg-green-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
        {busy ? "Uploading…" : "Upload"}
      </button>
      <div className="w-full"><Notice {...state} /></div>
    </form>
  );
}
