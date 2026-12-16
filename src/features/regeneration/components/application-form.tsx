"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Badge, Card } from "@/components/ui/surfaces";
import { APPLICATION_STATUS_LABELS, canTransitionApplication } from "../engine";
import type { ApplicationStatus } from "../schemas";

function getApplicationBadgeClass(
  status: ApplicationStatus,
  isActiveParticipant: boolean,
): string {
  if (isActiveParticipant) return "bg-primary text-primary-foreground";
  if (status === "rejected" || status === "withdrawn") {
    return "bg-muted text-foreground";
  }
  return "bg-secondary text-primary";
}

function ExistingApplicationSummary({
  app,
  isActiveParticipant,
  withdrawing,
  onWithdraw,
}: Readonly<{
  app: { id: string; status: ApplicationStatus; created_at: string };
  isActiveParticipant: boolean;
  withdrawing: boolean;
  onWithdraw: () => void;
}>) {
  return (
    <div className="grid gap-4">
      {isActiveParticipant ? (
        <Alert tone="success">
          <p className="flex items-center gap-1.5 font-bold">
            <CheckCircle2 size={16} aria-hidden="true" />
            {app.status === "completed"
              ? "Selamat! Kamu telah menuntaskan program ini."
              : "Kamu diterima sebagai peserta aktif program ini."}
          </p>
          <p className="mt-1">
            Buka Ruang Belajar Peserta untuk mengakses milestone, mengirim bukti
            praktik, dan membaca umpan balik mentor.
          </p>
        </Alert>
      ) : (
        <Alert tone="info">
          <p className="flex items-center gap-1.5 font-bold">
            <Clock size={16} aria-hidden="true" />
            Pendaftaran sedang dalam proses seleksi (
            {APPLICATION_STATUS_LABELS[app.status]})
          </p>
          <p className="mt-1">
            Mentor pemilik program akan meninjau motivasi dan ketersediaanmu
            sebelum membuka akses milestone peserta.
          </p>
        </Alert>
      )}

      <div className="flex flex-wrap gap-3">
        <Link
          href={`/regenerasi/aplikasi/${app.id}`}
          className="ui-focus inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          {isActiveParticipant
            ? "Buka Ruang Belajar Peserta"
            : "Lihat Status Pendaftaran"}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        {canTransitionApplication(app.status, "withdrawn") &&
          app.status !== "completed" && (
            <Button
              type="button"
              variant="outline"
              pending={withdrawing}
              onClick={onWithdraw}
            >
              Batalkan Pendaftaran
            </Button>
          )}
      </div>
    </div>
  );
}

function UnavailableEnrollmentAlert({
  enrollmentState,
  programTitle,
}: Readonly<{
  enrollmentState: "full" | "closed" | "upcoming";
  programTitle: string;
}>) {
  if (enrollmentState === "full") {
    return (
      <Alert tone="warning">
        <p className="font-bold">Kuota peserta sudah penuh</p>
        <p>
          Seluruh kursi peserta pada program {programTitle} telah terisi.
          Silakan jelajahi program regenerasi lainnya yang masih terbuka.
        </p>
      </Alert>
    );
  }
  return (
    <Alert tone="warning">
      <p className="font-bold">Pendaftaran sedang tidak dibuka</p>
      <p>
        {enrollmentState === "upcoming"
          ? "Periode pendaftaran program ini belum dimulai."
          : "Periode pendaftaran program ini telah ditutup."}
      </p>
    </Alert>
  );
}

