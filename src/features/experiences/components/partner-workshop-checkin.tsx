"use client";

import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Badge, Card } from "@/components/ui/surfaces";
import {
  formatBookingStatusLabel,
  formatRupiah,
  formatTicketStatusLabel,
  formatWorkshopDateTime,
} from "@/features/experiences/engine";
import type { PartnerWorkshopSessionView } from "@/features/experiences/server/catalogue";

interface PartnerWorkshopCheckinBoardProps {
  readonly initialSessions: PartnerWorkshopSessionView[];
}

export function PartnerWorkshopCheckinBoard({
  initialSessions,
}: PartnerWorkshopCheckinBoardProps) {
  const [sessions, setSessions] = useState(initialSessions);
  const [selectedSessionId, setSelectedSessionId] = useState(
    initialSessions[0]?.session_id ?? "",
  );
  const [manualCode, setManualCode] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const selectedSession =
    sessions.find((s) => s.session_id === selectedSessionId) ?? null;

  function stopCamera() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  async function refreshSessions() {
    const response = await fetch("/api/v1/partner/workshops", {
      cache: "no-store",
    });
    const json = (await response.json().catch(() => null)) as {
      success?: boolean;
      data?: { sessions?: PartnerWorkshopSessionView[] };
    } | null;
    if (response.ok && json?.success && json.data?.sessions) {
      setSessions(json.data.sessions);
    }
  }

  async function submitCheckin(payload: {
    qr_token?: string;
    ticket_code?: string;
  }) {
    if (!selectedSessionId || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/v1/partner/workshops/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: selectedSessionId,
          ...payload,
        }),
      });
      const json = (await response.json().catch(() => null)) as {
        success?: boolean;
        data?: {
          checkin?: {
            ticket_code: string;
            participant_name: string;
            checked_in_at: string;
          };
        };
        error?: { message?: string };
      } | null;

      if (!response.ok || !json?.success || !json.data?.checkin) {
        setFeedback({
          kind: "error",
          message:
            json?.error?.message ??
            "Validasi tiket gagal. Periksa kembali kode atau sesi workshop.",
        });
        return;
      }

      setFeedback({
        kind: "success",
        message: `Check-in berhasil: ${json.data.checkin.participant_name} (${json.data.checkin.ticket_code}).`,
      });
      setManualCode("");
      await refreshSessions();
    } catch {
      setFeedback({
        kind: "error",
        message: "Gangguan jaringan saat memvalidasi tiket peserta.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function startCameraScanner() {
    setCameraError(null);
    setFeedback(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Perangkat atau browser tidak mendukung akses kamera. Gunakan input kode tiket manual di bawah.",
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraActive(true);

      const scanFrame = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || !streamRef.current) return;

        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(
              0,
              0,
              canvas.width,
              canvas.height,
            );
            const decoded = jsQR(
              imageData.data,
              imageData.width,
              imageData.height,
            );
            if (decoded?.data) {
              stopCamera();
              const scanned = decoded.data.trim();
              if (scanned.startsWith("WRSQR1.")) {
                void submitCheckin({ qr_token: scanned });
              } else {
                void submitCheckin({ ticket_code: scanned.toUpperCase() });
              }
              return;
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
          rafRef.current = requestAnimationFrame(scanFrame);
        }
      });
    } catch {
      setCameraError(
        "Izin kamera ditolak atau kamera tidak tersedia. Gunakan input kode tiket manual sebagai alternatif.",
      );
      stopCamera();
    }
  }

  function handleManualSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = manualCode.trim().toUpperCase();
    if (!trimmed) return;
    if (trimmed.startsWith("WRSQR1.")) {
      void submitCheckin({ qr_token: manualCode.trim() });
    } else {
      void submitCheckin({ ticket_code: trimmed });
    }
  }

  if (sessions.length === 0) {
    return (
      <Card className="grid gap-2 bg-surface-sage p-6">
        <h2 className="font-display text-lg font-bold text-primary">
          Belum Ada Sesi Workshop Terdaftar
        </h2>
        <p className="text-sm text-muted-foreground">
          Akun Mitra Budaya Anda belum memiliki sesi workshop terpublikasi untuk
          check-in kehadiran.
        </p>
      </Card>
    );
  }

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
      <Card className="grid gap-4 bg-surface-sage p-5">
        <div className="grid gap-2">
          <label
            htmlFor="partner-workshop-session"
            className="text-xs font-semibold text-foreground"
          >
            Pilih Sesi Workshop Milik Anda
          </label>
          <select
            id="partner-workshop-session"
            value={selectedSessionId}
            onChange={(event) => {
              setSelectedSessionId(event.target.value);
              setFeedback(null);
            }}
            className="ui-focus min-h-11 w-full min-w-0 truncate rounded-xl border border-border bg-background px-3 text-sm"
          >
            {sessions.map((session) => (
              <option key={session.session_id} value={session.session_id}>
                {session.workshop_title} —{" "}
                {formatWorkshopDateTime(session.starts_at)} (
                {session.checked_in_count}/{session.confirmed_count} hadir)
              </option>
            ))}
          </select>
        </div>

        {selectedSession && (
          <dl className="grid gap-3 rounded-xl border border-border bg-background/80 p-4 sm:grid-cols-4">
            <div>
              <dt className="stitch-mono text-xs text-muted-foreground">
                Kapasitas
              </dt>
              <dd className="font-display text-lg font-bold text-primary">
                {selectedSession.capacity} kursi
              </dd>
            </div>
            <div>
              <dt className="stitch-mono text-xs text-muted-foreground">
                Terkonfirmasi
              </dt>
              <dd className="font-display text-lg font-bold text-primary">
                {selectedSession.confirmed_count}
              </dd>
            </div>
            <div>
              <dt className="stitch-mono text-xs text-muted-foreground">
                Sudah Check-in
              </dt>
              <dd className="font-display text-lg font-bold text-emerald-700">
                {selectedSession.checked_in_count}
              </dd>
            </div>
            <div>
              <dt className="stitch-mono text-xs text-muted-foreground">
                Tarif Sesi
              </dt>
              <dd className="font-display text-lg font-bold text-primary">
                {formatRupiah(selectedSession.price)}
              </dd>
            </div>
          </dl>
        )}
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="grid gap-4 bg-surface-sage p-5">
          <h2 className="font-display text-lg font-bold text-primary">
            Pindai QR E-Tiket (Kamera)
          </h2>
          <p className="text-xs text-muted-foreground">
            Jendela check-in dibuka 2 jam sebelum sesi dimulai hingga 1 jam
            setelah sesi selesai (DD-017). Setiap tiket hanya berlaku satu kali
            check-in.
          </p>

          <div className="flex flex-wrap gap-3">
            {cameraActive ? (
              <button
                type="button"
                onClick={stopCamera}
                className="ui-focus inline-flex min-h-11 items-center rounded-full border border-destructive/40 px-5 text-sm font-semibold text-destructive"
              >
                Hentikan Kamera
              </button>
            ) : (
              <button
                type="button"
                onClick={startCameraScanner}
                className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                Aktifkan Pemindai QR Kamera
              </button>
            )}
          </div>

          {cameraActive && (
            <div className="overflow-hidden rounded-xl border border-border bg-black">
              <video
                ref={videoRef}
                muted
                playsInline
                className="aspect-video w-full object-cover"
              />
              <canvas ref={canvasRef} className="hidden" />
            </div>
          )}

          {cameraError && (
            <p
              role="alert"
              className="rounded-lg border border-amber-500/40 bg-amber-50 px-3 py-2 text-xs text-amber-950"
            >
              {cameraError}
            </p>
          )}
        </Card>

        <Card className="grid gap-4 bg-surface-sage p-5">
          <h2 className="font-display text-lg font-bold text-primary">
            Validasi Manual Kode Tiket
          </h2>
          <p className="text-xs text-muted-foreground">
            Masukkan kode tiket peserta (format <code>WRS-XXXX-XXXX</code>) atau
            tempel hasil pindai token QR.
          </p>

          <form onSubmit={handleManualSubmit} className="grid gap-3">
            <label className="grid gap-1">
              <span className="text-xs font-semibold text-foreground">
                Kode Tiket / Token QR
              </span>
              <input
                type="text"
                value={manualCode}
                onChange={(event) => setManualCode(event.target.value)}
                placeholder="WRS-ABCD-1234"
                required
                className="ui-focus min-h-11 w-full min-w-0 rounded-xl border border-border bg-background px-3 font-mono text-sm"
              />
            </label>
            <button
              type="submit"
              disabled={submitting || !manualCode.trim()}
              className="ui-focus inline-flex min-h-11 w-fit items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
            >
              {submitting
                ? "Memvalidasi Tiket..."
                : "Validasi & Catat Check-in"}
            </button>
          </form>

          {feedback && (
            <output
              className={`block rounded-xl border px-4 py-3 text-sm font-medium ${
                feedback.kind === "success"
                  ? "border-emerald-600/40 bg-emerald-50 text-emerald-950"
                  : "border-destructive/40 bg-destructive/10 text-destructive"
              }`}
            >
              {feedback.message}
            </output>
          )}
        </Card>
      </div>

      {selectedSession && (
        <Card className="grid grid-cols-[minmax(0,1fr)] gap-3 bg-surface-sage p-5">
          <h2 className="font-display text-lg font-bold text-primary">
            Daftar Peserta Sesi ({selectedSession.participants.length})
          </h2>
          {selectedSession.participants.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada peserta yang melakukan reservasi pada sesi ini.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="py-2 pr-3">Peserta</th>
                    <th className="py-2 pr-3">Status Reservasi</th>
                    <th className="py-2 pr-3">Kode Tiket</th>
                    <th className="py-2">Kehadiran</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedSession.participants.map((p) => (
                    <tr
                      key={p.booking_id}
                      className="border-b border-border/60"
                    >
                      <td className="py-2.5 pr-3 font-medium">
                        {p.participant_name}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge>
                          {formatBookingStatusLabel(p.booking_status)}
                        </Badge>
                      </td>
                      <td className="stitch-mono py-2.5 pr-3 text-xs">
                        {p.ticket_code ?? "—"}
                      </td>
                      <td className="py-2.5 text-xs">
                        {p.ticket_status
                          ? formatTicketStatusLabel(p.ticket_status)
                          : "Belum terbit"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
