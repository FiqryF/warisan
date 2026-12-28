"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  ChevronDown,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Search,
  Users,
  XCircle,
} from "lucide-react";
import { APPLICATION_STATUS_LABELS } from "../engine";
import type { ApplicationStatus, MilestoneStatus } from "../schemas";
import {
  PartnerConfirmDialog,
  PartnerEmptyPanel,
  PartnerFeedbackBanner,
  PartnerStatusBadge,
} from "@/features/partner-dashboard/components/partner-ui";

export type PartnerProgramRow = {
  id: string;
  slug: string;
  title: string;
  region: string;
  capacity: number | null;
  occupied_seats: number;
  remaining_seats: number | null;
  status: string;
  milestone_count: number;
  is_assigned_mentor: boolean;
  skills: Array<{ id: string; name: string }>;
};

export type PartnerApplicationRow = {
  id: string;
  program_id: string;
  program_title: string;
  program_slug: string;
  user_id: string;
  applicant_name: string;
  motivation: string | null;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
  approved_milestones: number;
  total_milestones: number;
  all_milestones_approved: boolean;
  milestone_submissions: Array<{
    id: string;
    milestone_id: string;
    milestone_title: string;
    sort_order: number;
    status: MilestoneStatus;
    reviewed_at: string | null;
    evidence: {
      summary: string;
      reflection: string;
      reference_url: string | null;
      file_name: string | null;
      file_signed_url: string | null;
      mentor_feedback: string | null;
    } | null;
  }>;
  evaluations: Array<{
    id: string;
    score: number;
    feedback: string | null;
    result: string;
    created_at: string;
  }>;
  skills: Array<{ id: string; name: string }>;
};

