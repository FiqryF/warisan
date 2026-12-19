import { z } from "zod";

export const BOOKMARK_TARGET_TYPES = [
  "culture",
  "regeneration",
  "workshop",
  "course",
] as const;

export type BookmarkTargetType = (typeof BOOKMARK_TARGET_TYPES)[number];

export const bookmarkCreateSchema = z.strictObject({
  target_type: z.enum(BOOKMARK_TARGET_TYPES),
  target_id: z.uuid(),
});

export type BookmarkCreateInput = z.infer<typeof bookmarkCreateSchema>;

export const bookmarkListQuerySchema = z.object({
  type: z.enum(["all", ...BOOKMARK_TARGET_TYPES]).default("all"),
});

export const bookmarkIdSchema = z.uuid();

export interface BookmarkListItem {
  readonly id: string;
  readonly target_type: BookmarkTargetType;
  readonly target_id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly badge: string;
  readonly href: string | null;
  readonly available: boolean;
  readonly created_at: string;
}
