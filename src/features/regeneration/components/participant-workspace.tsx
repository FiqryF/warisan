"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileUp,
  Lock,
  MessageSquare,
  Send,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Input } from "@/components/ui/form-controls";
import { Badge, Card } from "@/components/ui/surfaces";
import { cn } from "@/lib/utils/cn";
import {
  APPLICATION_STATUS_LABELS,
  type MilestoneAccessState,
} from "../engine";
import type { ApplicationStatus, MilestoneStatus } from "../schemas";

export type WorkspaceMilestoneItem = {
  id: string;
  sort_order: number;
  title: string;
  week_label: string | null;
  objective: string | null;
  required_activity: string | null;
  expected_outcome: string | null;
  required_submission: string | null;
  progress_id: string | null;
  status: MilestoneStatus;
  access_state: MilestoneAccessState;
  reviewed_at: string | null;
  evidence: {
    summary: string;
    reflection: string;
    reference_url: string | null;
    file_name: string | null;
    file_signed_url: string | null;
    submitted_at: string;
    mentor_feedback: string | null;
    reviewed_by_name: string | null;
  } | null;
};

export type WorkspaceEvaluationItem = {
  id: string;
  score: number;
  feedback: string | null;
  result: "competent" | "not_yet_competent";
  created_at: string;
  validations: Array<{
    id: string;
    skill_id: string;
    skill_name: string;
    level: string;
    status: string;
    validated_at: string;
  }>;
};

const ACCESS_LABELS: Record<MilestoneAccessState, string> = {
  approved: "Disetujui Mentor",
  submitted: "Menunggu Tinjauan",
  revision_required: "Perlu Revisi",
  available: "Siap Dikerjakan",
  locked: "Terkunci",
};

