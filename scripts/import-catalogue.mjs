#!/usr/bin/env node
// Import clubs or programmes from a CSV into Supabase.
// Usage:  node --env-file=.env.local scripts/import-catalogue.mjs clubs data/clubs.csv
//         node --env-file=.env.local scripts/import-catalogue.mjs programmes data/programmes.csv
// The CSV header row must use the column names from supabase/migrations/0001_init.sql.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const [table, file] = process.argv.slice(2);
if (!["clubs", "programmes"].includes(table) || !file) {
  console.error("Usage: import-catalogue.mjs <clubs|programmes> <file.csv>");
  process.exit(1);
}

function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((f) => f !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f !== "")) rows.push(row);
  return rows;
}

const [header, ...lines] = parseCsv(readFileSync(file, "utf8"));
const numeric = new Set(["tuition_eur_per_semester"]);
const bool = new Set(["accepts_international", "active"]);
const records = lines.map((cols) =>
  Object.fromEntries(header.map((h, i) => {
    const v = (cols[i] ?? "").trim();
    if (v === "") return [h, null];
    if (numeric.has(h)) return [h, Number(v)];
    if (bool.has(h)) return [h, ["true", "yes", "1", "ja"].includes(v.toLowerCase())];
    return [h, v];
  })),
);

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const { error } = table === "clubs"
  ? await supabase.from("clubs").upsert(records, { onConflict: "name" })
  : await supabase.from("programmes").insert(records);
if (error) { console.error(error); process.exit(1); }
console.log(`Imported ${records.length} rows into ${table}.`);
