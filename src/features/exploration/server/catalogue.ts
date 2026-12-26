import "server-only";
import type { Database } from "@/types/database.generated";
import { publicAssessment, selectPublicAssessment } from "../assessment";
import { createClient } from "@supabase/supabase-js";
import { parseSupabasePublicEnv } from "@/config/public-env";
import {
  readRegenerationScopes,
  readRegenerationSummaries,
} from "./regeneration-projection";
import {
  priorities,
  type CultureListQuery,
  type CultureMapQuery,
} from "../queries";

function catalogueClient() {
  const { url, key } = parseSupabasePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  return createClient<Database>(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

const categoryFields = "category:culture_categories!inner(name,slug)" as const;
const locationFields =
  "id,location_name,location_type,province,city,latitude,longitude,coordinate_precision" as const;
const mediaFields = "id,storage_path,caption,attribution" as const;
const sourceFields = "id,title,publisher,source_url" as const;
const assessmentFields = "id,location_id,priority_level,reviewed_at" as const;
const summaryFields =
  `id,slug,name,description,${categoryFields},locations:culture_locations(${locationFields}),media:culture_media(${mediaFields}),assessments:regeneration_needs(${assessmentFields})` as const;
const listFields =
  `${summaryFields},search_region:culture_locations(id),search_category:culture_categories(id),match_region:culture_locations(id),match_priority:regeneration_needs(id)` as const;
const detailFields =
  `${summaryFields},history,philosophy,sources:culture_sources(${sourceFields})` as const;

function textPattern(input: string) {
  const words = input.normalize("NFC").match(/[\p{L}\p{N}\p{M}]+/gu);
  return words?.length ? "*" + words.join("*") + "*" : undefined;
}

export async function listCultures(params: CultureListQuery) {
  const start = (params.page - 1) * params.page_size;
  const query = catalogueClient()
    .from("cultures")
    .select(listFields, { count: "exact" })
    .eq("status", "published")
    .eq("locations.status", "published")
    .eq("media.status", "published")
    .eq("media.media_type", "image")
    .eq("assessments.status", "published")
    .order("location_name", { referencedTable: "locations" })
    .limit(8, { referencedTable: "locations" })
    .order("id", { referencedTable: "media" })
    .limit(1, { referencedTable: "media" })
    .order("reviewed_at", { referencedTable: "assessments", ascending: false })
    .limit(30, { referencedTable: "assessments" });

  if (params.category) query.eq("category.slug", params.category);
  if (params.province) query.eq("match_region.province", params.province);
  if (params.city) query.eq("match_region.city", params.city);
  if (params.province || params.city)
    query
      .eq("match_region.status", "published")
      .not("match_region", "is", null);
  if (params.priority) {
    query.eq("match_priority.status", "published");
    if (params.priority === "unassessed") {
      query
        .in("match_priority.priority_level", priorities.slice(1))
        .is("match_priority", null);
    } else {
      query
        .eq("match_priority.priority_level", params.priority)
        .not("match_priority", "is", null);
    }
  }
  if (params.search) {
    const pattern = textPattern(params.search);
    if (!pattern)
      return {
        items: [],
        total: 0,
        page: params.page,
        page_size: params.page_size,
      };
    query.or(
      `province.ilike.${pattern},city.ilike.${pattern},location_name.ilike.${pattern}`,
      { referencedTable: "search_region" },
    );
    query
      .eq("search_region.status", "published")
      .ilike("search_category.name", pattern);
    query.or(
      `name.ilike.${pattern},description.ilike.${pattern},search_region.not.is.null,search_category.not.is.null`,
    );
  }

  const { data, count, error } = await query
    .order(params.sort === "recent" ? "updated_at" : "name", {
      ascending: params.sort !== "recent",
    })
    .order("id")
    .range(start, start + params.page_size - 1);
  if (error) throw error;
  const items = data.map(
    ({
      id,
      slug,
      name,
      description,
      category,
      locations,
      media,
      assessments,
    }) => ({
      id,
      slug,
      name,
      description,
      category,
      locations,
      media,
      assessments,
    }),
  );
  return {
    items,
    total: count ?? 0,
    page: params.page,
    page_size: params.page_size,
  };
}

export async function cultureDetail(slug: string) {
  const client = catalogueClient();
  const { data, error } = await client
    .from("cultures")
    .select(detailFields)
    .eq("status", "published")
    .eq("slug", slug)
    .eq("locations.status", "published")
    .eq("media.status", "published")
    .eq("media.media_type", "image")
    .eq("sources.verification_status", "verified")
    .eq("assessments.status", "published")
    .order("location_name", { referencedTable: "locations" })
    .limit(100, { referencedTable: "locations" })
    .order("id", { referencedTable: "media" })
    .limit(20, { referencedTable: "media" })
    .order("title", { referencedTable: "sources" })
    .limit(50, { referencedTable: "sources" })
    .order("reviewed_at", { referencedTable: "assessments", ascending: false })
    .limit(100, { referencedTable: "assessments" })
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const currentAssessments = [
    selectPublicAssessment(data.assessments),
    ...data.locations.map(({ id }) =>
      selectPublicAssessment(data.assessments, id),
    ),
  ];
  const [summaryRows, { data: related, error: relatedError }] =
    await Promise.all([
      readRegenerationSummaries(
        client,
        currentAssessments.flatMap((assessment) =>
          assessment && assessment.priority_level !== "unassessed"
            ? [assessment.id]
            : [],
        ),
      ),
      client
        .from("cultures")
        .select("slug,name,culture_categories!inner(slug)")
        .eq("status", "published")
        .eq("culture_categories.slug", data.category.slug)
        .neq("slug", slug)
        .order("name")
        .order("id")
        .limit(4),
    ]);
  if (relatedError) throw relatedError;
  return {
    ...data,
    regeneration_summaries: summaryRows,
    related: related.map(({ slug: relatedSlug, name }) => ({
      slug: relatedSlug,
      name,
    })),
  };
}

async function readPages<Row>(
  request: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: Row[] | null; error: unknown }>,
) {
  const pageSize = 200;
  const rows: Row[] = [];
  for (let from = 0; ;) {
    const { data, error } = await request(from, from + pageSize - 1);
    if (error) throw error;
    if (!data?.length) return rows;
    rows.push(...data);
    from += data.length;
  }
}

export async function cultureCategories() {
  const { data, error } = await catalogueClient()
    .from("culture_categories")
    .select("slug,name")
    .order("name")
    .order("id")
    .limit(100);
  if (error) throw error;
  return data;
}

export async function cultureRegions() {
  const query = catalogueClient()
    .from("culture_locations")
    .select("province,city")
    .eq("status", "published")
    .order("province")
    .order("city")
    .order("id");
  const data = await readPages((from, to) => query.range(from, to));
  const provinces = new Map<string, Set<string>>();
  for (const { province, city } of data) {
    const cities = provinces.get(province) ?? new Set<string>();
    if (city) cities.add(city);
    provinces.set(province, cities);
  }
  return Array.from(provinces, ([province, cities]) => ({
    province,
    cities: [...cities],
  }));
}

export async function cultureFeatures(params: CultureMapQuery) {
  const client = catalogueClient();
  const query = client
    .from("culture_locations")
    .select(
      `${locationFields},culture:cultures!inner(slug,name,description,${categoryFields},media:culture_media(${mediaFields}),assessments:regeneration_needs(${assessmentFields}))`,
    )
    .eq("status", "published")
    .eq("culture.status", "published")
    .eq("culture.media.status", "published")
    .eq("culture.media.media_type", "image")
    .eq("culture.assessments.status", "published")
    .order("id", { referencedTable: "culture.media" })
    .limit(1, { referencedTable: "culture.media" })
    .order("reviewed_at", {
      referencedTable: "culture.assessments",
      ascending: false,
    })
    .limit(100, { referencedTable: "culture.assessments" });
  if (params.bbox) {
    const [west, south, east, north] = params.bbox;
    query
      .gte("longitude", west)
      .lte("longitude", east)
      .gte("latitude", south)
      .lte("latitude", north);
  }
  if (params.category) query.eq("culture.category.slug", params.category);
  if (params.province) query.eq("province", params.province);
  if (params.city) query.eq("city", params.city);
  if (params.search) {
    const pattern = textPattern(params.search);
    if (!pattern)
      return {
        type: "FeatureCollection" as const,
        features: [],
        meta: { truncated: false },
      };
    query.or(`name.ilike.${pattern},description.ilike.${pattern}`, {
      referencedTable: "culture",
    });
  }
  query.order("location_name").order("id");
  const data = await readPages((from, to) => query.range(from, to));
  const candidates = data.flatMap(
    ({ latitude, longitude, culture, ...location }) => {
      if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        Math.abs(latitude) > 90 ||
        Math.abs(longitude) > 180 ||
        (latitude === 0 && longitude === 0)
      )
        return [];
      const assessment = publicAssessment(culture.assessments, location.id);
      if (params.priority && assessment.priority !== params.priority) return [];
      const assessmentId =
        assessment.priority === "unassessed"
          ? undefined
          : selectPublicAssessment(culture.assessments, location.id)?.id;
      const { slug, name, description, category, media } = culture;
      return [
        {
          assessmentId,
          feature: {
            type: "Feature" as const,
            id: location.id,
            geometry: {
              type: "Point" as const,
              coordinates: [longitude, latitude] as [number, number],
            },
            properties: {
              ...location,
              slug,
              name,
              description: description.slice(0, 320),
              category,
              media,
              ...assessment,
            },
          },
        },
      ];
    },
  );
  const scopes = await readRegenerationScopes(
    client,
    candidates.flatMap(({ assessmentId }) =>
      assessmentId ? [assessmentId] : [],
    ),
  );
  return {
    type: "FeatureCollection" as const,
    features: candidates.map(({ assessmentId, feature }) => {
      const publicScope = assessmentId && scopes.get(assessmentId);
      return publicScope
        ? {
            ...feature,
            properties: {
              ...feature.properties,
              priority_scope: publicScope,
              assessment_id: assessmentId,
            },
          }
        : {
            ...feature,
            properties: {
              ...feature.properties,
              priority_scope: null,
              assessment_id: null,
            },
          };
    }),
    meta: { truncated: false },
  };
}

export type CultureDetail = NonNullable<
  Awaited<ReturnType<typeof cultureDetail>>
>;
export type CultureSummary = Awaited<
  ReturnType<typeof listCultures>
>["items"][number];
export type CultureFeatures = Awaited<ReturnType<typeof cultureFeatures>>;
