import { randomUUID } from "node:crypto";
import { Buffer } from "node:buffer";

const APPLICANT_UID = "5e0a1b2c-1cf6-45ae-bdd0-215d6eb452f4";

const bookmarksStore = [];
const reviewsStore = [];
const partnerVerificationsStore = [];
const auditLogsStore = [];
const notificationsStore = [
  {
    id: "90000000-0000-4000-8000-000000000001",
    user_id: APPLICANT_UID,
    type: "booking_created",
    title: "Reservasi Workshop Budaya Tercatat",
    message:
      "Reservasi workshop Anda berhasil tercatat.\n<!-- link:/transaksi -->",
    read_at: null,
    created_at: "2026-12-18T10:00:00Z",
  },
  {
    id: "90000000-0000-4000-8000-000000000002",
    user_id: APPLICANT_UID,
    type: "regeneration_applied",
    title: "Pendaftaran Program Regenerasi Diterima",
    message:
      "Pendaftaran Anda sedang ditinjau oleh mentor.\n<!-- link:/aktivitas -->",
    read_at: "2026-12-18T11:00:00Z",
    created_at: "2026-12-18T09:00:00Z",
  },
];

function json(body, status = 200, extraHeaders = {}) {
  return new globalThis.Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...extraHeaders },
  });
}

function readJsonBody(init) {
  if (!init?.body || typeof init.body !== "string") return {};
  try {
    return JSON.parse(init.body);
  } catch {
    return {};
  }
}

function decodeActorFromHeaders(input, init) {
  const headers = new globalThis.Headers(
    init?.headers ??
      (input instanceof globalThis.Request ? input.headers : undefined),
  );
  const auth = headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf8"),
    );
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

function parseEq(url, param) {
  const raw = url.searchParams.get(param);
  if (!raw?.startsWith("eq.")) return null;
  return raw.slice(3);
}

