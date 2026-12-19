import { z } from "zod";

export const SEARCH_CATEGORIES = [
  "all",
  "culture",
  "regeneration",
  "workshop",
  "partner",
  "course",
] as const;

export type SearchCategory = (typeof SEARCH_CATEGORIES)[number];

export const SEARCH_SORTS = [
  "relevance",
  "newest",
  "price_asc",
  "price_desc",
  "nearest",
  "rating_desc",
] as const;

export type SearchSort = (typeof SEARCH_SORTS)[number];

export const globalSearchQuerySchema = z.object({
  q: z.string().trim().max(120).default(""),
  category: z.enum(SEARCH_CATEGORIES).default("all"),
  region: z.string().trim().max(100).optional(),
  culture_category: z.string().trim().max(100).optional(),
  price_type: z.enum(["all", "free", "paid"]).default("all"),
  partner_type: z.string().trim().max(40).optional(),
  sort: z.enum(SEARCH_SORTS).default("relevance"),
  page: z.coerce.number().int().min(1).max(100).default(1),
  page_size: z.coerce.number().int().min(1).max(30).default(12),
});

export type GlobalSearchQuery = z.infer<typeof globalSearchQuerySchema>;

export function normalizeSearchQuery(raw: string): string {
  return raw
    .replaceAll(/[\u0000-\u001f\u007f%_*\\]/g, " ")
    .replaceAll(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

export interface GlobalSearchResultItem {
  readonly id: string;
  readonly kind: Exclude<SearchCategory, "all">;
  readonly badge: string;
  readonly title: string;
  readonly summary: string;
  readonly region: string | null;
  readonly category_label: string | null;
  readonly price: number | null;
  readonly next_session_at: string | null;
  readonly rating: number | null;
  readonly href: string;
  readonly created_at: string;
  readonly relevance: number;
}

export interface GlobalSearchResponseData {
  readonly query: string;
  readonly category: SearchCategory;
  readonly sort: SearchSort;
  readonly page: number;
  readonly page_size: number;
  readonly total: number;
  readonly counts: Record<SearchCategory, number>;
  readonly filters: {
    readonly regions: string[];
    readonly culture_categories: Array<{ slug: string; name: string }>;
    readonly partner_types: string[];
  };
  readonly items: GlobalSearchResultItem[];
}
