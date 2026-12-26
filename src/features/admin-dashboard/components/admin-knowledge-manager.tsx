"use client";

import { useMemo, useState, type SubmitEvent } from "react";
import {
  Database,
  ExternalLink,
  Plus,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { EmptyState } from "@/components/ui/feedback";
import { cn } from "@/lib/utils/cn";
import {
  AdminConfirmDialog,
  AdminFeedbackBanner,
  AdminPagination,
  AdminSortButton,
  ariaSortValue,
  type SortDirection,
} from "./admin-ui";

interface AdminKnowledgeSourceItem {
  readonly id: string;
  readonly title: string;
  readonly publisher: string | null;
  readonly source_type: string;
  readonly source_url: string | null;
  readonly status: string;
  readonly verification_status: string;
  readonly ai_allowed: boolean;
  readonly chunks_count: number;
  readonly updated_at: string;
}

type SortKey = "title" | "source_type" | "status" | "chunks_count";

const SOURCE_STATUS_LABELS: Record<string, string> = {
  draft: "Draf",
  pending_review: "Menunggu Tinjauan",
  published: "Terbit",
  archived: "Diarsipkan",
};

const SOURCE_TYPE_LABELS: Record<string, string> = {
  culture_archive: "Arsip Budaya",
  official_publication: "Publikasi Resmi",
  academic_reference: "Referensi Akademik",
  institutional_doc: "Dokumen Lembaga",
};

function sourceStatusBadgeClass(status: string): string {
  if (status === "published") return "admin-badge-success";
  if (status === "pending_review") return "admin-badge-gold";
  return "admin-badge-neutral";
}

export function AdminKnowledgeManager({
  initialItems,
}: Readonly<{ initialItems: readonly AdminKnowledgeSourceItem[] }>) {
  const [items, setItems] = useState<AdminKnowledgeSourceItem[]>([
    ...initialItems,
  ]);
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState("");
  const [ragFilter, setRagFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("title");
  const [sortDir, setSortDir] = useState<SortDirection>("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [title, setTitle] = useState("");
  const [publisher, setPublisher] = useState("");
  const [sourceType, setSourceType] = useState<
    | "culture_archive"
    | "official_publication"
    | "academic_reference"
    | "institutional_doc"
  >("official_publication");
  const [sourceUrl, setSourceUrl] = useState("https://");
  const [licenseInfo, setLicenseInfo] = useState(
    "Domain Publik / Lisensi Pendidikan",
  );
  const [contentText, setContentText] = useState("");

  const [confirmAction, setConfirmAction] = useState<{
    source: AdminKnowledgeSourceItem;
    action: "deactivate" | "archive";
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeRagCount = items.filter(
    (s) => s.status === "published" && s.ai_allowed,
  ).length;
  const totalChunks = items.reduce((sum, s) => sum + s.chunks_count, 0);
  const draftOrArchivedCount = items.filter(
    (s) => s.status !== "published",
  ).length;
  const hasFilters = search.trim().length > 0 || ragFilter !== "all";

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "chunks_count" ? "desc" : "asc");
    }
    setPage(1);
  }

  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((src) => {
      if (
        ragFilter === "active" &&
        !(src.status === "published" && src.ai_allowed)
      )
        return false;
      if (
        ragFilter === "inactive" &&
        !(src.status === "published" && !src.ai_allowed)
      )
        return false;
      if (ragFilter === "other" && src.status === "published") return false;
      if (!q) return true;
      return (
        (src.title ?? "").toLowerCase().includes(q) ||
        (src.publisher ?? "").toLowerCase().includes(q) ||
        (src.source_type ?? "").toLowerCase().includes(q)
      );
    });
    const mult = sortDir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === "chunks_count") {
        return (a.chunks_count - b.chunks_count) * mult;
      }
      return (a[sortKey] ?? "").localeCompare(b[sortKey] ?? "", "id") * mult;
    });
  }, [items, search, ragFilter, sortKey, sortDir]);

  const paged = sorted.slice((page - 1) * pageSize, page * pageSize);

  async function refreshList() {
    const res = await fetch("/api/v1/admin/knowledge-sources", {
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: { items: AdminKnowledgeSourceItem[] };
    } | null;
    if (json?.success && json.data) {
      setItems(json.data.items);
    }
  }

  async function handleCreate(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusyId("create");
    setBusyAction("create");
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/v1/admin/knowledge-sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          publisher,
          source_type: sourceType,
          source_url: sourceUrl === "https://" ? "" : sourceUrl,
          license_info: licenseInfo,
          content_text: contentText || undefined,
          ai_allowed: true,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setErrorMsg(
          json?.error?.message ?? "Sumber pengetahuan gagal ditambahkan.",
        );
        return;
      }
      await refreshList();
      setShowCreate(false);
      setTitle("");
      setPublisher("");
      setSourceUrl("https://");
      setContentText("");
      setNotice(
        "Kandidat sumber pengetahuan berhasil dibuat (status: Draf). Setujui sumber lalu jalankan ingestion.",
      );
    } catch {
      setErrorMsg("Gangguan jaringan saat menyimpan kandidat sumber.");
    } finally {
      setBusyId(null);
      setBusyAction(null);
    }
  }

  async function handleSourceAction(
    id: string,
    action: "approve_publish" | "deactivate" | "archive",
  ) {
    setBusyId(id);
    setBusyAction(action);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/v1/admin/knowledge-sources/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message ?? "Status sumber gagal diperbarui.");
        return;
      }
      await refreshList();
      setConfirmAction(null);
      if (action === "deactivate") {
        setNotice(
          "Sumber berhasil dinonaktifkan dan otomatis dikecualikan dari retrieval Asisten Budaya AI.",
        );
      } else if (action === "archive") {
        setNotice(
          "Sumber berhasil diarsipkan dan tidak lagi digunakan pada RAG.",
        );
      } else {
        setNotice("Sumber disetujui dan diaktifkan untuk retrieval AI.");
      }
    } catch {
      setErrorMsg("Gangguan jaringan saat memperbarui sumber.");
    } finally {
      setBusyId(null);
      setBusyAction(null);
    }
  }

  async function handleIngest(id: string) {
    setBusyId(id);
    setBusyAction("ingest");
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/v1/admin/knowledge-sources/${id}/ingest`, {
        method: "POST",
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        data?: { chunks_ingested: number };
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.success) {
        setErrorMsg(
          json?.error?.message ?? "Ingestion sumber gagal dijalankan.",
        );
        return;
      }
      await refreshList();
      setNotice(
        `Ingestion idempoten berhasil (${json.data?.chunks_ingested ?? 1} chunk terindeks ke pgvector 768 dimensi).`,
      );
    } catch {
      setErrorMsg("Gangguan jaringan saat menjalankan ingestion.");
    } finally {
      setBusyId(null);
      setBusyAction(null);
    }
  }

  return (
    <div className="grid gap-5">
      <dl className="admin-kpi-strip" aria-label="Ringkasan knowledge base AI">
        <div className="admin-kpi-card">
          <dt>Total sumber</dt>
          <dd>{items.length}</dd>
        </div>
        <div className="admin-kpi-card">
          <dt>Aktif di RAG</dt>
          <dd>{activeRagCount}</dd>
        </div>
        <div className="admin-kpi-card">
          <dt>Total chunks</dt>
          <dd>{totalChunks}</dd>
        </div>
        <div className="admin-kpi-card">
          <dt>Draf / arsip</dt>
          <dd>{draftOrArchivedCount}</dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-xs leading-5 text-muted-foreground">
          Sumber web langsung (<code className="admin-code-chip">open_web</code>
          ) tidak pernah otomatis menjadi sumber permanen. Setiap penambahan
          sumber wajib melewati validasi SSRF HTTPS dan persetujuan Admin.
        </p>
        <button
          type="button"
          onClick={() => {
            setErrorMsg(null);
            setShowCreate(true);
          }}
          className="ui-focus admin-btn-primary"
        >
          <Plus size={16} aria-hidden="true" />
          <span>Tambah Kandidat Sumber</span>
        </button>
      </div>

      <div className="admin-toolbar">
        <label htmlFor="ks-search" className="sr-only">
          Cari sumber pengetahuan
        </label>
        <input
          id="ks-search"
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Cari judul, penerbit, atau jenis sumber..."
          className="admin-input min-w-0 flex-1 basis-56"
        />
        <label htmlFor="ks-filter" className="sr-only">
          Filter status RAG
        </label>
        <select
          id="ks-filter"
          value={ragFilter}
          onChange={(e) => {
            setRagFilter(e.target.value);
            setPage(1);
          }}
          className="admin-input"
        >
          <option value="all">Semua Sumber ({items.length})</option>
          <option value="active">Aktif di RAG</option>
          <option value="inactive">Nonaktif di RAG</option>
          <option value="other">Draf / Arsip</option>
        </select>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setRagFilter("all");
              setPage(1);
            }}
            className="ui-focus admin-outline-link"
          >
            <RotateCcw size={14} aria-hidden="true" />
            Atur ulang
          </button>
        )}
      </div>

      <AdminFeedbackBanner
        error={errorMsg}
        notice={notice}
        onDismissError={() => setErrorMsg(null)}
        onDismissNotice={() => setNotice(null)}
      />

      {sorted.length === 0 ? (
        <EmptyState title="Belum ada sumber pengetahuan AI">
          <p className="text-sm text-muted-foreground">
            {hasFilters
              ? "Ubah kata kunci atau filter RAG untuk melihat sumber lainnya."
              : "Tambahkan kandidat sumber atau jalankan skrip ingestion utama."}
          </p>
        </EmptyState>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table
              className="admin-table min-w-[54rem]"
              aria-label="Daftar sumber pengetahuan RAG"
            >
              <thead>
                <tr>
                  <th aria-sort={ariaSortValue(sortKey === "title", sortDir)}>
                    <AdminSortButton
                      label="Sumber & Penerbit"
                      active={sortKey === "title"}
                      direction={sortDir}
                      onClick={() => toggleSort("title")}
                    />
                  </th>
                  <th
                    aria-sort={ariaSortValue(
                      sortKey === "source_type",
                      sortDir,
                    )}
                  >
                    <AdminSortButton
                      label="Jenis"
                      active={sortKey === "source_type"}
                      direction={sortDir}
                      onClick={() => toggleSort("source_type")}
                    />
                  </th>
                  <th aria-sort={ariaSortValue(sortKey === "status", sortDir)}>
                    <AdminSortButton
                      label="Status & RAG"
                      active={sortKey === "status"}
                      direction={sortDir}
                      onClick={() => toggleSort("status")}
                    />
                  </th>
                  <th
                    aria-sort={ariaSortValue(
                      sortKey === "chunks_count",
                      sortDir,
                    )}
                  >
                    <AdminSortButton
                      label="Chunks"
                      active={sortKey === "chunks_count"}
                      direction={sortDir}
                      onClick={() => toggleSort("chunks_count")}
                    />
                  </th>
                  <th className="text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((src) => {
                  const isBusy = busyId === src.id;
                  return (
                    <tr key={src.id}>
                      <td className="max-w-md">
                        <p className="font-semibold text-primary">
                          {src.title}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span>
                            {src.publisher ?? "WARISAN"} · Verifikasi:{" "}
                            {src.verification_status}
                          </span>
                          {src.source_url && (
                            <a
                              href={src.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ui-focus inline-flex items-center gap-1 font-semibold text-primary underline underline-offset-2"
                            >
                              Tautan
                              <ExternalLink size={11} aria-hidden="true" />
                            </a>
                          )}
                        </p>
                      </td>
                      <td className="text-xs text-foreground whitespace-nowrap">
                        {SOURCE_TYPE_LABELS[src.source_type] ?? src.source_type}
                      </td>
                      <td>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={cn(
                              "admin-badge",
                              sourceStatusBadgeClass(src.status),
                            )}
                          >
                            {SOURCE_STATUS_LABELS[src.status] ?? src.status}
                          </span>
                          <span
                            className={cn(
                              "admin-badge",
                              src.ai_allowed
                                ? "admin-badge-info"
                                : "admin-badge-neutral",
                            )}
                          >
                            {src.ai_allowed ? "RAG Aktif" : "Nonaktif"}
                          </span>
                        </div>
                      </td>
                      <td className="stitch-mono text-xs font-semibold text-primary whitespace-nowrap">
                        <Database
                          size={12}
                          aria-hidden="true"
                          className="mr-1 inline opacity-70"
                        />
                        {src.chunks_count}
                      </td>
                      <td>
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {src.status !== "published" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleSourceAction(
                                  src.id,
                                  "approve_publish",
                                )
                              }
                              className="ui-focus admin-btn-primary"
                            >
                              {isBusy && busyAction === "approve_publish"
                                ? "Memproses..."
                                : "Aktifkan"}
                            </button>
                          )}
                          {src.status === "published" && src.ai_allowed && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleIngest(src.id)}
                                className="ui-focus admin-outline-link"
                              >
                                <RefreshCw size={12} aria-hidden="true" />
                                {isBusy && busyAction === "ingest"
                                  ? "Indeks..."
                                  : "Re-index"}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  setConfirmAction({
                                    source: src,
                                    action: "deactivate",
                                  })
                                }
                                className="ui-focus admin-btn-danger"
                              >
                                Nonaktifkan
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  setConfirmAction({
                                    source: src,
                                    action: "archive",
                                  })
                                }
                                className="ui-focus admin-outline-link"
                              >
                                Arsipkan
                              </button>
                            </>
                          )}
                          {src.status === "published" && !src.ai_allowed && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleSourceAction(
                                    src.id,
                                    "approve_publish",
                                  )
                                }
                                className="ui-focus admin-btn-primary"
                              >
                                Aktifkan Lagi
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  setConfirmAction({
                                    source: src,
                                    action: "archive",
                                  })
                                }
                                className="ui-focus admin-outline-link"
                              >
                                Arsipkan
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <AdminPagination
            total={sorted.length}
            page={page}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            itemLabel="sumber"
          />
        </>
      )}

      <AdminConfirmDialog
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Tambah Kandidat Sumber Pengetahuan AI"
        description="Sumber baru disimpan sebagai draf hingga diverifikasi dan diaktifkan Admin."
      >
        <form onSubmit={(e) => void handleCreate(e)} className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1">
              <label htmlFor="ks-title" className="text-xs font-semibold">
                Judul Sumber
              </label>
              <input
                id="ks-title"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="admin-input w-full"
              />
            </div>
            <div className="grid gap-1">
              <label htmlFor="ks-pub" className="text-xs font-semibold">
                Penerbit / Lembaga
              </label>
              <input
                id="ks-pub"
                required
                minLength={2}
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                className="admin-input w-full"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1">
              <label htmlFor="ks-type" className="text-xs font-semibold">
                Jenis Sumber
              </label>
              <select
                id="ks-type"
                value={sourceType}
                onChange={(e) =>
                  setSourceType(
                    e.target.value as
                      | "culture_archive"
                      | "official_publication"
                      | "academic_reference"
                      | "institutional_doc",
                  )
                }
                className="admin-input w-full"
              >
                <option value="official_publication">Publikasi Resmi</option>
                <option value="academic_reference">Referensi Akademik</option>
                <option value="institutional_doc">Dokumen Lembaga</option>
                <option value="culture_archive">Arsip Budaya</option>
              </select>
            </div>
            <div className="grid gap-1">
              <label htmlFor="ks-lic" className="text-xs font-semibold">
                Lisensi Penggunaan
              </label>
              <input
                id="ks-lic"
                required
                value={licenseInfo}
                onChange={(e) => setLicenseInfo(e.target.value)}
                className="admin-input w-full"
              />
            </div>
          </div>
          <div className="grid gap-1">
            <label htmlFor="ks-url" className="text-xs font-semibold">
              URL HTTPS (Validasi SSRF)
            </label>
            <input
              id="ks-url"
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              className="admin-input w-full"
            />
          </div>
          <div className="grid gap-1">
            <label htmlFor="ks-content" className="text-xs font-semibold">
              Teks Konten Terkurasi untuk Ingestion (min. 50 karakter)
            </label>
            <textarea
              id="ks-content"
              rows={4}
              minLength={50}
              value={contentText}
              onChange={(e) => setContentText(e.target.value)}
              className="admin-input h-auto w-full py-2.5"
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="ui-focus admin-outline-link"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busyId === "create"}
              className="ui-focus admin-btn-primary"
            >
              {busyId === "create" ? "Menyimpan..." : "Simpan Kandidat Sumber"}
            </button>
          </div>
        </form>
      </AdminConfirmDialog>

      <AdminConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        tone={confirmAction?.action === "deactivate" ? "danger" : "warning"}
        title={
          confirmAction?.action === "deactivate"
            ? "Nonaktifkan Sumber dari RAG AI"
            : "Arsipkan Sumber Pengetahuan"
        }
        description={
          confirmAction
            ? `Konfirmasi tindakan pada "${confirmAction.source.title}". Perubahan langsung memengaruhi retrieval Asisten Budaya AI.`
            : undefined
        }
      >
        {confirmAction && (
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setConfirmAction(null)}
              className="ui-focus admin-outline-link"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={busyId === confirmAction.source.id}
              onClick={() =>
                void handleSourceAction(
                  confirmAction.source.id,
                  confirmAction.action,
                )
              }
              className={
                confirmAction.action === "deactivate"
                  ? "ui-focus admin-btn-danger-solid"
                  : "ui-focus admin-btn-primary"
              }
            >
              {busyId === confirmAction.source.id
                ? "Memproses..."
                : confirmAction.action === "deactivate"
                  ? "Ya, Nonaktifkan"
                  : "Ya, Arsipkan"}
            </button>
          </div>
        )}
      </AdminConfirmDialog>
    </div>
  );
}
