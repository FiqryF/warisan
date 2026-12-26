"use client";

import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { EmptyState } from "@/components/ui/feedback";
import { cn } from "@/lib/utils/cn";
import {
  AdminPagination,
  AdminSortButton,
  ariaSortValue,
  type SortDirection,
} from "./admin-ui";

export interface AdminAuditLogItem {
  readonly id: string;
  readonly action: string;
  readonly actor_name: string;
  readonly actor_role: string;
  readonly entity_type: string;
  readonly entity_id: string | null;
  readonly reason: string | null;
  readonly created_at: string;
}

type SortKey = "created_at" | "action" | "actor_name";

const AUDIT_ACTION_LABELS: Record<string, string> = {
  admin_user_status_updated: "Pembaruan status pengguna",
  admin_partner_approve: "Persetujuan mitra budaya",
  admin_partner_approved: "Persetujuan mitra budaya",
  admin_partner_reject: "Penolakan pengajuan mitra",
  admin_partner_rejected: "Penolakan pengajuan mitra",
  admin_partner_suspend: "Penangguhan mitra budaya",
  admin_partner_suspended: "Penangguhan mitra budaya",
  admin_partner_document_viewed: "Peninjauan dokumen mitra",
  admin_culture_publish: "Publikasi arsip budaya",
  admin_culture_reject: "Penolakan arsip budaya",
  admin_culture_archive: "Pengarsipan budaya",
  admin_culture_restore_draft: "Pengembalian budaya ke draf",
  admin_course_publish: "Publikasi kursus pembelajaran",
  admin_course_reject: "Penolakan kursus pembelajaran",
  admin_course_archive: "Pengarsipan kursus pembelajaran",
  admin_course_restore_draft: "Pengembalian kursus ke draf",
  admin_program_publish: "Publikasi program / workshop",
  admin_program_reject: "Penolakan program / workshop",
  admin_program_archive: "Pengarsipan program / workshop",
  admin_program_restore_draft: "Pengembalian program ke draf",
  admin_review_moderated: "Moderasi ulasan peserta",
  admin_review_published: "Penerbitan ulasan peserta",
  admin_review_rejected: "Penolakan ulasan peserta",
  admin_review_archived: "Pengarsipan ulasan peserta",
  admin_competency_revoked: "Pencabutan validasi kompetensi",
  admin_knowledge_source_created: "Penambahan kandidat sumber AI",
  admin_knowledge_source_approve_publish: "Aktivasi sumber pengetahuan AI",
  admin_knowledge_source_deactivate: "Penonaktifan sumber pengetahuan AI",
  admin_knowledge_source_archive: "Pengarsipan sumber pengetahuan AI",
  admin_knowledge_source_ingested: "Ingestion sumber ke Knowledge Base",
};

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

function formatWib(value: string): string {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value.slice(0, 19).replace("T", " ")
    : `${dateFormat.format(parsed)} WIB`;
}

function entityGroup(entityType: string): "users" | "content" | "ai" {
  if (
    entityType === "profile" ||
    entityType === "partner" ||
    entityType === "partner_verification"
  ) {
    return "users";
  }
  if (
    entityType === "culture" ||
    entityType === "course" ||
    entityType === "program" ||
    entityType === "review" ||
    entityType === "skill_validation"
  ) {
    return "content";
  }
  return "ai";
}

function actionBadgeClass(action: string): string {
  if (
    action.includes("revoke") ||
    action.includes("reject") ||
    action.includes("suspend") ||
    action.includes("deactivate")
  ) {
    return "admin-badge-danger";
  }
  if (action.includes("approve") || action.includes("publish")) {
    return "admin-badge-success";
  }
  if (action.includes("archive") || action.includes("status")) {
    return "admin-badge-gold";
  }
  return "admin-badge-info";
}