export function ParticipantWorkspace({
  applicationId,
  applicationStatus,
  programTitle,
  programSlug,
  mentorName,
  progress,
  milestones,
  evaluations,
}: Readonly<{
  applicationId: string;
  applicationStatus: ApplicationStatus;
  programTitle: string;
  programSlug: string;
  mentorName: string;
  progress: {
    approved_count: number;
    submitted_count: number;
    total_count: number;
    progress_percent: number;
    all_approved: boolean;
    next_milestone_id: string | null;
  };
  milestones: WorkspaceMilestoneItem[];
  evaluations: WorkspaceEvaluationItem[];
}>) {
  const router = useRouter();
  const isParticipantActive = ["accepted", "in_progress", "completed"].includes(
    applicationStatus,
  );
  const initialSelected = progress.next_milestone_id ?? milestones[0]?.id ?? "";
  const [selectedId, setSelectedId] = useState<string>(initialSelected);
  const selected =
    milestones.find((m) => m.id === selectedId) ?? milestones[0] ?? null;

  const [summary, setSummary] = useState(selected?.evidence?.summary ?? "");
  const [reflection, setReflection] = useState(
    selected?.evidence?.reflection ?? "",
  );
  const [referenceUrl, setReferenceUrl] = useState(
    selected?.evidence?.reference_url ?? "",
  );
  const [uploadedPath, setUploadedPath] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(
    selected?.evidence?.file_name ?? null,
  );
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function selectMilestone(ms: WorkspaceMilestoneItem) {
    setSelectedId(ms.id);
    setSummary(ms.evidence?.summary ?? "");
    setReflection(ms.evidence?.reflection ?? "");
    setReferenceUrl(ms.evidence?.reference_url ?? "");
    setUploadedPath(null);
    setUploadedFileName(ms.evidence?.file_name ?? null);
    setError(null);
    setSuccess(null);
  }

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    setSuccess(null);

    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf",
    ];
    if (!allowed.includes(file.type)) {
      setError("Format berkas harus JPG, PNG, WebP, atau PDF.");
      return;
    }
    if (file.size > 10_000_000) {
      setError("Ukuran berkas bukti maksimal 10 MB.");
      return;
    }

    setUploading(true);
    try {
      const signRes = await fetch(
        `/api/v1/regeneration/applications/${applicationId}/evidence-upload-url`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename: file.name,
            content_type: file.type,
            size_bytes: file.size,
          }),
        },
      );
      const signBody = (await signRes.json()) as {
        success: boolean;
        data?: { storage_path: string; upload_url: string };
        error?: { message: string };
      };
      if (!signRes.ok || !signBody.success || !signBody.data) {
        throw new Error(
          signBody.error?.message ?? "Gagal menyiapkan tautan unggah privat.",
        );
      }
      const putRes = await fetch(signBody.data.upload_url, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error("Gagal mengunggah berkas bukti ke penyimpanan privat.");
      }
      setUploadedPath(signBody.data.storage_path);
      setUploadedFileName(file.name);
      setSuccess(
        `Berkas "${file.name}" siap dilampirkan pada bukti milestone.`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengunggah berkas bukti.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmitEvidence(event: React.FormEvent) {
    event.preventDefault();
    if (!selected || submitting) return;
    setError(null);
    setSuccess(null);

    if (summary.trim().length < 10 || reflection.trim().length < 20) {
      setError(
        "Isi ringkasan praktik minimal 10 karakter dan refleksi minimal 20 karakter.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        summary: summary.trim(),
        reflection: reflection.trim(),
      };
      if (referenceUrl.trim()) payload.reference_url = referenceUrl.trim();
      if (uploadedPath) {
        payload.storage_path = uploadedPath;
        if (uploadedFileName) payload.file_name = uploadedFileName;
      }

      const res = await fetch(
        `/api/v1/regeneration/applications/${applicationId}/milestones/${selected.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const body = (await res.json()) as {
        success: boolean;
        error?: { message: string };
      };
      if (!res.ok || !body.success) {
        throw new Error(
          body.error?.message ?? "Gagal menyimpan bukti praktik milestone.",
        );
      }
      setSuccess(
        "Bukti praktik berhasil dikirim dan kini menunggu tinjauan mentor.",
      );
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengirim bukti praktik.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-6">
      <header className="grid gap-4 rounded-2xl border border-border bg-surface-sage p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="grid gap-1">
            <p className="stitch-mono text-xs text-primary uppercase">
              Ruang Belajar Peserta · {mentorName}
            </p>
            <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
              {programTitle}
            </h1>
          </div>
          <Badge
            className={
              applicationStatus === "completed"
                ? "bg-primary text-primary-foreground"
                : isParticipantActive
                  ? "bg-secondary text-primary"
                  : ""
            }
          >
            {APPLICATION_STATUS_LABELS[applicationStatus]}
          </Badge>
        </div>

        {isParticipantActive ? (
          <div className="grid gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-primary">
              <span>
                {progress.approved_count} dari {progress.total_count} milestone
                disetujui mentor
              </span>
              <span>{progress.progress_percent}%</span>
            </div>
            <div
              role="progressbar"
              aria-label={`Progres milestone ${programTitle}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress.progress_percent}
              className="h-2.5 w-full overflow-hidden rounded-full bg-background"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${progress.progress_percent}%` }}
              />
            </div>
          </div>
        ) : (
          <Alert tone="info">
            <p className="font-bold">Akses milestone belum terbuka</p>
            <p>
              Status pendaftaranmu saat ini adalah{" "}
              <strong>{APPLICATION_STATUS_LABELS[applicationStatus]}</strong>.
              Materi dan pengumpulan bukti praktik akan terbuka otomatis setelah
              mentor menerima pendaftaranmu.
            </p>
          </Alert>
        )}

        <div>
          <Link
            href={`/regenerasi/${programSlug}`}
            className="ui-focus text-sm font-semibold text-primary underline underline-offset-4"
          >
            Lihat detail &amp; informasi program
          </Link>
        </div>
      </header>

      {applicationStatus === "completed" && (
        <Alert tone="success">
          <p className="flex items-center gap-2 font-bold">
            <Award size={18} aria-hidden="true" />
            Program Regenerasi Selesai!
          </p>
          <p className="mt-1">
            Seluruh milestone telah disetujui dan evaluasi akhir kompeten dari
            mentor telah tercatat. Hasil tervalidasi ini tersimpan untuk
            integrasi Portofolio Keterampilan pada Phase 7.10 (bukti privat
            tidak dipublikasikan otomatis tanpa persetujuanmu).
          </p>
        </Alert>
      )}

      {isParticipantActive && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <section
            aria-labelledby="daftar-milestone-heading"
            className="grid gap-3 content-start"
          >
            <h2
              id="daftar-milestone-heading"
              className="font-display text-lg font-bold text-primary"
            >
              Tahapan Milestone ({milestones.length})
            </h2>
            <ol className="grid gap-2">
              {milestones.map((ms) => {
                const isSelected = selected?.id === ms.id;
                return (
                  <li key={ms.id}>
                    <button
                      type="button"
                      onClick={() => selectMilestone(ms)}
                      aria-current={isSelected ? "step" : undefined}
                      className={cn(
                        "ui-focus grid w-full gap-1.5 rounded-xl border p-3.5 text-left",
                        isSelected
                          ? "border-primary bg-surface-sage"
                          : "border-border bg-background hover:bg-surface-sage/50",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="stitch-mono text-xs text-muted-foreground">
                          Tahap {ms.sort_order}
                          {ms.week_label ? ` · ${ms.week_label}` : ""}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                          {ms.access_state === "approved" && (
                            <CheckCircle2 size={14} aria-hidden="true" />
                          )}
                          {ms.access_state === "submitted" && (
                            <Clock size={14} aria-hidden="true" />
                          )}
                          {ms.access_state === "revision_required" && (
                            <XCircle size={14} aria-hidden="true" />
                          )}
                          {ms.access_state === "locked" && (
                            <Lock size={14} aria-hidden="true" />
                          )}
                          {ACCESS_LABELS[ms.access_state]}
                        </span>
                      </div>
                      <span className="font-display text-sm font-bold text-primary">
                        {ms.title}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>

          {selected && (
            <section
              aria-labelledby="detail-milestone-heading"
              className="grid gap-5 content-start"
            >
              <Card className="grid gap-4 bg-background p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="stitch-mono text-xs text-muted-foreground">
                    Tahap {selected.sort_order}
                    {selected.week_label ? ` · ${selected.week_label}` : ""}
                  </span>
                  <Badge
                    className={
                      selected.access_state === "approved"
                        ? "bg-primary text-primary-foreground"
                        : selected.access_state === "revision_required"
                          ? "bg-accent-container text-foreground"
                          : "bg-secondary text-primary"
                    }
                  >
                    {ACCESS_LABELS[selected.access_state]}
                  </Badge>
                </div>

                <h2
                  id="detail-milestone-heading"
                  className="font-display text-xl font-extrabold text-primary"
                >
                  {selected.title}
                </h2>

                <dl className="grid gap-3 rounded-xl border border-border bg-surface-sage p-4 text-sm">
                  {selected.objective && (
                    <div>
                      <dt className="font-bold text-primary">
                        Tujuan Pembelajaran
                      </dt>
                      <dd className="mt-0.5 text-foreground">
                        {selected.objective}
                      </dd>
                    </div>
                  )}
                  {selected.required_activity && (
                    <div>
                      <dt className="font-bold text-primary">
                        Aktivitas Wajib
                      </dt>
                      <dd className="mt-0.5 text-foreground">
                        {selected.required_activity}
                      </dd>
                    </div>
                  )}
                  {selected.expected_outcome && (
                    <div>
                      <dt className="font-bold text-primary">
                        Capaian yang Diharapkan
                      </dt>
                      <dd className="mt-0.5 text-foreground">
                        {selected.expected_outcome}
                      </dd>
                    </div>
                  )}
                  {selected.required_submission && (
                    <div>
                      <dt className="font-bold text-primary">
                        Bukti Praktik yang Diminta
                      </dt>
                      <dd className="mt-0.5 text-foreground">
                        {selected.required_submission}
                      </dd>
                    </div>
                  )}
                </dl>

                {selected.evidence?.mentor_feedback && (
                  <Alert
                    tone={
                      selected.access_state === "approved"
                        ? "success"
                        : "warning"
                    }
                  >
                    <p className="flex items-center gap-1.5 font-bold">
                      <MessageSquare size={15} aria-hidden="true" />
                      Umpan Balik Mentor
                      {selected.evidence.reviewed_by_name
                        ? ` (${selected.evidence.reviewed_by_name})`
                        : ""}
                    </p>
                    <p className="mt-1">{selected.evidence.mentor_feedback}</p>
                  </Alert>
                )}

                {selected.access_state === "locked" ? (
                  <Alert tone="info">
                    <p className="font-bold">Milestone masih terkunci</p>
                    <p>
                      Selesaikan tahap sebelumnya dan tunggu persetujuan mentor
                      sebelum mengirim bukti praktik untuk tahap ini.
                    </p>
                  </Alert>
                ) : selected.access_state === "approved" ? (
                  <div className="grid gap-3 rounded-xl border border-primary/25 bg-surface-sage/50 p-4 text-sm">
                    <p className="font-bold text-primary">
                      Bukti Praktik Tersimpan &amp; Disetujui
                    </p>
                    {selected.evidence && (
                      <>
                        <p>
                          <strong>Ringkasan:</strong>{" "}
                          {selected.evidence.summary}
                        </p>
                        <p>
                          <strong>Refleksi:</strong>{" "}
                          {selected.evidence.reflection}
                        </p>
                        {selected.evidence.reference_url && (
                          <p>
                            <a
                              href={selected.evidence.reference_url}
                              target="_blank"
                              rel="noreferrer"
                              className="ui-focus inline-flex items-center gap-1 font-semibold text-primary underline"
                            >
                              Buka tautan rujukan{" "}
                              <ExternalLink size={14} aria-hidden="true" />
                            </a>
                          </p>
                        )}
                        {selected.evidence.file_signed_url && (
                          <p>
                            <a
                              href={selected.evidence.file_signed_url}
                              target="_blank"
                              rel="noreferrer"
                              className="ui-focus inline-flex items-center gap-1 font-semibold text-primary underline"
                            >
                              Unduh berkas bukti privat (
                              {selected.evidence.file_name ?? "Lampiran"})
                              <ExternalLink size={14} aria-hidden="true" />
                            </a>
                          </p>
                        )}
                      </>
                    )}
                  </div>
                ) : (
                  <form
                    className="grid gap-4 border-t border-border pt-4"
                    onSubmit={(e) => void handleSubmitEvidence(e)}
                  >
                    <h3 className="font-display text-base font-bold text-primary">
                      {selected.access_state === "revision_required"
                        ? "Kirim Revisi Bukti Praktik"
                        : selected.access_state === "submitted"
                          ? "Perbarui Bukti Praktik (Menunggu Tinjauan)"
                          : "Kirim Bukti Praktik Milestone"}
                    </h3>

                    {error && (
                      <Alert tone="error">
                        <p className="font-bold">Gagal mengirim bukti</p>
                        <p>{error}</p>
                      </Alert>
                    )}
                    {success && (
                      <Alert tone="success">
                        <p className="font-bold">Bukti praktik tersimpan</p>
                        <p>{success}</p>
                      </Alert>
                    )}

                    <label className="grid gap-1.5 text-sm font-semibold text-primary">
                      <span>Ringkasan hasil praktik *</span>
                      <Input
                        required
                        minLength={10}
                        maxLength={500}
                        value={summary}
                        onChange={(e) => setSummary(e.target.value)}
                        placeholder="Contoh: Ringkasan latihan teknik dasar getar angklung selama 30 menit"
                      />
                    </label>

                    <label className="grid gap-1.5 text-sm font-semibold text-primary">
                      <span>Laporan &amp; refleksi pembelajaran *</span>
                      <textarea
                        required
                        minLength={20}
                        maxLength={3000}
                        rows={4}
                        value={reflection}
                        onChange={(e) => setReflection(e.target.value)}
                        placeholder="Jelaskan proses latihan, pemahaman konteks budaya, kendala yang dihadapi, serta bagian yang ingin mendapat masukan mentor..."
                        className="ui-focus w-full rounded-lg border border-border-strong bg-background px-3.5 py-2.5 text-sm font-normal text-foreground"
                      />
                    </label>

                    <label className="grid gap-1.5 text-sm font-semibold text-primary">
                      <span>Tautan dokumentasi eksternal HTTPS (opsional)</span>
                      <Input
                        type="url"
                        value={referenceUrl}
                        onChange={(e) => setReferenceUrl(e.target.value)}
                        placeholder="https://..."
                      />
                    </label>

                    <div className="grid gap-2 rounded-lg border border-dashed border-border-strong p-3.5">
                      <label className="flex cursor-pointer flex-wrap items-center gap-2 text-sm font-semibold text-primary">
                        <FileUp size={16} aria-hidden="true" />
                        <span>
                          Lampiran berkas bukti privat (JPG, PNG, WebP, PDF ·
                          maks. 10 MB, opsional)
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,application/pdf"
                          disabled={uploading}
                          onChange={(e) => void handleFileSelect(e)}
                          className="sr-only"
                        />
                      </label>
                      {uploadedFileName && (
                        <p className="text-xs text-muted-foreground">
                          Berkas terlampir: <strong>{uploadedFileName}</strong>{" "}
                          (tersimpan privat di bucket portfolio-media)
                        </p>
                      )}
                    </div>

                    <div>
                      <Button type="submit" pending={submitting || uploading}>
                        <Send size={15} aria-hidden="true" />
                        {selected.access_state === "revision_required"
                          ? "Kirim Revisi ke Mentor"
                          : "Kirim Bukti Praktik"}
                      </Button>
                    </div>
                  </form>
                )}
              </Card>
            </section>
          )}
        </div>
      )}

      {evaluations.length > 0 && (
        <section
          aria-labelledby="evaluasi-akhir-heading"
          className="grid gap-3"
        >
          <h2
            id="evaluasi-akhir-heading"
            className="flex items-center gap-2 font-display text-xl font-bold text-primary"
          >
            <ShieldCheck size={20} aria-hidden="true" />
            Evaluasi Kompetensi &amp; Validasi Mentor
          </h2>
          <div className="grid gap-3">
            {evaluations.map((ev) => (
              <Card key={ev.id} className="grid gap-3 bg-surface-sage p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-display text-lg font-extrabold text-primary">
                    Skor Evaluasi: {ev.score} / 100
                  </p>
                  <Badge
                    className={
                      ev.result === "competent"
                        ? "bg-primary text-primary-foreground"
                        : "bg-accent-container text-foreground"
                    }
                  >
                    {ev.result === "competent"
                      ? "Kompeten"
                      : "Belum Kompeten — Perlu Pendalaman"}
                  </Badge>
                </div>
                {ev.feedback && (
                  <p className="text-sm leading-6 text-foreground">
                    {ev.feedback}
                  </p>
                )}
                {ev.validations.length > 0 && (
                  <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                    {ev.validations.map((val) => (
                      <Badge
                        key={val.id}
                        className="bg-background text-primary border border-primary/30"
                      >
                        Keterampilan Tervalidasi: {val.skill_name} ({val.level})
                      </Badge>
                    ))}
                  </div>
                )}
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
