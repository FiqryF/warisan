"use client";

import { useState, type SubmitEvent } from "react";
import { CheckCircle2, Database, Plus, RefreshCw } from "lucide-react";
import { Badge, Card } from "@/components/ui/surfaces";
import { EmptyState } from "@/components/ui/feedback";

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

export function AdminKnowledgeManager({
  initialItems,
}: Readonly<{ initialItems: readonly AdminKnowledgeSourceItem[] }>) {
  const [items, setItems] = useState<AdminKnowledgeSourceItem[]>([
    ...initialItems,
  ]);
  const [showCreate, setShowCreate] = useState(false);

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

  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
    }
  }

  async function handleSourceAction(
    id: string,
    action: "approve_publish" | "deactivate" | "archive",
  ) {
    setBusyId(id);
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
      setNotice(
        action === "deactivate"
          ? "Sumber dinonaktifkan (`ai_allowed = false`) dan otomatis dikecualikan dari retrieval AI."
          : `Status sumber diperbarui (${action}).`,
      );
    } catch {
      setErrorMsg("Gangguan jaringan saat memperbarui sumber.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleIngest(id: string) {
    setBusyId(id);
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
    }
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Sumber web langsung (`open_web`) tidak pernah otomatis menjadi sumber
          permanen. Setiap penambahan sumber wajib melewati validasi SSRF HTTPS
          dan persetujuan Admin.
        </p>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="ui-focus inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
        >
          <Plus size={16} aria-hidden="true" />
          <span>
            {showCreate ? "Tutup Formulir" : "Tambah Kandidat Sumber"}
          </span>
        </button>
      </div>

      {errorMsg && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {errorMsg}
        </p>
      )}
      {notice && (
        <output className="flex items-center gap-2 rounded-lg border border-primary/30 bg-surface-sage p-3 text-sm text-primary">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{notice}</span>
        </output>
      )}

      {showCreate && (
        <Card className="grid gap-4 bg-surface-sage p-5">
          <h2 className="font-display text-lg font-bold text-primary">
            Tambah Kandidat Sumber Pengetahuan AI
          </h2>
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
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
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
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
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
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="official_publication">Publikasi Resmi</option>
                  <option value="academic_reference">Referensi Akademik</option>
                  <option value="institutional_doc">Dokumen Lembaga</option>
                  <option value="culture_archive">Arsip Budaya</option>
                </select>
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
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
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
                  className="ui-focus min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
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
                className="ui-focus rounded-lg border border-input bg-background p-3 text-sm"
              />
            </div>
            <div>
              <button
                type="submit"
                disabled={busyId === "create"}
                className="ui-focus min-h-11 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                {busyId === "create"
                  ? "Menyimpan..."
                  : "Simpan Kandidat Sumber"}
              </button>
            </div>
          </form>
        </Card>
      )}

      {items.length === 0 ? (
        <EmptyState title="Belum ada sumber pengetahuan AI">
          <p>Tambahkan kandidat sumber atau jalankan skrip ingestion utama.</p>
        </EmptyState>
      ) : (
        <ul className="grid gap-3">
          {items.map((src) => {
            const isBusy = busyId === src.id;
            return (
              <li key={src.id}>
                <Card className="grid gap-2 bg-background p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge className="bg-surface-sage text-primary">
                          {src.status}
                        </Badge>
                        <Badge
                          className={
                            src.ai_allowed
                              ? "bg-primary text-primary-foreground"
                              : "border border-border bg-background text-muted-foreground"
                          }
                        >
                          {src.ai_allowed ? "Aktif di RAG" : "Nonaktif di RAG"}
                        </Badge>
                        <span className="stitch-mono text-xs text-muted-foreground">
                          <Database
                            size={12}
                            aria-hidden="true"
                            className="mr-1 inline"
                          />
                          {src.chunks_count} chunks · {src.source_type}
                        </span>
                      </div>
                      <h3 className="mt-1 font-display text-base font-bold text-primary">
                        {src.title}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Penerbit: {src.publisher ?? "WARISAN"} · Verifikasi:{" "}
                        {src.verification_status}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {src.status !== "published" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleSourceAction(src.id, "approve_publish")
                          }
                          className="ui-focus min-h-10 rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground"
                        >
                          Setujui &amp; Aktifkan
                        </button>
                      )}
                      {src.status === "published" && src.ai_allowed && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleIngest(src.id)}
                            className="ui-focus inline-flex min-h-10 items-center gap-1 rounded-full border border-primary px-3 text-xs font-semibold text-primary"
                          >
                            <RefreshCw size={12} aria-hidden="true" />
                            Ingest / Re-index
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleSourceAction(src.id, "deactivate")
                            }
                            className="ui-focus min-h-10 rounded-full border border-destructive px-3 text-xs font-semibold text-destructive"
                          >
                            Nonaktifkan dari AI
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
