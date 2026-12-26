import "server-only";
import { catalogueSummary } from "@/features/discovery/catalogue-copy";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { listPublicPractitioners } from "@/features/partners/server/service";
import { extractProgramMeta } from "@/features/regeneration/engine";
import { extractWorkshopMeta } from "@/features/experiences/engine";
import {
  normalizeSearchQuery,
  type GlobalSearchQuery,
  type GlobalSearchResponseData,
  type GlobalSearchResultItem,
  type SearchCategory,
} from "../schemas";

function computeTextRelevance(
  query: string,
  title: string,
  body: string,
): number {
  const clean = query.toLowerCase();
  if (!clean) return 1;
  const titleLow = title.toLowerCase();
  const bodyLow = body.toLowerCase();
  let score = 0;
  if (titleLow === clean) score += 100;
  else if (titleLow.includes(clean)) score += 60;
  if (bodyLow.includes(clean)) score += 25;

  const tokens = clean.split(/\s+/).filter((t) => t.length >= 2);
  for (const tok of tokens) {
    if (titleLow.includes(tok)) score += 15;
    if (bodyLow.includes(tok)) score += 5;
  }
  return score;
}

function stripCommentMeta(raw: string): string {
  return raw.replaceAll(/<!--[\s\S]*?-->/g, "").trim();
}

