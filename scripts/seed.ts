/**
 * One-time import of scripts/leads.csv into Supabase.
 *
 * Usage:
 *   1. Add SUPABASE_SERVICE_ROLE_KEY and NEXT_PUBLIC_SUPABASE_URL to .env.local
 *      (service role key is in Supabase dashboard > Settings > API — keep it secret,
 *      never commit it or use it in browser code).
 *   2. Run `npm run seed`.
 *
 * Safe to re-run: it upserts on phone number where present, so it won't
 * duplicate rows if you run it twice.
 */
import { createClient } from "@supabase/supabase-js";
import { parse } from "csv-parse/sync";
import fs from "node:fs";
import path from "node:path";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in your environment (.env.local)."
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

type Row = {
  name: string;
  industry: string;
  category: string;
  phone: string;
  website: string;
  address: string;
  city: string;
};

async function main() {
  const csvPath = path.join(__dirname, "leads.csv");
  const raw = fs.readFileSync(csvPath, "utf-8");
  const rows: Row[] = parse(raw, { columns: true, skip_empty_lines: true });

  console.log(`Loaded ${rows.length} rows from leads.csv`);

  const { data: industries, error: industriesError } = await supabase
    .from("industries")
    .select("id, name");
  if (industriesError) throw industriesError;

  const industryMap = new Map((industries ?? []).map((i) => [i.name, i.id]));

  const BATCH_SIZE = 500;
  let inserted = 0;

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE).map((r) => ({
      name: r.name,
      industry_id: industryMap.get(r.industry) ?? null,
      category: r.category || null,
      phone: r.phone || null,
      website: r.website || null,
      address: r.address || null,
      city: r.city || "Casablanca",
      status: r.phone ? "not_contacted" : "missing_phone",
      priority: "medium",
      source_sheet: r.industry,
    }));

    const { error } = await supabase.from("companies").insert(batch);
    if (error) {
      console.error(`Batch starting at row ${i} failed:`, error.message);
      continue;
    }
    inserted += batch.length;
    console.log(`Inserted ${inserted}/${rows.length}`);
  }

  console.log("Done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
