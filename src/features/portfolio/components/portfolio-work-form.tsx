"use client";

import { useState } from "react";
import { Card } from "@/components/ui/surfaces";
import {
  MAX_PORTFOLIO_MEDIA_BYTES,
  PORTFOLIO_ALLOWED_MIME_TYPES,
  type PortfolioVisibility,
  type PortfolioWorkItemView,
} from "@/features/portfolio/schemas";

interface PortfolioWorkFormProps {
  readonly mode: "create" | "edit";
  readonly initialItem?: PortfolioWorkItemView;
  readonly cultures: readonly { id: string; slug: string; name: string }[];
  readonly onSaved: (item: PortfolioWorkItemView) => void;
  readonly onCancel: () => void;
}

function isAllowedMime(value: string): boolean {
  return (PORTFOLIO_ALLOWED_MIME_TYPES as readonly string[]).includes(value);
}

function describeSubmitLabel(
  submitting: boolean,
  mode: "create" | "edit",
): string {
  if (submitting) return "Menyimpan...";
  return mode === "edit" ? "Simpan Perubahan" : "Simpan Karya Budaya";
}

export function PortfolioWorkForm({
  mode,
  initialItem,
  cultures,
  onSaved,
  onCancel,
}: PortfolioWorkFormProps) {
  const [title, setTitle] = useState(initialItem?.title ?? "");
  const [cultureId, setCultureId] = useState(
    initialItem?.culture_id ?? cultures[0]?.id ?? "",
  );
  const [description, setDescription] = useState(
    initialItem?.description ?? "",
  );
  const [visibility, setVisibility] = useState<PortfolioVisibility>(
    initialItem?.visibility ?? "private",
  );
  const [categoryLabel, setCategoryLabel] = useState(
    initialItem?.category_label ?? "",
  );
  const [createdDate, setCreatedDate] = useState(
    initialItem?.created_date ?? "",
  );
  const [learningContext, setLearningContext] = useState(
    initialItem?.learning_context ?? "",
  );
  const [attribution, setAttribution] = useState(
    initialItem?.attribution ?? "",
  );
  const [mediaPath, setMediaPath] = useState<string | null>(
    initialItem?.media_path ?? null,
  );
  const [removeMedia, setRemoveMedia] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploadStatus(null);

    if (!isAllowedMime(file.type)) {
      setErrorMsg(
        "Format file tidak didukung. Gunakan JPG, PNG, WebP, atau PDF.",
      );
      return;
    }
    if (file.size <= 0 || file.size > MAX_PORTFOLIO_MEDIA_BYTES) {
      setErrorMsg("Ukuran berkas melebihi batas maksimal 10 MB.");
      return;
    }

    setUploading(true);
    setUploadStatus("Menyiapkan tautan unggah aman...");
    try {
      const signRes = await fetch("/api/v1/portfolio/media/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          content_type: file.type,
          size_bytes: file.size,
        }),
      });
      const signJson = (await signRes.json().catch(() => null)) as {
        success?: boolean;
        data?: { upload_url?: string; storage_path?: string };
        error?: { message?: string };
      } | null;

      if (
        !signRes.ok ||
        !signJson?.success ||
        !signJson.data?.upload_url ||
        !signJson.data.storage_path
      ) {
        setErrorMsg(
          signJson?.error?.message ?? "Gagal menyiapkan tautan unggah media.",
        );
        setUploadStatus(null);
        return;
      }

      setUploadStatus("Mengunggah berkas ke penyimpanan privat...");
      const putRes = await fetch(signJson.data.upload_url, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });

      if (!putRes.ok) {
        setErrorMsg("Unggahan berkas gagal. Silakan coba kembali.");
        setUploadStatus(null);
        return;
      }

      setMediaPath(signJson.data.storage_path);
      setRemoveMedia(false);
      setUploadStatus(`Media berhasil diunggah (${file.name}).`);
    } catch {
      setErrorMsg("Terjadi gangguan jaringan saat mengunggah media.");
      setUploadStatus(null);
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || uploading) return;
    setSubmitting(true);
    setErrorMsg(null);

    const endpoint =
      mode === "edit" && initialItem
        ? `/api/v1/portfolio/items/${initialItem.id}`
        : "/api/v1/portfolio/items";
    const method = mode === "edit" ? "PATCH" : "POST";

    const payload: Record<string, unknown> = {
      title: title.trim(),
      culture_id: cultureId,
      description: description.trim(),
      visibility,
    };
    if (categoryLabel.trim()) payload.category_label = categoryLabel.trim();
    if (createdDate.trim()) payload.created_date = createdDate.trim();
    if (learningContext.trim()) {
      payload.learning_context = learningContext.trim();
    }
    if (attribution.trim()) payload.attribution = attribution.trim();
    if (mode === "edit" && removeMedia) {
      payload.remove_media = true;
    } else if (mediaPath) {
      payload.media_path = mediaPath;
    }

    try {
      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await response.json().catch(() => null)) as {
        success?: boolean;
        data?: { item?: PortfolioWorkItemView };
        error?: { message?: string };
      } | null;

      if (!response.ok || !json?.success || !json.data?.item) {
        setErrorMsg(
          json?.error?.message ?? "Karya budaya tidak dapat disimpan.",
        );
        return;
      }

      onSaved(json.data.item);
    } catch {
      setErrorMsg("Gangguan jaringan saat menyimpan karya budaya.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="grid gap-4 border-primary/30 bg-background p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-lg font-bold text-primary">
          {mode === "edit"
            ? "Edit Karya Budaya"
            : "Tambah Karya Budaya Mandiri"}
        </h3>
        <span className="stitch-mono text-xs text-muted-foreground">
          Status: Karya Mandiri (bukan validasi mentor)
        </span>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-4">
        <div className="grid gap-3 md:grid-cols-2">
          <label className="grid gap-1">
            <span className="text-xs font-semibold text-foreground">
              Judul Karya *
            </span>
            <input
              type="text"
              required
              minLength={3}
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Latihan Pola Batik Tulis Parang"
              className="ui-focus min-h-11 rounded-xl border border-border bg-surface-sage/40 px-3 text-sm"
            />
          </label>

          <label className="grid gap-1">
            <span className="text-xs font-semibold text-foreground">
              Budaya Terkait *
            </span>
            <select
              required
              value={cultureId}
              onChange={(e) => setCultureId(e.target.value)}
              className="ui-focus min-h-11 rounded-xl border border-border bg-surface-sage/40 px-3 text-sm"
            >
              {cultures.map((culture) => (
                <option key={culture.id} value={culture.id}>
                  {culture.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="grid gap-1">
          <span className="text-xs font-semibold text-foreground">
            Deskripsi Proses & Karya *
          </span>
          <textarea
            required
            minLength={10}
            maxLength={2000}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan latar budaya, proses pembuatan, bahan, serta pembelajaran yang diperoleh..."
            className="ui-focus rounded-xl border border-border bg-surface-sage/40 p-3 text-sm"
          />
        </label>

        <div className="grid gap-3 md:grid-cols-3">
          <label className="grid gap-1">
            <span className="text-xs font-semibold text-foreground">
              Kategori Karya (Opsional)
            </span>
            <input
              type="text"
              maxLength={80}
              value={categoryLabel}
              onChange={(e) => setCategoryLabel(e.target.value)}
              placeholder="Kriya, Musik, Fotografi..."
              className="ui-focus min-h-11 rounded-xl border border-border bg-surface-sage/40 px-3 text-sm"
            />
          </label>

          <label className="grid gap-1">
            <span className="text-xs font-semibold text-foreground">
              Tanggal Pembuatan (Opsional)
            </span>
            <input
              type="date"
              value={createdDate}
              onChange={(e) => setCreatedDate(e.target.value)}
              className="ui-focus min-h-11 rounded-xl border border-border bg-surface-sage/40 px-3 text-sm"
            />
          </label>

          <label className="grid gap-1">
            <span className="text-xs font-semibold text-foreground">
              Visibilitas Karya
            </span>
            <select
              value={visibility}
              onChange={(e) =>
                setVisibility(e.target.value as PortfolioVisibility)
              }
              className="ui-focus min-h-11 rounded-xl border border-border bg-surface-sage/40 px-3 text-sm"
            >
              <option value="private">Privat (Hanya Saya)</option>
              <option value="public">
                Publik (Tampil bila Portofolio Dipublikasikan)
              </option>
            </select>
          </label>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <label className="grid gap-1">
            <span className="text-xs font-semibold text-foreground">
              Konteks Belajar (Opsional)
            </span>
            <input
              type="text"
              maxLength={400}
              value={learningContext}
              onChange={(e) => setLearningContext(e.target.value)}
              placeholder="Latihan mandiri, tugas sanggar, atau refleksi workshop"
              className="ui-focus min-h-11 rounded-xl border border-border bg-surface-sage/40 px-3 text-sm"
            />
          </label>

          <label className="grid gap-1">
            <span className="text-xs font-semibold text-foreground">
              Sumber / Atribusi (Opsional)
            </span>
            <input
              type="text"
              maxLength={240}
              value={attribution}
              onChange={(e) => setAttribution(e.target.value)}
              placeholder="Dokumentasi pribadi / sumber rujukan motif"
              className="ui-focus min-h-11 rounded-xl border border-border bg-surface-sage/40 px-3 text-sm"
            />
          </label>
        </div>

        <div className="grid gap-2 rounded-xl border border-border bg-surface-sage/30 p-4">
          <label className="grid gap-1">
            <span className="text-xs font-semibold text-foreground">
              Lampiran Media Karya (JPG, PNG, WebP, atau PDF maks. 10 MB)
            </span>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
              disabled={uploading}
              onChange={handleFileChange}
              className="ui-focus text-xs"
            />
          </label>
          {uploadStatus && (
            <output className="text-xs font-medium text-primary">
              {uploadStatus}
            </output>
          )}
          {mediaPath && !removeMedia && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="stitch-mono">
                Berkas terpasang: {mediaPath.split("/").at(-1)}
              </span>
              {mode === "edit" && (
                <button
                  type="button"
                  onClick={() => {
                    setRemoveMedia(true);
                    setMediaPath(null);
                    setUploadStatus(
                      "Media akan dilepas saat perubahan disimpan.",
                    );
                  }}
                  className="ui-focus font-semibold text-destructive underline"
                >
                  Hapus Lampiran Media
                </button>
              )}
            </div>
          )}
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {errorMsg}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={submitting || uploading}
            className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
          >
            {describeSubmitLabel(submitting, mode)}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="ui-focus inline-flex min-h-11 items-center rounded-full border border-border px-5 text-sm font-semibold text-foreground hover:bg-muted"
          >
            Batal
          </button>
        </div>
      </form>
    </Card>
  );
}