export function ApplicationForm({
  programId,
  programTitle,
  enrollmentState,
  remainingSeats,
  existingApplication,
}: Readonly<{
  programId: string;
  programTitle: string;
  enrollmentState: "open" | "full" | "closed" | "upcoming";
  remainingSeats: number | null;
  existingApplication: {
    id: string;
    status: ApplicationStatus;
    created_at: string;
  } | null;
}>) {
  const router = useRouter();
  const [app, setApp] = useState(existingApplication);
  const [motivation, setMotivation] = useState("");
  const [experience, setExperience] = useState("");
  const [learningGoal, setLearningGoal] = useState("");
  const [availabilityConfirmed, setAvailabilityConfirmed] = useState(false);
  const [demoAcknowledged, setDemoAcknowledged] = useState(false);
  const [pending, setPending] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    setSuccess(null);

    if (motivation.trim().length < 20) {
      setError(
        "Tuliskan motivasi minimal 20 karakter agar mentor dapat meninjau lamaranmu.",
      );
      return;
    }
    if (!availabilityConfirmed || !demoAcknowledged) {
      setError(
        "Konfirmasi ketersediaan waktu dan pernyataan program demonstrasi wajib dicentang.",
      );
      return;
    }

    setPending(true);
    try {
      const res = await fetch(
        `/api/v1/regeneration/programs/${programId}/applications`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            motivation: motivation.trim(),
            experience: experience.trim(),
            learning_goal: learningGoal.trim(),
            availability_confirmed: true,
            demo_acknowledged: true,
          }),
        },
      );
      const body = (await res.json()) as {
        success: boolean;
        data?: { id: string; status: ApplicationStatus; created_at: string };
        error?: { message: string };
      };
      if (!res.ok || !body.success || !body.data) {
        throw new Error(
          body.error?.message ?? "Gagal mengirim pendaftaran program.",
        );
      }
      setApp(body.data);
      setSuccess(
        "Pendaftaran berhasil dikirim dan sedang menunggu tinjauan mentor.",
      );
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Pendaftaran gagal diproses.",
      );
    } finally {
      setPending(false);
    }
  }

  async function handleWithdraw() {
    if (!app || withdrawing) return;
    setWithdrawing(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/v1/regeneration/applications/${app.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "withdraw" }),
      });
      const body = (await res.json()) as {
        success: boolean;
        data?: { id: string; status: ApplicationStatus };
        error?: { message: string };
      };
      if (!res.ok || !body.success || !body.data) {
        throw new Error(
          body.error?.message ?? "Gagal membatalkan pendaftaran.",
        );
      }
      setApp({ ...app, status: body.data.status });
      setSuccess("Pendaftaran berhasil dibatalkan.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal membatalkan pendaftaran.",
      );
    } finally {
      setWithdrawing(false);
    }
  }

  const isActiveParticipant = Boolean(
    app && ["accepted", "in_progress", "completed"].includes(app.status),
  );
  const canApplyAgain =
    !app || app.status === "withdrawn" || app.status === "rejected";
  const showExistingSummary = Boolean(app && !canApplyAgain);

  return (
    <Card className="grid gap-4 border-primary/25 bg-background p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold text-primary">
          Pendaftaran Program
        </h2>
        {app && (
          <Badge
            className={getApplicationBadgeClass(
              app.status,
              isActiveParticipant,
            )}
          >
            {APPLICATION_STATUS_LABELS[app.status]}
          </Badge>
        )}
      </div>

      {error && (
        <Alert tone="error">
          <p className="font-bold">Pendaftaran belum dapat diproses</p>
          <p>{error}</p>
        </Alert>
      )}
      {success && (
        <Alert tone="success">
          <p className="font-bold">Status diperbarui</p>
          <p>{success}</p>
        </Alert>
      )}

      {showExistingSummary && app && (
        <ExistingApplicationSummary
          app={app}
          isActiveParticipant={isActiveParticipant}
          withdrawing={withdrawing}
          onWithdraw={() => void handleWithdraw()}
        />
      )}

      {!showExistingSummary && enrollmentState !== "open" && (
        <UnavailableEnrollmentAlert
          enrollmentState={enrollmentState}
          programTitle={programTitle}
        />
      )}

      {!showExistingSummary && enrollmentState === "open" && (
        <form className="grid gap-4" onSubmit={(e) => void handleSubmit(e)}>
          {app?.status === "rejected" && (
            <Alert tone="warning">
              <p className="flex items-center gap-1.5 font-bold">
                <XCircle size={16} aria-hidden="true" />
                Pendaftaran sebelumnya belum diterima
              </p>
              <p className="mt-1">
                Kamu dapat memperbaiki motivasi dan mengajukan pendaftaran ulang
                selama kuota masih tersedia.
              </p>
            </Alert>
          )}
          <p className="text-sm text-muted-foreground">
            {remainingSeats !== null
              ? `Tersisa ${remainingSeats} kuota peserta. Pengajuan akan ditinjau mentor sebelum akses milestone dibuka.`
              : "Pengajuan akan ditinjau mentor sebelum akses milestone dibuka."}
          </p>
          <label className="grid gap-1.5 text-sm font-semibold text-primary">
            <span>Motivasi mengikuti program *</span>
            <textarea
              required
              minLength={20}
              maxLength={2000}
              rows={4}
              value={motivation}
              onChange={(e) => setMotivation(e.target.value)}
              placeholder="Ceritakan alasanmu ingin mempelajari tradisi budaya ini dan komitmen selama pendampingan..."
              className="ui-focus w-full rounded-lg border border-border-strong bg-background px-3.5 py-2.5 text-sm font-normal text-foreground"
            />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold text-primary">
            <span>Pengalaman relevan (opsional)</span>
            <textarea
              maxLength={1000}
              rows={2}
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              placeholder="Contoh: pernah mengikuti ekstrakurikuler musik/seni atau belum memiliki pengalaman (pemula)."
              className="ui-focus w-full rounded-lg border border-border-strong bg-background px-3.5 py-2.5 text-sm font-normal text-foreground"
            />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold text-primary">
            <span>Target pembelajaran pribadi (opsional)</span>
            <textarea
              maxLength={1000}
              rows={2}
              value={learningGoal}
              onChange={(e) => setLearningGoal(e.target.value)}
              placeholder="Keterampilan dasar atau dokumentasi budaya apa yang ingin kamu capai?"
              className="ui-focus w-full rounded-lg border border-border-strong bg-background px-3.5 py-2.5 text-sm font-normal text-foreground"
            />
          </label>
          <label className="flex items-start gap-2.5 text-sm text-foreground">
            <input
              type="checkbox"
              checked={availabilityConfirmed}
              onChange={(e) => setAvailabilityConfirmed(e.target.checked)}
              className="ui-focus mt-1 size-4 accent-primary"
            />
            <span>
              Saya bersedia mengikuti rangkaian milestone dan mengirimkan bukti
              praktik sesuai jadwal program.
            </span>
          </label>
          <label className="flex items-start gap-2.5 text-sm text-foreground">
            <input
              type="checkbox"
              checked={demoAcknowledged}
              onChange={(e) => setDemoAcknowledged(e.target.checked)}
              className="ui-focus mt-1 size-4 accent-primary"
            />
            <span>
              Saya memahami bahwa ini adalah{" "}
              <strong>Program Demonstrasi</strong> pengembangan WARISAN dan
              bukan perjanjian pendampingan operasional nyata.
            </span>
          </label>
          <div>
            <Button type="submit" pending={pending}>
              Kirim Pendaftaran Program
              <ArrowRight size={16} aria-hidden="true" />
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
