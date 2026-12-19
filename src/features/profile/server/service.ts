import "server-only";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.generated";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { parseSupabasePublicEnv } from "@/config/public-env";
import { readUserPortfolioPreview } from "@/features/portfolio/server/catalogue";
import { listApplicationsForUser } from "@/features/regeneration/server/catalogue";
import { listUserWorkshopBookings } from "@/features/experiences/server/catalogue";
import {
  AVATAR_BUCKET,
  parseProfilePreferences,
  validateAvatarMagicBytes,
  type ProfilePreferences,
} from "../schemas";

export function buildPublicAvatarUrl(avatarPath: string | null): string | null {
  if (!avatarPath) return null;
  try {
    const { url } = parseSupabasePublicEnv({
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    });
    return `${url.replace(/\/$/, "")}/storage/v1/object/public/${AVATAR_BUCKET}/${avatarPath}`;
  } catch {
    return null;
  }
}

export interface UserProfileOverview {
  readonly joined_at: string | null;
  readonly preferences: ProfilePreferences;
  readonly avatar_url: string | null;
  readonly stats: {
    readonly completed_lessons_count: number;
    readonly total_xp: number;
    readonly regeneration_applications_count: number;
    readonly workshop_bookings_count: number;
    readonly verified_skills_count: number;
    readonly cultural_works_count: number;
    readonly bookmarks_count: number;
    readonly transactions_count: number;
    readonly unread_notifications_count: number;
  };
  readonly portfolio_visibility: "private" | "public";
}

export async function readUserProfileOverview(
  client: SupabaseClient<Database>,
  userId: string,
  avatarPath: string | null,
  rawPrivacySettings: unknown,
): Promise<UserProfileOverview> {
  const [
    profileRowRes,
    portfolio,
    applications,
    bookings,
    learningRes,
    bookmarksRes,
    transactionsRes,
    notificationsRes,
  ] = await Promise.all([
    client
      .from("profiles")
      .select("created_at, portfolio_visibility")
      .eq("id", userId)
      .maybeSingle(),
    readUserPortfolioPreview(client, userId).catch(() => null),
    listApplicationsForUser(client, userId).catch(() => []),
    listUserWorkshopBookings(client, userId).catch(() => []),
    client.from("learning_progress").select("status").eq("user_id", userId),
    client
      .from("bookmarks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),
    client.from("transactions").select("id", { count: "exact", head: true }),
    client
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("read_at", null),
  ]);

  const progressRows = learningRes.data ?? [];
  const completedLessons = progressRows.filter(
    (r) => r.status === "completed",
  ).length;
  const totalXp = completedLessons * 10;

  return {
    joined_at: profileRowRes.data?.created_at ?? null,
    preferences: parseProfilePreferences(rawPrivacySettings),
    avatar_url: buildPublicAvatarUrl(avatarPath),
    portfolio_visibility:
      profileRowRes.data?.portfolio_visibility === "public"
        ? "public"
        : "private",
    stats: {
      completed_lessons_count: completedLessons,
      total_xp: totalXp,
      regeneration_applications_count: applications.length,
      workshop_bookings_count: bookings.length,
      verified_skills_count: portfolio?.stats.verified_skills_count ?? 0,
      cultural_works_count: portfolio?.stats.cultural_works_count ?? 0,
      bookmarks_count: bookmarksRes.count ?? 0,
      transactions_count: transactionsRes.count ?? 0,
      unread_notifications_count: notificationsRes.count ?? 0,
    },
  };
}

export async function uploadUserAvatar(params: {
  client: SupabaseClient<Database>;
  userId: string;
  previousAvatarPath: string | null;
  bytes: Uint8Array;
  declaredMime?: string;
}): Promise<
  | { ok: true; avatar_path: string; avatar_url: string | null }
  | { ok: false; status: number; code: string; message: string }
> {
  const checked = validateAvatarMagicBytes(params.bytes, params.declaredMime);
  if (!checked.ok) {
    return {
      ok: false,
      status: 422,
      code: "VALIDATION_ERROR",
      message: checked.message,
    };
  }

  const objectPath = `${params.userId}/${randomUUID()}.${checked.file.ext}`;
  const admin = createPrivilegedSupabaseClient();

  const uploadRes = await admin.storage
    .from(AVATAR_BUCKET)
    .upload(objectPath, params.bytes, {
      contentType: checked.file.mime,
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadRes.error) {
    return {
      ok: false,
      status: 503,
      code: "SERVICE_UNAVAILABLE",
      message: "Foto profil belum dapat diunggah saat ini.",
    };
  }

  const { error: updateErr } = await params.client
    .from("profiles")
    .update({ avatar_path: objectPath })
    .eq("id", params.userId);

  if (updateErr) {
    await admin.storage
      .from(AVATAR_BUCKET)
      .remove([objectPath])
      .catch(() => undefined);
    return {
      ok: false,
      status: 503,
      code: "SERVICE_UNAVAILABLE",
      message: "Gagal memperbarui referensi foto profil.",
    };
  }

  if (
    params.previousAvatarPath &&
    params.previousAvatarPath !== objectPath &&
    params.previousAvatarPath.startsWith(`${params.userId}/`)
  ) {
    await admin.storage
      .from(AVATAR_BUCKET)
      .remove([params.previousAvatarPath])
      .catch(() => undefined);
  }

  return {
    ok: true,
    avatar_path: objectPath,
    avatar_url: buildPublicAvatarUrl(objectPath),
  };
}

export async function deleteUserAvatar(params: {
  client: SupabaseClient<Database>;
  userId: string;
  currentAvatarPath: string | null;
}): Promise<
  { ok: true } | { ok: false; status: number; code: string; message: string }
> {
  const { error: updateErr } = await params.client
    .from("profiles")
    .update({ avatar_path: null })
    .eq("id", params.userId);

  if (updateErr) {
    return {
      ok: false,
      status: 503,
      code: "SERVICE_UNAVAILABLE",
      message: "Foto profil belum dapat dihapus saat ini.",
    };
  }

  if (
    params.currentAvatarPath &&
    params.currentAvatarPath.startsWith(`${params.userId}/`)
  ) {
    const admin = createPrivilegedSupabaseClient();
    await admin.storage
      .from(AVATAR_BUCKET)
      .remove([params.currentAvatarPath])
      .catch(() => undefined);
  }

  return { ok: true };
}
