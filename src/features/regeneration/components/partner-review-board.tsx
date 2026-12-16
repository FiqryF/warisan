"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Users,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, EmptyState } from "@/components/ui/feedback";
import { Input } from "@/components/ui/form-controls";
import { Badge, Card } from "@/components/ui/surfaces";
import { APPLICATION_STATUS_LABELS } from "../engine";
import type { ApplicationStatus, MilestoneStatus } from "../schemas";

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
  const [busyKey, setBusyKey] = useState<string | null>(null);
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
    title: string;
    message: string;
  } | null>(null);

  async function decideApplication(
    appId: string,
    decision: "under_review" | "accepted" | "rejected",
  ) {
    setBusyKey(`decide:${appId}:${decision}`);
    setBanner(null);
    try {
      const res = await fetch(
        `/api/v1/partner/applications/${appId}/decision`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision }),
        },
      );
      const body = (await res.json()) as {
        success: boolean;
        error?: { message: string };
      };
      if (!res.ok || !body.success) {
        throw new Error(
          body.error?.message ?? "Gagal menyimpan keputusan seleksi.",
        );
      }
      const decisionMessages: Record<
        "under_review" | "accepted" | "rejected",
        string
      > = {
        accepted: "Peserta diterima dan kuota program diperbarui.",
        rejected: "Pendaftaran ditandai belum diterima.",
        under_review: "Pendaftaran ditandai sedang ditinjau.",
      };
      setBanner({
        tone: "success",
        title: "Keputusan seleksi tersimpan",
        message: decisionMessages[decision],
      });
      router.refresh();
    } catch (err) {
      setBanner({
        tone: "error",
        title: "Keputusan seleksi gagal",
        message:
          err instanceof Error ? err.message : "Gagal memproses seleksi.",
      });
    } finally {
      setBusyKey(null);
    }
  }

  async function reviewMilestone(
    progressId: string,
    decision: "approved" | "rejected",
  ) {
    const note = (feedbackByProgress[progressId] ?? "").trim();
    if (note.length < 5) {
      setBanner({
        tone: "error",
        title: "Catatan mentor diperlukan",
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
        title:
          decision === "approved"
            ? "Milestone disetujui"
            : "Permintaan revisi dikirim",
        message: "Umpan balik mentor telah tersimpan pada progres peserta.",
      });
      router.refresh();
    } catch (err) {
      setBanner({
        tone: "error",
        title: "Tinjauan milestone gagal",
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
        title: "Skor tidak valid",
        message: "Skor evaluasi harus berada di antara 0 dan 100.",
      });
      return;
    }
    if (draft.feedback.trim().length < 10) {
      setBanner({
        tone: "error",
        title: "Umpan balik akhir terlalu singkat",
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
        title: "Evaluasi kompetensi tercatat",
        message: draft.mark_completed
          ? "Evaluasi kompetensi tersimpan dan program ditandai selesai."
          : "Evaluasi kompetensi berhasil disimpan.",
      });
      router.refresh();
    } catch (err) {
      setBanner({
        tone: "error",
        title: "Evaluasi gagal disimpan",
        message:
          err instanceof Error ? err.message : "Gagal menyimpan evaluasi.",
      });
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="grid gap-8">
      {banner && (
        <Alert tone={banner.tone}>
          <p className="font-bold">{banner.title}</p>
          <p>{banner.message}</p>
        </Alert>
      )}

      <section aria-labelledby="program-mitra-heading" className="grid gap-4">
        <h2
          id="program-mitra-heading"
          className="font-display text-xl font-bold text-primary"
        >
          Program Regenerasi Anda ({programs.length})
        </h2>
        {programs.length === 0 ? (
          <EmptyState title="Belum ada program regenerasi yang terhubung ke akun Mitra ini">
            <p>
              Hanya program yang dimiliki atau ditugaskan kepada akun Mitra
              terverifikasi yang ditampilkan di sini.
            </p>
          </EmptyState>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {programs.map((program) => (
              <Card key={program.id} className="grid gap-2 bg-surface-sage p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="stitch-mono text-xs text-muted-foreground">
                    {program.region}
                  </span>
                  <Badge className="bg-primary text-primary-foreground">
                    <Users size={13} aria-hidden="true" className="mr-1" />
                    {program.capacity !== null
                      ? `${program.occupied_seats}/${program.capacity} terisi`
                      : `${program.occupied_seats} peserta`}
                  </Badge>
                </div>
                <h3 className="font-display text-lg font-extrabold text-primary">
                  {program.title}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {program.milestone_count} milestone · Status: {program.status}
                </p>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section
        aria-labelledby="tinjauan-peserta-heading"
        className="grid gap-4"
      >
        <h2
          id="tinjauan-peserta-heading"
          className="font-display text-xl font-bold text-primary"
        >
          Pendaftaran, Milestone, &amp; Evaluasi Peserta ({applications.length})
        </h2>
        {applications.length === 0 ? (
          <EmptyState title="Belum ada pendaftaran peserta">
            <p>
              Pendaftaran yang diajukan pengguna pada program Anda akan muncul
              di sini untuk diseleksi dan didampingi.
            </p>
          </EmptyState>
        ) : (
          <div className="grid gap-5">
            {applications.map((app) => {
              const canDecide = ["submitted", "under_review"].includes(
                app.status,
              );
              const isParticipant = [
                "accepted",
                "in_progress",
                "completed",
              ].includes(app.status);
              const draft = getEvalDraft(app);

              return (
                <Card
                  key={app.id}
                  className="grid gap-4 border-primary/20 bg-background p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="grid gap-0.5">
                      <span className="stitch-mono text-xs text-muted-foreground">
                        {app.program_title}
                      </span>
                      <h3 className="font-display text-lg font-extrabold text-primary">
                        {app.applicant_name}
                      </h3>
                    </div>
                    <Badge
                      className={
                        isParticipant
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-primary"
                      }
                    >
                      {APPLICATION_STATUS_LABELS[app.status]}
                    </Badge>
                  </div>

                  {app.motivation && (
                    <div className="rounded-lg border border-border bg-surface-sage p-3.5 text-sm whitespace-pre-line text-foreground">
                      {app.motivation}
                    </div>
                  )}

                  {canDecide && (
                    <div className="flex flex-wrap gap-2.5 border-t border-border pt-3">
                      <Button
                        type="button"
                        pending={busyKey === `decide:${app.id}:accepted`}
                        onClick={() =>
                          void decideApplication(app.id, "accepted")
                        }
                      >
                        <CheckCircle2 size={15} aria-hidden="true" />
                        Terima Peserta
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        pending={busyKey === `decide:${app.id}:rejected`}
                        onClick={() =>
                          void decideApplication(app.id, "rejected")
                        }
                      >
                        <XCircle size={15} aria-hidden="true" />
                        Tolak Pendaftaran
                      </Button>
                    </div>
                  )}

                  {isParticipant && (
                    <div className="grid gap-4 border-t border-border pt-4">
                      <p className="text-sm font-bold text-primary">
                        Progres Milestone: {app.approved_milestones} /{" "}
                        {app.total_milestones} disetujui
                      </p>

                      {app.milestone_submissions.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          Peserta belum mengirim bukti praktik milestone.
                        </p>
                      ) : (
                        <div className="grid gap-3">
                          {app.milestone_submissions.map((sub) => (
                            <div
                              key={sub.id}
                              className="grid gap-3 rounded-xl border border-border bg-surface-sage/50 p-4"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="font-display text-sm font-bold text-primary">
                                  Tahap {sub.sort_order}: {sub.milestone_title}
                                </p>
                                <Badge>{sub.status}</Badge>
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
                                        className="ui-focus inline-flex items-center gap-1 font-semibold text-primary underline"
                                      >
                                        Buka lampiran bukti (
                                        {sub.evidence.file_name ?? "Berkas"})
                                        <ExternalLink
                                          size={14}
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
                                  <label className="grid gap-1 text-xs font-bold text-primary">
                                    <span>
                                      Umpan balik mentor untuk tahap ini
                                    </span>
                                    <Input
                                      value={feedbackByProgress[sub.id] ?? ""}
                                      onChange={(e) =>
                                        setFeedbackByProgress((prev) => ({
                                          ...prev,
                                          [sub.id]: e.target.value,
                                        }))
                                      }
                                      placeholder="Berikan catatan penguatan atau hal yang perlu diperbaiki..."
                                    />
                                  </label>
                                  <div className="flex flex-wrap gap-2">
                                    <Button
                                      type="button"
                                      pending={
                                        busyKey === `review:${sub.id}:approved`
                                      }
                                      onClick={() =>
                                        void reviewMilestone(sub.id, "approved")
                                      }
                                    >
                                      <CheckCircle2
                                        size={15}
                                        aria-hidden="true"
                                      />
                                      Setujui Milestone
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      pending={
                                        busyKey === `review:${sub.id}:rejected`
                                      }
                                      onClick={() =>
                                        void reviewMilestone(sub.id, "rejected")
                                      }
                                    >
                                      <RotateCcw size={15} aria-hidden="true" />
                                      Minta Revisi
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {app.status !== "completed" && (
                        <form
                          className="grid gap-3 rounded-xl border border-primary/25 bg-background p-4"
                          onSubmit={(e) => void submitEvaluation(e, app)}
                        >
                          <h4 className="flex items-center gap-1.5 font-display text-sm font-bold text-primary">
                            <Award size={16} aria-hidden="true" />
                            Evaluasi Kompetensi Akhir &amp; Penuntasan Program
                          </h4>
                          <div className="grid gap-3 sm:grid-cols-3">
                            <label className="grid gap-1 text-xs font-bold text-primary">
                              <span>Skor (0–100)</span>
                              <Input
                                type="number"
                                min={0}
                                max={100}
                                value={draft.score}
                                onChange={(e) =>
                                  updateEvalDraft(app, {
                                    score: e.target.value,
                                  })
                                }
                              />
                            </label>
                            <label className="grid gap-1 text-xs font-bold text-primary">
                              <span>Hasil Kompetensi</span>
                              <select
                                value={draft.result}
                                onChange={(e) =>
                                  updateEvalDraft(app, {
                                    result: e.target.value as
                                      "competent" | "not_yet_competent",
                                  })
                                }
                                className="ui-focus min-h-11 rounded-lg border border-border-strong bg-background px-3 text-sm font-normal text-foreground"
                              >
                                <option value="competent">Kompeten</option>
                                <option value="not_yet_competent">
                                  Belum Kompeten
                                </option>
                              </select>
                            </label>
                            {app.skills.length > 0 && (
                              <label className="grid gap-1 text-xs font-bold text-primary">
                                <span>Validasi Keterampilan</span>
                                <select
                                  value={draft.skill_id}
                                  onChange={(e) =>
                                    updateEvalDraft(app, {
                                      skill_id: e.target.value,
                                    })
                                  }
                                  className="ui-focus min-h-11 rounded-lg border border-border-strong bg-background px-3 text-sm font-normal text-foreground"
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
                          <label className="grid gap-1 text-xs font-bold text-primary">
                            <span>Umpan balik evaluasi akhir *</span>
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
                              className="ui-focus w-full rounded-lg border border-border-strong bg-background px-3 py-2 text-sm font-normal text-foreground"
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
                            <Button
                              type="submit"
                              pending={busyKey === `eval:${app.id}`}
                            >
                              Simpan Evaluasi Mentor
                            </Button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
