import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.generated";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import {
  defaultHrefForNotificationType,
  embedNotificationLink,
  extractNotificationLink,
  type NotificationItem,
  type NotificationType,
} from "../schemas";

/**
 * Server-only idempotent notification creator.
 * Prevents duplicates by checking for an identical (user_id, type, title) created within the last 10 minutes.
 */
export async function createSystemNotification(params: {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  href?: string | null;
}): Promise<{ created: boolean; id?: string }> {
  try {
    const admin = createPrivilegedSupabaseClient();
    const tenMinAgo = new Date(Date.now() - 10 * 60_000).toISOString();
    const cleanTitle = params.title.trim().slice(0, 255);
    const storedMessage = embedNotificationLink(params.message, params.href);

    const { data: existing } = await admin
      .from("notifications")
      .select("id")
      .eq("user_id", params.userId)
      .eq("type", params.type)
      .eq("title", cleanTitle)
      .gte("created_at", tenMinAgo)
      .limit(1)
      .maybeSingle();

    if (existing?.id) {
      return { created: false, id: existing.id };
    }

    const { data: inserted, error } = await admin
      .from("notifications")
      .insert({
        user_id: params.userId,
        type: params.type,
        title: cleanTitle,
        message: storedMessage,
      })
      .select("id")
      .single();

    if (error || !inserted) return { created: false };
    return { created: true, id: inserted.id };
  } catch {
    return { created: false };
  }
}

export async function listUserNotifications(params: {
  client: SupabaseClient<Database>;
  userId: string;
  filter: "all" | "unread";
  page: number;
  pageSize: number;
}): Promise<{
  items: NotificationItem[];
  unread_count: number;
  total: number;
  page: number;
  page_size: number;
}> {
  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;

  let query = params.client
    .from("notifications")
    .select("id, type, title, message, read_at, created_at", { count: "exact" })
    .eq("user_id", params.userId)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (params.filter === "unread") {
    query = query.is("read_at", null);
  }

  const [listRes, unreadRes] = await Promise.all([
    query,
    params.client
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", params.userId)
      .is("read_at", null),
  ]);

  const rows = listRes.data ?? [];
  const items: NotificationItem[] = rows.map((row) => {
    const parsed = extractNotificationLink(row.message);
    return {
      id: row.id,
      type: row.type,
      title: row.title,
      message: parsed.message,
      href: parsed.href ?? defaultHrefForNotificationType(row.type),
      read_at: row.read_at,
      created_at: row.created_at,
    };
  });

  return {
    items,
    unread_count: unreadRes.count ?? 0,
    total: listRes.count ?? items.length,
    page: params.page,
    page_size: params.pageSize,
  };
}

export async function markNotificationRead(
  client: SupabaseClient<Database>,
  userId: string,
  notificationId: string,
): Promise<{ ok: true; read_at: string } | { ok: false; status: 404 | 503 }> {
  const { data: existing } = await client
    .from("notifications")
    .select("id, read_at")
    .eq("id", notificationId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!existing) return { ok: false, status: 404 };
  if (existing.read_at) return { ok: true, read_at: existing.read_at };

  const now = new Date().toISOString();
  const { error } = await client
    .from("notifications")
    .update({ read_at: now })
    .eq("id", notificationId)
    .eq("user_id", userId);

  if (error) return { ok: false, status: 503 };
  return { ok: true, read_at: now };
}

export async function markAllNotificationsRead(
  client: SupabaseClient<Database>,
  userId: string,
): Promise<{ ok: true; updated_at: string } | { ok: false }> {
  const now = new Date().toISOString();
  const { error } = await client
    .from("notifications")
    .update({ read_at: now })
    .eq("user_id", userId)
    .is("read_at", null);

  if (error) return { ok: false };
  return { ok: true, updated_at: now };
}