export async function runGlobalSearch(
  rawQuery: GlobalSearchQuery,
): Promise<GlobalSearchResponseData> {
  const q = normalizeSearchQuery(rawQuery.q);
  const admin = createPrivilegedSupabaseClient();

  const [
    culturesRes,
    categoriesRes,
    locationsRes,
    programsRes,
    sessionsRes,
    coursesRes,
    partnersRes,
  ] = await Promise.all([
    admin
      .from("cultures")
      .select("id, slug, name, description, category_id, created_at")
      .eq("status", "published"),
    admin.from("culture_categories").select("id, slug, name"),
    admin
      .from("culture_locations")
      .select("culture_id, province")
      .eq("status", "published")
      .eq("access_level", "public"),
    admin
      .from("programs")
      .select(
        "id, title, description, type, culture_id, partner_id, created_at",
      )
      .eq("status", "published"),
    admin
      .from("program_sessions")
      .select("program_id, starts_at")
      .gte("starts_at", new Date().toISOString())
      .order("starts_at", { ascending: true }),
    admin
      .from("courses")
      .select("id, title, description, culture_id, created_at")
      .eq("status", "published"),
    listPublicPractitioners({ page: 1, page_size: 100 }),
  ]);

  const catById = new Map(
    (categoriesRes.data ?? []).map((c) => [
      c.id,
      { slug: c.slug, name: c.name },
    ]),
  );
  const provinceByCulture = new Map<string, string>();
  for (const loc of locationsRes.data ?? []) {
    if (loc.province && !provinceByCulture.has(loc.culture_id)) {
      provinceByCulture.set(loc.culture_id, loc.province);
    }
  }
  const nextSessionByProgram = new Map<string, string>();
  for (const sess of sessionsRes.data ?? []) {
    if (!nextSessionByProgram.has(sess.program_id)) {
      nextSessionByProgram.set(sess.program_id, sess.starts_at);
    }
  }
  const verifiedPartnerIds = new Set(partnersRes.items.map((p) => p.id));
  const partnerRegionById = new Map(
    partnersRes.items.map((p) => [p.id, p.region]),
  );
  const partnerRatingById = new Map(
    partnersRes.items.map((p) => [p.id, p.average_rating]),
  );

  const allItems: GlobalSearchResultItem[] = [];

  // 1. Published Cultures
  for (const c of culturesRes.data ?? []) {
    const cat = catById.get(c.category_id);
    const region = provinceByCulture.get(c.id) ?? "Nusantara";
    const summary = stripCommentMeta(c.description).slice(0, 180);
    const rel = computeTextRelevance(
      q,
      c.name,
      `${summary} ${region} ${cat?.name ?? ""}`,
    );
    if (q && rel === 0) continue;
    allItems.push({
      id: c.id,
      kind: "culture",
      badge: "Arsip Budaya",
      title: c.name,
      summary,
      region,
      category_label: cat?.slug ?? null,
      price: null,
      next_session_at: null,
      rating: null,
      href: `/arsip-budaya/${c.slug}`,
      created_at: c.created_at,
      relevance: rel,
    });
  }

  // 2. Published Regeneration Programs & Workshops (only from verified partners)
  for (const p of programsRes.data ?? []) {
    if (!verifiedPartnerIds.has(p.partner_id)) continue;

    if (p.type === "regeneration") {
      const parsed = extractProgramMeta(p.id, p.title, p.description ?? "");
      const region =
        parsed.meta.region ??
        partnerRegionById.get(p.partner_id) ??
        "Indonesia";
      const summary = catalogueSummary(
        parsed.summary || stripCommentMeta(p.description),
      ).slice(0, 180);
      const rel = computeTextRelevance(q, p.title, `${summary} ${region}`);
      if (q && rel === 0) continue;
      allItems.push({
        id: p.id,
        kind: "regeneration",
        badge: "Program Regenerasi",
        title: p.title,
        summary,
        region,
        category_label: null,
        price: null,
        next_session_at: nextSessionByProgram.get(p.id) ?? null,
        rating: partnerRatingById.get(p.partner_id) ?? null,
        href: `/regenerasi/${parsed.meta.slug}`,
        created_at: p.created_at,
        relevance: rel,
      });
    } else if (p.type === "experience") {
      const parsed = extractWorkshopMeta(p.description, p.id);
      const region =
        parsed.meta.region ??
        partnerRegionById.get(p.partner_id) ??
        "Indonesia";
      const summary = catalogueSummary(
        parsed.summary || stripCommentMeta(p.description),
      ).slice(0, 180);
      const rel = computeTextRelevance(q, p.title, `${summary} ${region}`);
      if (q && rel === 0) continue;
      allItems.push({
        id: p.id,
        kind: "workshop",
        badge: "Workshop",
        title: p.title,
        summary,
        region,
        category_label: null,
        price: Number(parsed.meta.price ?? 0),
        next_session_at: nextSessionByProgram.get(p.id) ?? null,
        rating: partnerRatingById.get(p.partner_id) ?? null,
        href: `/workshop/${parsed.meta.slug}`,
        created_at: p.created_at,
        relevance: rel,
      });
    }
  }

  // 3. Verified Cultural Practitioners
  for (const partner of partnersRes.items) {
    const rel = computeTextRelevance(
      q,
      partner.name,
      `${partner.description} ${partner.region} ${partner.expertise}`,
    );
    if (q && rel === 0) continue;
    allItems.push({
      id: partner.id,
      kind: "partner",
      badge: "Pelaku Budaya",
      title: partner.name,
      summary: `${partner.expertise} · ${partner.description}`.slice(0, 180),
      region: partner.region,
      category_label: partner.type,
      price: null,
      next_session_at: null,
      rating: partner.average_rating,
      href: `/pelaku-budaya/${partner.id}`,
      created_at: "2026-12-16T00:00:00.000Z",
      relevance: rel,
    });
  }

  // 4. Published Regional Language Courses
  const langSlugFromTitle = (title: string): string => {
    const low = title.toLowerCase();
    if (low.includes("sunda")) return "sunda";
    if (low.includes("jawa")) return "jawa";
    if (low.includes("minang")) return "minang";
    if (low.includes("bali")) return "bali";
    return "";
  };
  for (const course of coursesRes.data ?? []) {
    const summary = stripCommentMeta(course.description ?? "").slice(0, 180);
    const rel = computeTextRelevance(q, course.title, summary);
    if (q && rel === 0) continue;
    const slug = langSlugFromTitle(course.title);
    allItems.push({
      id: course.id,
      kind: "course",
      badge: "Bahasa Daerah",
      title: course.title,
      summary,
      region: provinceByCulture.get(course.culture_id) ?? "Nusantara",
      category_label: slug || null,
      price: 0,
      next_session_at: null,
      rating: null,
      href: slug ? `/belajar-bahasa/${slug}` : "/belajar-bahasa",
      created_at: course.created_at,
      relevance: rel,
    });
  }

  // Compute counts per category before applying category tab filter
  const counts: Record<SearchCategory, number> = {
    all: allItems.length,
    culture: allItems.filter((i) => i.kind === "culture").length,
    regeneration: allItems.filter((i) => i.kind === "regeneration").length,
    workshop: allItems.filter((i) => i.kind === "workshop").length,
    partner: allItems.filter((i) => i.kind === "partner").length,
    course: allItems.filter((i) => i.kind === "course").length,
  };

  // Apply category and metadata filters
  const filtered = allItems.filter((item) => {
    if (rawQuery.category !== "all" && item.kind !== rawQuery.category) {
      return false;
    }
    if (
      rawQuery.region &&
      (item.region ?? "").toLowerCase() !== rawQuery.region.toLowerCase()
    ) {
      return false;
    }
    if (
      rawQuery.culture_category &&
      item.kind === "culture" &&
      item.category_label !== rawQuery.culture_category
    ) {
      return false;
    }
    if (rawQuery.price_type === "free" && item.kind === "workshop") {
      if ((item.price ?? 0) > 0) return false;
    }
    if (rawQuery.price_type === "paid" && item.kind === "workshop") {
      if ((item.price ?? 0) <= 0) return false;
    }
    if (
      rawQuery.partner_type &&
      item.kind === "partner" &&
      item.category_label !== rawQuery.partner_type
    ) {
      return false;
    }
    return true;
  });

  // Stable sorting
  filtered.sort((a, b) => {
    if (rawQuery.sort === "newest") {
      const diff = b.created_at.localeCompare(a.created_at);
      if (diff !== 0) return diff;
    } else if (rawQuery.sort === "price_asc") {
      const diff =
        (a.price ?? Number.MAX_SAFE_INTEGER) -
        (b.price ?? Number.MAX_SAFE_INTEGER);
      if (diff !== 0) return diff;
    } else if (rawQuery.sort === "price_desc") {
      const diff = (b.price ?? -1) - (a.price ?? -1);
      if (diff !== 0) return diff;
    } else if (rawQuery.sort === "nearest") {
      const aTime = a.next_session_at ?? "9999-12-31";
      const bTime = b.next_session_at ?? "9999-12-31";
      const diff = aTime.localeCompare(bTime);
      if (diff !== 0) return diff;
    } else if (rawQuery.sort === "rating_desc") {
      const diff = (b.rating ?? -1) - (a.rating ?? -1);
      if (diff !== 0) return diff;
    } else {
      if (b.relevance !== a.relevance) return b.relevance - a.relevance;
    }
    return a.title.localeCompare(b.title, "id") || a.id.localeCompare(b.id);
  });

  const regions = Array.from(
    new Set(
      allItems.map((i) => i.region).filter((r): r is string => Boolean(r)),
    ),
  ).sort((a, b) => a.localeCompare(b, "id"));

  const start = (rawQuery.page - 1) * rawQuery.page_size;
  return {
    query: q,
    category: rawQuery.category,
    sort: rawQuery.sort,
    page: rawQuery.page,
    page_size: rawQuery.page_size,
    total: filtered.length,
    counts,
    filters: {
      regions,
      culture_categories: (categoriesRes.data ?? [])
        .map((c) => ({ slug: c.slug, name: c.name }))
        .sort((a, b) => a.name.localeCompare(b.name, "id")),
      partner_types: partnersRes.filters.types,
    },
    items: filtered.slice(start, start + rawQuery.page_size),
  };
}
