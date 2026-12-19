import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.generated";
import type { BookmarkListItem, BookmarkTargetType } from "../schemas";
import { extractProgramMeta } from "@/features/regeneration/engine";
import { extractWorkshopMeta } from "@/features/experiences/engine";

function targetColumnForType(
  targetType: BookmarkTargetType,
): "culture_id" | "course_id" | "program_id" {
  if (targetType === "culture") return "culture_id";
  if (targetType === "course") return "course_id";
  return "program_id";
}

export async function isTargetBookmarked(
  client: SupabaseClient<Database>,
  userId: string,
  targetType: BookmarkTargetType,
  targetId: string,
): Promise<{ saved: boolean; bookmarkId: string | null }> {
  const col = targetColumnForType(targetType);
  const { data } = await client
    .from("bookmarks")
    .select("id")
    .eq("user_id", userId)
    .eq(col, targetId)
    .maybeSingle();

  return { saved: Boolean(data?.id), bookmarkId: data?.id ?? null };
}

export async function saveBookmark(params: {
  client: SupabaseClient<Database>;
  userId: string;
  targetType: BookmarkTargetType;
  targetId: string;
}): Promise<
  | { ok: true; id: string; created: boolean }
  | { ok: false; status: number; code: string; message: string }
> {
  const { client, userId, targetType, targetId } = params;
  const existing = await isTargetBookmarked(
    client,
    userId,
    targetType,
    targetId,
  );
  if (existing.saved && existing.bookmarkId) {
    return { ok: true, id: existing.bookmarkId, created: false };
  }

  const col = targetColumnForType(targetType);
  const payload: Database["public"]["Tables"]["bookmarks"]["Insert"] = {
    user_id: userId,
    [col]: targetId,
  };

  const { data, error } = await client
    .from("bookmarks")
    .insert(payload)
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") {
      const retry = await isTargetBookmarked(
        client,
        userId,
        targetType,
        targetId,
      );
      if (retry.bookmarkId) {
        return { ok: true, id: retry.bookmarkId, created: false };
      }
    }
    if (error.code === "42501" || error.code === "23503") {
      return {
        ok: false,
        status: 404,
        code: "NOT_FOUND",
        message: "Konten tidak ditemukan atau tidak tersedia untuk disimpan.",
      };
    }
    return {
      ok: false,
      status: 503,
      code: "SERVICE_UNAVAILABLE",
      message: "Konten belum dapat disimpan saat ini.",
    };
  }

  return { ok: true, id: data.id, created: true };
}

export async function removeBookmarkById(
  client: SupabaseClient<Database>,
  userId: string,
  bookmarkId: string,
): Promise<{ ok: true } | { ok: false; status: number }> {
  const { error } = await client
    .from("bookmarks")
    .delete()
    .eq("id", bookmarkId)
    .eq("user_id", userId);

  if (error) return { ok: false, status: 503 };
  return { ok: true };
}

export async function removeBookmarkByTarget(
  client: SupabaseClient<Database>,
  userId: string,
  targetType: BookmarkTargetType,
  targetId: string,
): Promise<{ ok: true } | { ok: false; status: number }> {
  const col = targetColumnForType(targetType);
  const { error } = await client
    .from("bookmarks")
    .delete()
    .eq("user_id", userId)
    .eq(col, targetId);

  if (error) return { ok: false, status: 503 };
  return { ok: true };
}