export function AdminAuditLogsList({
  initialItems,
}: Readonly<{ initialItems: readonly AdminAuditLogItem[] }>) {
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("created_at");
  const [sortDir, setSortDir] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const hasFilters = search.trim().length > 0 || groupFilter !== "all";

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "created_at" ? "desc" : "asc");
    }
    setPage(1);
  }

  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = initialItems.filter((log) => {
      if (groupFilter !== "all" && entityGroup(log.entity_type) !== groupFilter)
        return false;
      if (!q) return true;
      return (
        (log.action ?? "").toLowerCase().includes(q) ||
        (AUDIT_ACTION_LABELS[log.action] ?? "").toLowerCase().includes(q) ||
        (log.actor_name ?? "").toLowerCase().includes(q) ||
        (log.entity_type ?? "").toLowerCase().includes(q) ||
        (log.reason ?? "").toLowerCase().includes(q)
      );
    });
    const mult = sortDir === "asc" ? 1 : -1;
    return [...list].sort(
      (a, b) => (a[sortKey] ?? "").localeCompare(b[sortKey] ?? "", "id") * mult,
    );
  }, [initialItems, search, groupFilter, sortKey, sortDir]);

  const paged = sorted.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="grid gap-4">
      <div className="admin-toolbar">
        <label htmlFor="audit-search" className="sr-only">
          Cari aksi, aktor, entitas, atau alasan
        </label>
        <input
          id="audit-search"
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Cari aksi, aktor, entitas, atau alasan..."
          className="admin-input min-w-0 flex-1 basis-56"
        />
        <label htmlFor="audit-group" className="sr-only">
          Filter kelompok entitas
        </label>
        <select
          id="audit-group"
          value={groupFilter}
          onChange={(e) => {
            setGroupFilter(e.target.value);
            setPage(1);
          }}
          className="admin-input"
        >
          <option value="all">Semua Entitas ({initialItems.length})</option>
          <option value="users">Pengguna &amp; Mitra</option>
          <option value="content">Konten, Ulasan &amp; Kompetensi</option>
          <option value="ai">AI &amp; Sistem</option>
        </select>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setGroupFilter("all");
              setPage(1);
            }}
            className="ui-focus admin-outline-link"
          >
            <RotateCcw size={14} aria-hidden="true" />
            Atur ulang
          </button>
        )}
      </div>

      {sorted.length === 0 ? (
        <EmptyState title="Belum ada catatan audit">
          <p className="text-sm text-muted-foreground">
            {hasFilters
              ? "Ubah kata kunci atau filter entitas untuk melihat catatan lain."
              : "Aktivitas administratif sensitif akan tampil otomatis di sini."}
          </p>
        </EmptyState>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table
              className="admin-table min-w-[52rem]"
              aria-label="Buku besar audit logs append-only"
            >
              <thead>
                <tr>
                  <th aria-sort={ariaSortValue(sortKey === "action", sortDir)}>
                    <AdminSortButton
                      label="Aksi & Entitas"
                      active={sortKey === "action"}
                      direction={sortDir}
                      onClick={() => toggleSort("action")}
                    />
                  </th>
                  <th
                    aria-sort={ariaSortValue(sortKey === "actor_name", sortDir)}
                  >
                    <AdminSortButton
                      label="Aktor"
                      active={sortKey === "actor_name"}
                      direction={sortDir}
                      onClick={() => toggleSort("actor_name")}
                    />
                  </th>
                  <th>Alasan / Catatan</th>
                  <th
                    aria-sort={ariaSortValue(sortKey === "created_at", sortDir)}
                  >
                    <AdminSortButton
                      label="Waktu (WIB)"
                      active={sortKey === "created_at"}
                      direction={sortDir}
                      onClick={() => toggleSort("created_at")}
                    />
                  </th>
                </tr>
              </thead>
              <tbody>
                {paged.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <div className="grid gap-1">
                        <span
                          className={cn(
                            "admin-badge",
                            actionBadgeClass(log.action),
                          )}
                        >
                          {AUDIT_ACTION_LABELS[log.action] ?? log.action}
                        </span>
                        <span className="stitch-mono text-[11px] text-muted-foreground">
                          <code className="admin-code-chip">
                            {log.entity_type}
                          </code>{" "}
                          · {(log.entity_id ?? "—").slice(0, 8)}
                        </span>
                      </div>
                    </td>
                    <td className="text-xs">
                      <span className="block font-semibold text-primary">
                        {log.actor_name}
                      </span>
                      <span className="text-muted-foreground">
                        {log.actor_role}
                      </span>
                    </td>
                    <td className="max-w-sm text-xs leading-5 text-foreground">
                      {log.reason || (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="stitch-mono text-xs text-muted-foreground whitespace-nowrap">
                      {formatWib(log.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPagination
            total={sorted.length}
            page={page}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            itemLabel="catatan audit"
          />
        </>
      )}
    </div>
  );
}
