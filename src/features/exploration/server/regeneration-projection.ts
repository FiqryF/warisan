import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.generated";

export async function readRegenerationSummaries(
  client: SupabaseClient<Database>,
  assessmentIds: readonly string[],
) {
  const ids = [...new Set(assessmentIds)];
  if (!ids.length) return [];
  const { data, error } = await client
    .from("regeneration_public_summaries")
    .select(
      "assessment_id,scope,reason,period_start,period_end,source_date,source_reference,method_version,source:culture_sources!inner(title,publisher,source_url)",
    )
    .in("assessment_id", ids);
  if (error) throw error;
  return data;
}

export async function readRegenerationScopes(
  client: SupabaseClient<Database>,
  assessmentIds: readonly string[],
) {
  const ids = [...new Set(assessmentIds)];
  const batches: string[][] = [];
  for (let offset = 0; offset < ids.length; offset += 80) {
    batches.push(ids.slice(offset, offset + 80));
  }
  const rows = await Promise.all(
    batches.map(async (batch) => {
      const { data, error } = await client
        .from("regeneration_public_summaries")
        .select("assessment_id,scope")
        .in("assessment_id", batch);
      if (error) throw error;
      return data;
    }),
  );
  return new Map(
    rows.flat().map(({ assessment_id, scope }) => [assessment_id, scope]),
  );
}