export function PartnerReviewBoard({
  programs,
  applications,
}: Readonly<{
  programs: PartnerProgramRow[];
  applications: PartnerApplicationRow[];
}>) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [programFilter, setProgramFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmReject, setConfirmReject] = useState<
    PartnerApplicationRow[] | null
  >(null);
  const [feedbackByProgress, setFeedbackByProgress] = useState<
    Record<string, string>
  >({});
  const [evalDrafts, setEvalDrafts] = useState<
    Record<
      string,
      {
        score: string;
        feedback: string;
        result: "competent" | "not_yet_competent";
        skill_id: string;
        skill_level: "dasar" | "menengah" | "mahir";
        mark_completed: boolean;
      }
    >
  >({});
  const [banner, setBanner] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);

  const filteredApps = applications.filter((app) => {
    if (programFilter !== "all" && app.program_id !== programFilter) {
      return false;
    }
    if (statusFilter === "pending") {
      if (!["submitted", "under_review"].includes(app.status)) return false;
    } else if (statusFilter === "active") {
      if (!["accepted", "in_progress"].includes(app.status)) return false;
    } else if (statusFilter === "completed") {
      if (app.status !== "completed") return false;
    }
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      app.applicant_name.toLowerCase().includes(q) ||
      app.program_title.toLowerCase().includes(q)
    );
  });

  const eligibleApps = filteredApps.filter(
    (app) => app.status === "submitted" || app.status === "under_review",
  );
  const selectedApps = eligibleApps.filter((app) =>
    selectedIds.includes(app.id),
  );
  const allSelected =
    eligibleApps.length > 0 && selectedApps.length === eligibleApps.length;
  const selectionBusy = busyKey !== null || refreshing;

  async function decideApplication(
    apps: PartnerApplicationRow[],
    decision: "accepted" | "rejected",
  ) {
    if (selectionBusy || apps.length === 0) return;
    setBusyKey(`decide:${decision}`);
    setBanner(null);
    const successful: string[] = [];
    const failures: Array<{ name: string; reason: string }> = [];
    for (const app of apps) {
      try {
        const res = await fetch(
          `/api/v1/partner/applications/${app.id}/decision`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ decision }),
          },
        );
        const body = await res.json();
        if (!res.ok || !body.success)
          throw new Error(
            body.error?.message ?? "Keputusan seleksi belum tersimpan.",
          );
        successful.push(app.id);
      } catch (error) {
        failures.push({
          name: app.applicant_name,
          reason: error instanceof Error ? error.message : "Coba lagi.",
        });
      }
    }
    setSelectedIds((ids) => ids.filter((id) => !successful.includes(id)));
    const outcome =
      decision === "accepted"
        ? `${successful.length} peserta diterima dan kuota program diperbarui.`
        : `${successful.length} pendaftaran ditolak.`;
    const firstFailure = failures[0];
    setBanner({
      tone: firstFailure ? "error" : "success",
      message: firstFailure
        ? `${successful.length} berhasil, ${failures.length} belum diproses. ${firstFailure.name}: ${firstFailure.reason}`
        : outcome,
    });
    setConfirmReject(null);
    setBusyKey(null);
    startRefresh(() => router.refresh());
  }

  async function reviewMilestone(
    progressId: string,
    decision: "approved" | "rejected",
  ) {
    const note = (feedbackByProgress[progressId] ?? "").trim();
    if (note.length < 5) {
      setBanner({
        tone: "error",
        message:
          "Tuliskan umpan balik minimal 5 karakter sebelum menyetujui atau meminta revisi milestone.",
      });
      return;
    }
    setBusyKey(`review:${progressId}:${decision}`);
    setBanner(null);
    try {
      const res = await fetch(
        `/api/v1/partner/milestone-progress/${progressId}/review`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision, feedback: note }),
        },
      );
      const body = (await res.json()) as {
        success: boolean;
        error?: { message: string };
      };
      if (!res.ok || !body.success) {
        throw new Error(
          body.error?.message ?? "Gagal menyimpan tinjauan milestone.",
        );
      }
      setBanner({
        tone: "success",
        message:
          decision === "approved"
            ? "Milestone disetujui dan umpan balik mentor tersimpan."
            : "Permintaan revisi dikirim kepada peserta.",
      });
      router.refresh();
    } catch (err) {
      setBanner({
        tone: "error",
        message:
          err instanceof Error ? err.message : "Gagal memproses tinjauan.",
      });
    } finally {
      setBusyKey(null);
    }
  }

  function getEvalDraft(app: PartnerApplicationRow) {
    return (
      evalDrafts[app.id] ?? {
        score: "85",
        feedback: "",
        result: "competent" as const,
        skill_id: app.skills[0]?.id ?? "",
        skill_level: "dasar" as const,
        mark_completed: app.all_milestones_approved,
      }
    );
  }

  function updateEvalDraft(
    app: PartnerApplicationRow,
    patch: Partial<ReturnType<typeof getEvalDraft>>,
  ) {
    const current = getEvalDraft(app);
    setEvalDrafts((prev) => ({
      ...prev,
      [app.id]: { ...current, ...patch },
    }));
  }

  async function submitEvaluation(
    event: React.SyntheticEvent<HTMLFormElement>,
    app: PartnerApplicationRow,
  ) {
    event.preventDefault();
    const draft = getEvalDraft(app);
    const numericScore = Number(draft.score);
    if (
      !Number.isFinite(numericScore) ||
      numericScore < 0 ||
      numericScore > 100
    ) {
      setBanner({
        tone: "error",
        message: "Skor evaluasi harus berada di antara 0 dan 100.",
      });
      return;
    }
    if (draft.feedback.trim().length < 10) {
      setBanner({
        tone: "error",
        message: "Tuliskan umpan balik evaluasi minimal 10 karakter.",
      });
      return;
    }

    setBusyKey(`eval:${app.id}`);
    setBanner(null);
    try {
      const payload: Record<string, unknown> = {
        score: numericScore,
        feedback: draft.feedback.trim(),
        result: draft.result,
        mark_completed: draft.mark_completed,
      };
      if (draft.result === "competent" && draft.skill_id) {
        payload.skill_id = draft.skill_id;
        payload.skill_level = draft.skill_level;
      }

      const res = await fetch(
        `/api/v1/partner/applications/${app.id}/evaluations`,
        {
          method: "POST",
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
          body.error?.message ?? "Gagal menyimpan evaluasi akhir.",
        );
      }
      setBanner({
        tone: "success",
        message: draft.mark_completed
          ? "Evaluasi kompetensi tersimpan dan program ditandai selesai."
          : "Evaluasi kompetensi berhasil disimpan.",
      });
      router.refresh();
    } catch (err) {
      setBanner({
        tone: "error",
        message:
          err instanceof Error ? err.message : "Gagal menyimpan evaluasi.",
      });
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="grid gap-6">
      {banner && (
        <PartnerFeedbackBanner
          tone={banner.tone}
          message={banner.message}
          onDismiss={() => setBanner(null)}
        />
      )}

      {programs.length > 0 && (
        <section aria-labelledby="program-mitra-heading" className="grid gap-3">
          <h2 id="program-mitra-heading">
            Ringkasan Program Aktif ({programs.length})
          </h2>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {programs.map((program) => {
              const fillPct =
                program.capacity && program.capacity > 0
                  ? Math.min(
                      100,
                      Math.round(
                        (program.occupied_seats / program.capacity) * 100,
                      ),
                    )
                  : 0;
              return (
                <div
                  key={program.id}
                  className="partner-panel partner-panel-body gap-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="partner-mono text-[11px] text-muted-foreground">
                      {program.region}
                    </span>
                    <PartnerStatusBadge status={program.status} />
                  </div>
                  <h3 className="font-display text-base font-semibold text-foreground">
                    {program.title}
                  </h3>
                  <div className="grid gap-1.5 pt-1 text-xs text-muted-foreground">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1">
                        <Users size={13} aria-hidden="true" />
                        {program.capacity !== null
                          ? `${program.occupied_seats}/${program.capacity} peserta`
                          : `${program.occupied_seats} peserta`}
                      </span>
                      <span className="partner-mono">
                        {program.milestone_count} milestone
                      </span>
                    </div>
                    {program.capacity !== null && (
                      <div className="partner-progress-track">
                        <span
                          className="partner-progress-fill"
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section
        aria-labelledby="tinjauan-peserta-heading"
        className="grid gap-3.5"
      >
        <div className="partner-section-header">
          <h2 id="tinjauan-peserta-heading">
            Seleksi, Milestone &amp; Evaluasi ({applications.length})
          </h2>
        </div>

        {applications.length > 0 && (
          <div className="partner-toolbar">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              <div className="relative min-w-0 flex-1 sm:max-w-xs">
                <Search
                  size={14}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Cari peserta atau program"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setSelectedIds([]);
                  }}
                  placeholder="Cari nama peserta..."
                  className="partner-input pl-9"
                />
              </div>
              {programs.length > 1 && (
                <select
                  aria-label="Filter program"
                  value={programFilter}
                  onChange={(e) => {
                    setProgramFilter(e.target.value);
                    setSelectedIds([]);
                  }}
                  className="partner-select w-auto min-w-[160px]"
                >
                  <option value="all">Semua Program</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div
              className="partner-filter-pills"
              role="group"
              aria-label="Filter status pendaftar"
            >
              {[
                ["all", "Semua"],
                ["pending", "Menunggu Seleksi"],
                ["active", "Aktif"],
                ["completed", "Selesai"],
              ].map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  aria-pressed={statusFilter === val}
                  onClick={() => {
                    setStatusFilter(val);
                    setSelectedIds([]);
                  }}
                  className="ui-focus partner-pill-tab"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {applications.length === 0 ? (
          <PartnerEmptyPanel
            icon={<Users size={20} />}
            title="Belum ada pendaftaran peserta"
            description="Pendaftaran yang diajukan pengguna pada program regenerasi Anda akan muncul di sini untuk diseleksi dan dievaluasi."
          />
        ) : filteredApps.length === 0 ? (
          <PartnerEmptyPanel
            icon={<Search size={20} />}
            title="Tidak ada pendaftar sesuai filter"
            description="Coba ganti status atau kata kunci pencarian untuk melihat peserta lain."
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-background">
            {eligibleApps.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/60 px-4 py-3">
                <label className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    disabled={selectionBusy}
                    ref={(input) => {
                      if (input)
                        input.indeterminate =
                          !allSelected && selectedApps.length > 0;
                    }}
                    onChange={() =>
                      setSelectedIds(
                        allSelected ? [] : eligibleApps.map((app) => app.id),
                      )
                    }
                    className="ui-focus size-4 accent-primary"
                  />
                  Pilih semua pendaftar ({eligibleApps.length})
                </label>
                {selectedApps.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-xs text-muted-foreground"
                      role="status"
                    >
                      {selectedApps.length} dipilih
                    </span>
                    <button
                      type="button"
                      disabled={selectionBusy}
                      onClick={() => setSelectedIds([])}
                      className="ui-focus partner-btn-secondary partner-btn-sm"
                    >
                      Batal pilih
                    </button>
                    <button
                      type="button"
                      disabled={selectionBusy}
                      onClick={() => setConfirmReject(selectedApps)}
                      className="ui-focus partner-btn-secondary partner-btn-sm"
                    >
                      Tolak pilihan
                    </button>
                    <button
                      type="button"
                      disabled={selectionBusy}
                      onClick={() =>
                        void decideApplication(selectedApps, "accepted")
                      }
                      className="ui-focus partner-btn-primary partner-btn-sm"
                    >
                      {busyKey === "decide:accepted"
                        ? "Memproses…"
                        : "Terima pilihan"}
                    </button>
                  </div>
                )}
              </div>
            )}
            {filteredApps.map((app) => {
              const canDecide = ["submitted", "under_review"].includes(
                app.status,
              );
              const isParticipant = [
                "accepted",
                "in_progress",
                "completed",
              ].includes(app.status);
              const draft = getEvalDraft(app);
              const progressPct =
                app.total_milestones > 0
                  ? Math.round(
                      (app.approved_milestones / app.total_milestones) * 100,
                    )
                  : 0;

              return (
                <article
                  key={app.id}
                  className="grid gap-3 border-b border-border px-4 py-4 last:border-b-0 sm:px-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {canDecide && (
                        <input
                          type="checkbox"
                          aria-label={`Pilih ${app.applicant_name} untuk ${app.program_title}`}
                          disabled={selectionBusy}
                          checked={selectedIds.includes(app.id)}
                          onChange={() =>
                            setSelectedIds((ids) =>
                              ids.includes(app.id)
                                ? ids.filter((id) => id !== app.id)
                                : [...ids, app.id],
                            )
                          }
                          className="ui-focus size-4 shrink-0 accent-primary"
                        />
                      )}
                      <div className="grid min-w-0 gap-0.5">
                        <h3 className="text-base font-semibold break-words text-foreground">
                          {app.applicant_name}
                        </h3>
                        <span className="text-xs break-words text-muted-foreground">
                          {app.program_title}
                        </span>
                      </div>
                    </div>
                    <PartnerStatusBadge
                      status={app.status}
                      labelOverride={APPLICATION_STATUS_LABELS[app.status]}
                    />
                  </div>

                  {app.motivation && (
                    <details className="group text-sm sm:ml-7">
                      <summary className="ui-focus inline-flex min-h-8 cursor-pointer list-none items-center gap-1.5 rounded-sm font-medium text-primary [&::-webkit-details-marker]:hidden">
                        <ChevronDown
                          size={15}
                          className="group-open:rotate-180"
                          aria-hidden="true"
                        />
                        Lihat motivasi pendaftar
                      </summary>
                      <p className="mt-1 border-l border-border pl-3 leading-relaxed wrap-anywhere whitespace-pre-line">
                        {app.motivation}
                      </p>
                    </details>
                  )}

                  {canDecide && (
                    <div className="flex flex-wrap gap-2 sm:ml-7">
                      <button
                        type="button"
                        disabled={selectionBusy}
                        onClick={() =>
                          void decideApplication([app], "accepted")
                        }
                        className="ui-focus partner-btn-primary partner-btn-sm"
                      >
                        <CheckCircle2 size={14} aria-hidden="true" />
                        Terima Peserta
                      </button>
                      <button
                        type="button"
                        disabled={selectionBusy}
                        onClick={() => setConfirmReject([app])}
                        className="ui-focus partner-btn-secondary partner-btn-sm"
                      >
                        <XCircle size={14} aria-hidden="true" />
                        Tolak Pendaftaran
                      </button>
                    </div>
                  )}

                  {isParticipant && (
                    <div className="grid gap-4 border-t border-border pt-4">
                      <div className="grid gap-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-foreground">
                            Progres Milestone Peserta
                          </span>
                          <span className="partner-mono font-semibold text-primary">
                            {app.approved_milestones} / {app.total_milestones}{" "}
                            disetujui ({progressPct}%)
                          </span>
                        </div>
                        <div className="partner-progress-track">
                          <span
                            className="partner-progress-fill"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>

                      {app.milestone_submissions.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          Peserta belum mengirim bukti praktik milestone.
                        </p>
                      ) : (
                        <div className="grid gap-3">
                          {app.milestone_submissions.map((sub) => (
                            <div
                              key={sub.id}
                              className="grid gap-3 rounded-lg border border-border bg-surface-warm/50 p-4"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-sm font-bold text-foreground">
                                  Tahap {sub.sort_order}: {sub.milestone_title}
                                </p>
                                <PartnerStatusBadge status={sub.status} />
                              </div>
                              {sub.evidence && (
                                <div className="grid gap-1.5 text-sm text-foreground">
                                  <p>
                                    <strong>Ringkasan:</strong>{" "}
                                    {sub.evidence.summary}
                                  </p>
                                  <p>
                                    <strong>Refleksi:</strong>{" "}
                                    {sub.evidence.reflection}
                                  </p>
                                  {sub.evidence.file_signed_url && (
                                    <p>
                                      <a
                                        href={sub.evidence.file_signed_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="ui-focus partner-inline-link"
                                      >
                                        Buka lampiran bukti (
                                        {sub.evidence.file_name ?? "Berkas"})
                                        <ExternalLink
                                          size={13}
                                          aria-hidden="true"
                                        />
                                      </a>
                                    </p>
                                  )}
                                  {sub.evidence.mentor_feedback && (
                                    <p className="text-xs text-muted-foreground">
                                      <strong>Catatan terakhir:</strong>{" "}
                                      {sub.evidence.mentor_feedback}
                                    </p>
                                  )}
                                </div>
                              )}
                              {sub.status !== "approved" && (
                                <div className="grid gap-2.5 border-t border-border pt-3">
                                  <label className="partner-field text-xs">
                                    <span className="partner-field-label">
                                      Umpan balik mentor untuk tahap ini
                                    </span>
                                    <input
                                      value={feedbackByProgress[sub.id] ?? ""}
                                      onChange={(e) =>
                                        setFeedbackByProgress((prev) => ({
                                          ...prev,
                                          [sub.id]: e.target.value,
                                        }))
                                      }
                                      placeholder="Berikan catatan penguatan atau hal yang perlu diperbaiki..."
                                      className="partner-input"
                                    />
                                  </label>
                                  <div className="flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      disabled={
                                        busyKey === `review:${sub.id}:approved`
                                      }
                                      onClick={() =>
                                        void reviewMilestone(sub.id, "approved")
                                      }
                                      className="ui-focus partner-btn-primary partner-btn-sm"
                                    >
                                      <CheckCircle2
                                        size={14}
                                        aria-hidden="true"
                                      />
                                      Setujui Milestone
                                    </button>
                                    <button
                                      type="button"
                                      disabled={
                                        busyKey === `review:${sub.id}:rejected`
                                      }
                                      onClick={() =>
                                        void reviewMilestone(sub.id, "rejected")
                                      }
                                      className="ui-focus partner-btn-secondary partner-btn-sm"
                                    >
                                      <RotateCcw size={14} aria-hidden="true" />
                                      Minta Revisi
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {app.status !== "completed" && (
                        <form
                          className="grid gap-3 rounded-lg border border-border bg-surface-sage/40 p-4"
                          onSubmit={(e) => void submitEvaluation(e, app)}
                        >
                          <h4 className="flex items-center gap-2 text-sm font-bold text-primary">
                            <Award size={16} aria-hidden="true" />
                            Evaluasi Kompetensi Akhir &amp; Penuntasan Program
                          </h4>
                          <div className="grid gap-3 sm:grid-cols-3">
                            <label className="partner-field">
                              <span className="partner-field-label">
                                Skor (0–100)
                              </span>
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={draft.score}
                                onChange={(e) =>
                                  updateEvalDraft(app, {
                                    score: e.target.value,
                                  })
                                }
                                className="partner-input partner-mono"
                              />
                            </label>
                            <label className="partner-field">
                              <span className="partner-field-label">
                                Hasil Kompetensi
                              </span>
                              <select
                                value={draft.result}
                                onChange={(e) =>
                                  updateEvalDraft(app, {
                                    result: e.target.value as
                                      "competent" | "not_yet_competent",
                                  })
                                }
                                className="partner-select"
                              >
                                <option value="competent">Kompeten</option>
                                <option value="not_yet_competent">
                                  Belum Kompeten
                                </option>
                              </select>
                            </label>
                            {app.skills.length > 0 && (
                              <label className="partner-field">
                                <span className="partner-field-label">
                                  Validasi Keterampilan
                                </span>
                                <select
                                  value={draft.skill_id}
                                  onChange={(e) =>
                                    updateEvalDraft(app, {
                                      skill_id: e.target.value,
                                    })
                                  }
                                  className="partner-select"
                                >
                                  <option value="">Tanpa validasi skill</option>
                                  {app.skills.map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.name}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            )}
                          </div>
                          <label className="partner-field">
                            <span className="partner-field-label">
                              Umpan balik evaluasi akhir *
                            </span>
                            <textarea
                              rows={2}
                              minLength={10}
                              value={draft.feedback}
                              onChange={(e) =>
                                updateEvalDraft(app, {
                                  feedback: e.target.value,
                                })
                              }
                              placeholder="Ringkasan capaian kompetensi peserta selama pendampingan..."
                              className="partner-textarea"
                            />
                          </label>
                          <label className="flex items-center gap-2 text-xs text-foreground">
                            <input
                              type="checkbox"
                              checked={draft.mark_completed}
                              disabled={!app.all_milestones_approved}
                              onChange={(e) =>
                                updateEvalDraft(app, {
                                  mark_completed: e.target.checked,
                                })
                              }
                              className="ui-focus size-4 accent-primary"
                            />
                            <span>
                              Tandai program selesai (mensyaratkan seluruh{" "}
                              {app.total_milestones} milestone disetujui &amp;
                              hasil Kompeten)
                            </span>
                          </label>
                          <div>
                            <button
                              type="submit"
                              disabled={busyKey === `eval:${app.id}`}
                              className="ui-focus partner-btn-primary partner-btn-sm"
                            >
                              {busyKey === `eval:${app.id}`
                                ? "Menyimpan..."
                                : "Simpan Evaluasi Mentor"}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <PartnerConfirmDialog
        open={Boolean(confirmReject)}
        title="Tolak pendaftaran peserta?"
        description={
          confirmReject?.length === 1
            ? `Pendaftaran ${confirmReject[0].applicant_name} akan ditolak.`
            : `${confirmReject?.length ?? 0} pendaftaran terpilih akan ditolak.`
        }
        confirmLabel="Ya, Tolak Pendaftaran"
        tone="danger"
        busy={busyKey === "decide:rejected"}
        onCancel={() => setConfirmReject(null)}
        onConfirm={() => {
          if (confirmReject) {
            void decideApplication(confirmReject, "rejected");
          }
        }}
      />
    </div>
  );
}