function parseIn(url, param) {
  const raw = url.searchParams.get(param);
  if (!raw?.startsWith("in.(") || !raw.endsWith(")")) return null;
  return raw
    .slice(4, -1)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function wantsSingle(input, init) {
  const headers = new globalThis.Headers(
    init?.headers ??
      (input instanceof globalThis.Request ? input.headers : undefined),
  );
  return (headers.get("accept") ?? "").includes(
    "application/vnd.pgrst.object+json",
  );
}

function handleBookmarks(url, method, input, init) {
  const actorId = decodeActorFromHeaders(input, init) ?? APPLICANT_UID;
  if (method === "GET") {
    const uid = parseEq(url, "user_id") ?? actorId;
    const cultureId = parseEq(url, "culture_id");
    const programId = parseEq(url, "program_id");
    const courseId = parseEq(url, "course_id");
    const rows = bookmarksStore.filter((b) => {
      if (b.user_id !== uid) return false;
      if (cultureId && b.culture_id !== cultureId) return false;
      if (programId && b.program_id !== programId) return false;
      if (courseId && b.course_id !== courseId) return false;
      return true;
    });
    const headers = {
      "content-range": `0-${Math.max(rows.length - 1, 0)}/${rows.length}`,
    };
    if (wantsSingle(input, init)) {
      return rows[0] ? json(rows[0], 200, headers) : json(null, 200, headers);
    }
    return json(rows, 200, headers);
  }
  if (method === "POST") {
    const body = readJsonBody(init);
    const rec = {
      id: randomUUID(),
      user_id: body.user_id ?? actorId,
      culture_id: body.culture_id ?? null,
      course_id: body.course_id ?? null,
      program_id: body.program_id ?? null,
      created_at: new Date().toISOString(),
    };
    bookmarksStore.unshift(rec);
    return json(wantsSingle(input, init) ? rec : [rec], 201);
  }
  if (method === "DELETE") {
    const id = parseEq(url, "id");
    const cultureId = parseEq(url, "culture_id");
    const programId = parseEq(url, "program_id");
    const courseId = parseEq(url, "course_id");
    const uid = parseEq(url, "user_id") ?? actorId;
    for (let i = bookmarksStore.length - 1; i >= 0; i -= 1) {
      const b = bookmarksStore[i];
      if (b.user_id !== uid) continue;
      if (
        (id && b.id === id) ||
        (cultureId && b.culture_id === cultureId) ||
        (programId && b.program_id === programId) ||
        (courseId && b.course_id === courseId)
      ) {
        bookmarksStore.splice(i, 1);
      }
    }
    return json([], 200);
  }
  return null;
}

function handleNotifications(url, method, input, init) {
  const actorId = decodeActorFromHeaders(input, init) ?? APPLICANT_UID;
  if (method === "GET") {
    const uid = parseEq(url, "user_id") ?? actorId;
    const unreadOnly = url.searchParams.get("read_at") === "is.null";
    const matchesNotification = (row) =>
      ["type", "title", "message"].every((column) => {
        const expected = parseEq(url, column);
        return expected === null || row[column] === expected;
      });
    const rows = notificationsStore.filter((n) => {
      if (n.user_id !== uid) return false;
      if (unreadOnly && n.read_at !== null) return false;
      return matchesNotification(n);
    });
    return json(rows, 200, {
      "content-range": `0-${Math.max(rows.length - 1, 0)}/${rows.length}`,
    });
  }
  if (method === "POST") {
    const body = readJsonBody(init);
    const rec = {
      id: randomUUID(),
      user_id: body.user_id ?? actorId,
      type: body.type ?? "system_info",
      title: body.title ?? "Notifikasi",
      message: body.message ?? "",
      read_at: null,
      created_at: new Date().toISOString(),
    };
    notificationsStore.unshift(rec);
    return json(wantsSingle(input, init) ? rec : [rec], 201);
  }
  if (method === "PATCH") {
    const body = readJsonBody(init);
    const id = parseEq(url, "id");
    const uid = parseEq(url, "user_id") ?? actorId;
    const updated = [];
    for (const n of notificationsStore) {
      if (n.user_id !== uid) continue;
      if (id && n.id !== id) continue;
      if (!id && n.read_at !== null) continue;
      n.read_at = body.read_at ?? new Date().toISOString();
      updated.push(n);
    }
    if (wantsSingle(input, init)) {
      return updated[0] ? json(updated[0], 200) : json(null, 200);
    }
    return json(updated, 200);
  }
  return null;
}

function handleReviews(url, method, input, init) {
  if (method === "GET") {
    const bookingIds = parseIn(url, "booking_id");
    const status = parseEq(url, "status");
    const rows = reviewsStore.filter((r) => {
      if (bookingIds && !bookingIds.includes(r.booking_id)) return false;
      if (status && r.status !== status) return false;
      return true;
    });
    return json(rows, 200, {
      "content-range": `0-${Math.max(rows.length - 1, 0)}/${rows.length}`,
    });
  }
  if (method === "POST") {
    const body = readJsonBody(init);
    const rec = {
      id: randomUUID(),
      booking_id: body.booking_id,
      rating: Number(body.rating ?? 5),
      comment: body.comment ?? "",
      status: "pending",
      created_at: new Date().toISOString(),
    };
    reviewsStore.unshift(rec);
    return json(wantsSingle(input, init) ? rec : [rec], 201);
  }
  return null;
}

export function supportingFixture(url, input, init) {
  const method = (
    init?.method ?? (input instanceof globalThis.Request ? input.method : "GET")
  ).toUpperCase();
  const { pathname } = url;

  if (pathname === "/rest/v1/bookmarks") {
    return handleBookmarks(url, method, input, init);
  }
  if (pathname === "/rest/v1/notifications") {
    return handleNotifications(url, method, input, init);
  }
  if (pathname === "/rest/v1/reviews") {
    return handleReviews(url, method, input, init);
  }
  if (pathname === "/rest/v1/partner_verifications") {
    if (method === "GET") {
      return json(partnerVerificationsStore, 200);
    }
    if (method === "POST") {
      const body = readJsonBody(init);
      const rec = {
        id: randomUUID(),
        partner_id: body.partner_id,
        document_path: body.document_path ?? null,
        status: "pending",
        reviewed_at: null,
        created_at: new Date().toISOString(),
      };
      partnerVerificationsStore.unshift(rec);
      return json(wantsSingle(input, init) ? rec : [rec], 201);
    }
  }
  if (pathname === "/rest/v1/audit_logs") {
    if (method === "GET") {
      return json(auditLogsStore, 200);
    }
    if (method === "POST") {
      const body = readJsonBody(init);
      const rec = {
        id: randomUUID(),
        ...body,
        created_at: new Date().toISOString(),
      };
      auditLogsStore.unshift(rec);
      return json(wantsSingle(input, init) ? rec : [rec], 201);
    }
  }
  if (
    pathname.startsWith("/storage/v1/object/avatars-public/") ||
    pathname.startsWith("/storage/v1/object/partner-documents/")
  ) {
    return json({ Key: pathname }, 200);
  }
  return null;
}