export async function listUserBookmarks(
  client: SupabaseClient<Database>,
  userId: string,
  filterType: "all" | BookmarkTargetType = "all",
): Promise<{
  items: BookmarkListItem[];
  counts: Record<"all" | BookmarkTargetType, number>;
}> {
  const { data: rows } = await client
    .from("bookmarks")
    .select("id, culture_id, course_id, program_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  const list = rows ?? [];
  const cultureIds = list
    .map((r) => r.culture_id)
    .filter((v): v is string => Boolean(v));
  const programIds = list
    .map((r) => r.program_id)
    .filter((v): v is string => Boolean(v));
  const courseIds = list
    .map((r) => r.course_id)
    .filter((v): v is string => Boolean(v));

  const [culturesRes, programsRes, coursesRes] = await Promise.all([
    cultureIds.length > 0
      ? client
          .from("cultures")
          .select("id, slug, name, status")
          .in("id", cultureIds)
      : Promise.resolve({ data: [] }),
    programIds.length > 0
      ? client
          .from("programs")
          .select("id, title, description, type, status")
          .in("id", programIds)
      : Promise.resolve({ data: [] }),
    courseIds.length > 0
      ? client.from("courses").select("id, title, status").in("id", courseIds)
      : Promise.resolve({ data: [] }),
  ]);

  const cultureMap = new Map((culturesRes.data ?? []).map((c) => [c.id, c]));
  const programMap = new Map((programsRes.data ?? []).map((p) => [p.id, p]));
  const courseMap = new Map((coursesRes.data ?? []).map((c) => [c.id, c]));

  const allMapped: BookmarkListItem[] = [];
  for (const row of list) {
    if (row.culture_id) {
      const c = cultureMap.get(row.culture_id);
      const available = Boolean(c && c.status === "published");
      allMapped.push({
        id: row.id,
        target_type: "culture",
        target_id: row.culture_id,
        title: c?.name ?? "Konten budaya tidak lagi tersedia",
        subtitle: available
          ? "Arsip Budaya Nusantara"
          : "Item ini sudah tidak dipublikasikan.",
        badge: "Arsip Budaya",
        href: available && c ? `/arsip-budaya/${c.slug}` : null,
        available,
        created_at: row.created_at,
      });
    } else if (row.program_id) {
      const p = programMap.get(row.program_id);
      const isWorkshop = p?.type === "experience";
      const targetType: BookmarkTargetType = isWorkshop
        ? "workshop"
        : "regeneration";
      const available = Boolean(p && p.status === "published");
      const slug = p
        ? isWorkshop
          ? extractWorkshopMeta(p.description, p.id).meta.slug
          : extractProgramMeta(p.id, p.title, p.description ?? "").meta.slug
        : "";
      allMapped.push({
        id: row.id,
        target_type: targetType,
        target_id: row.program_id,
        title: p?.title ?? "Kegiatan tidak lagi tersedia",
        subtitle: available
          ? isWorkshop
            ? "Katalog Workshop Budaya"
            : "Program Regenerasi Budaya"
          : "Kegiatan ini sudah tidak dipublikasikan.",
        badge: isWorkshop ? "Workshop" : "Program Regenerasi",
        href:
          available && p
            ? isWorkshop
              ? `/workshop/${slug}`
              : `/regenerasi/${slug}`
            : null,
        available,
        created_at: row.created_at,
      });
    } else if (row.course_id) {
      const co = courseMap.get(row.course_id);
      const available = Boolean(co && co.status === "published");
      const low = (co?.title ?? "").toLowerCase();
      let slug = "";
      if (low.includes("sunda")) slug = "sunda";
      else if (low.includes("jawa")) slug = "jawa";
      else if (low.includes("minang")) slug = "minang";
      else if (low.includes("bali")) slug = "bali";
      allMapped.push({
        id: row.id,
        target_type: "course",
        target_id: row.course_id,
        title: co?.title ?? "Kursus bahasa tidak lagi tersedia",
        subtitle: available
          ? "Pembelajaran Bahasa Daerah"
          : "Kursus ini sudah tidak dipublikasikan.",
        badge: "Bahasa Daerah",
        href: available
          ? slug
            ? `/belajar-bahasa/${slug}`
            : "/belajar-bahasa"
          : null,
        available,
        created_at: row.created_at,
      });
    }
  }

  const counts: Record<"all" | BookmarkTargetType, number> = {
    all: allMapped.length,
    culture: allMapped.filter((i) => i.target_type === "culture").length,
    regeneration: allMapped.filter((i) => i.target_type === "regeneration")
      .length,
    workshop: allMapped.filter((i) => i.target_type === "workshop").length,
    course: allMapped.filter((i) => i.target_type === "course").length,
  };

  const items =
    filterType === "all"
      ? allMapped
      : allMapped.filter((i) => i.target_type === filterType);

  return { items, counts };
}
