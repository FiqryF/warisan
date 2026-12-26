"use client";

import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import {
  Camera,
  CheckCircle2,
  QrCode,
  Search,
  TicketCheck,
  UsersRound,
  Wallet,
} from "lucide-react";
import {
  formatBookingStatusLabel,
  formatRupiah,
  formatTicketStatusLabel,
  formatWorkshopDateTime,
} from "@/features/experiences/engine";
import type { PartnerWorkshopSessionView } from "@/features/experiences/server/catalogue";
import {
  PartnerEmptyPanel,
  PartnerFeedbackBanner,
  PartnerStatCard,
  PartnerStatusBadge,
} from "@/features/partner-dashboard/components/partner-ui";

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
  const [participantQuery, setParticipantQuery] = useState("");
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
        "Perangkat atau browser tidak mendukung akses kamera. Gunakan input kode tiket manual.",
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
      <PartnerEmptyPanel
        icon={<QrCode size={20} />}
        title="Belum Ada Sesi Workshop Terjadwal"
        description="Buat draf workshop di bawah dan tambahkan minimal satu jadwal sesi agar peserta dapat melakukan reservasi dan check-in."
      />
    );
  }

  const filteredParticipants =
    selectedSession?.participants.filter((p) => {
      const q = participantQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        p.participant_name.toLowerCase().includes(q) ||
        (p.ticket_code ?? "").toLowerCase().includes(q)
      );
    }) ?? [];

  const attendancePct =
    selectedSession && selectedSession.confirmed_count > 0
      ? Math.min(
          100,
          Math.round(
            (selectedSession.checked_in_count /
              selectedSession.confirmed_count) *
              100,
          ),
        )
      : 0;

  return (
    <div className="grid min-w-0 gap-4">
      <div className="partner-panel partner-panel-body">
        <div className="partner-field">
          <label
            htmlFor="partner-workshop-session"
            className="partner-field-label"
          >
            Pilih Sesi Workshop untuk Check-in
          </label>
          <select
            id="partner-workshop-session"
            value={selectedSessionId}
            onChange={(event) => {
              setSelectedSessionId(event.target.value);
              setFeedback(null);
            }}
            className="partner-select"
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
          <div className="grid gap-3">
            <div className="partner-kpi-grid">
              <PartnerStatCard
                label="Kapasitas Kursi"
                value={`${selectedSession.capacity}`}
                hint="Total kuota sesi"
                icon={<UsersRound size={16} />}
                tone="slate"
              />
              <PartnerStatCard
                label="Terkonfirmasi"
                value={`${selectedSession.confirmed_count}`}
                hint="Reservasi sah"
                icon={<CheckCircle2 size={16} />}
                tone="emerald"
              />
              <PartnerStatCard
                label="Sudah Check-in"
                value={`${selectedSession.checked_in_count}`}
                hint={`${attendancePct}% dari terkonfirmasi`}
                icon={<TicketCheck size={16} />}
                tone="terracotta"
              />
              <PartnerStatCard
                label="Tarif Sesi"
                value={
                  selectedSession.price === 0
                    ? "Gratis"
                    : formatRupiah(selectedSession.price)
                }
                hint="Per peserta"
                icon={<Wallet size={16} />}
                tone="amber"
              />
            </div>

            <div className="grid gap-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Progres kehadiran sesi</span>
                <span className="partner-mono font-semibold text-foreground">
                  {selectedSession.checked_in_count}/
                  {selectedSession.confirmed_count} hadir ({attendancePct}%)
                </span>
              </div>
              <div className="partner-progress-track">
                <span
                  className="partner-progress-fill"
                  style={{ width: `${attendancePct}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="partner-panel partner-panel-body">
          <div className="flex items-center gap-2">
            <span className="partner-kpi-icon" aria-hidden="true">
              <Camera size={16} />
            </span>
            <div>
              <h2>Pindai QR E-Tiket</h2>
              <p className="text-xs text-muted-foreground">
                Buka kamera perangkat untuk memindai kode QR peserta.
              </p>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Jendela check-in dibuka 2 jam sebelum sesi dimulai hingga 1 jam
            setelah sesi selesai. Setiap tiket hanya berlaku satu kali check-in.
          </p>

          <div className="flex flex-wrap gap-2">
            {cameraActive ? (
              <button
                type="button"
                onClick={stopCamera}
                className="ui-focus partner-btn-danger"
              >
                Hentikan Kamera
              </button>
            ) : (
              <button
                type="button"
                onClick={startCameraScanner}
                className="ui-focus partner-btn-primary"
              >
                Aktifkan Pemindai QR Kamera
              </button>
            )}
          </div>

          {cameraActive && (
            <div className="overflow-hidden rounded-lg border border-border bg-black">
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
            <PartnerFeedbackBanner
              tone="error"
              message={cameraError}
              onDismiss={() => setCameraError(null)}
            />
          )}
        </section>

        <section className="partner-panel partner-panel-body">
          <div className="flex items-center gap-2">
            <span className="partner-kpi-icon" aria-hidden="true">
              <QrCode size={16} />
            </span>
            <div>
              <h2>Periksa kode tiket</h2>
              <p className="text-xs text-muted-foreground">
                Alternatif cepat jika kamera tidak tersedia.
              </p>
            </div>
          </div>

          <form onSubmit={handleManualSubmit} className="grid gap-3">
            <div className="partner-field">
              <label
                htmlFor="manual-ticket-input"
                className="partner-field-label"
              >
                Kode tiket atau hasil pindai QR
              </label>
              <input
                id="manual-ticket-input"
                type="text"
                value={manualCode}
                onChange={(event) => setManualCode(event.target.value)}
                placeholder="WRS-ABCD-1234"
                required
                className="partner-input partner-mono"
              />
            </div>
            <button
              type="submit"
              disabled={submitting || !manualCode.trim()}
              className="ui-focus partner-btn-primary"
            >
              {submitting
                ? "Memvalidasi Tiket..."
                : "Validasi & Catat Check-in"}
            </button>
          </form>

          {feedback && (
            <PartnerFeedbackBanner
              tone={feedback.kind}
              message={feedback.message}
              onDismiss={() => setFeedback(null)}
            />
          )}
        </section>
      </div>

      {selectedSession && (
        <section className="partner-panel partner-panel-body">
          <header className="partner-section-header">
            <h2>Daftar Peserta Sesi ({selectedSession.participants.length})</h2>
            {selectedSession.participants.length > 0 && (
              <div className="relative w-full sm:w-64">
                <Search
                  size={14}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Cari peserta sesi"
                  value={participantQuery}
                  onChange={(e) => setParticipantQuery(e.target.value)}
                  placeholder="Cari nama atau kode tiket..."
                  className="partner-input pl-9"
                />
              </div>
            )}
          </header>

          {filteredParticipants.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border bg-surface-warm/60 px-4 py-6 text-center text-sm text-muted-foreground">
              {selectedSession.participants.length === 0
                ? "Belum ada peserta yang melakukan reservasi pada sesi ini."
                : "Tidak ada peserta yang cocok dengan pencarian Anda."}
            </p>
          ) : (
            <>
              <div className="partner-table-wrap hidden sm:block">
                <table className="partner-table">
                  <thead>
                    <tr>
                      <th scope="col">Peserta</th>
                      <th scope="col">Status Reservasi</th>
                      <th scope="col">Kode Tiket</th>
                      <th scope="col">Kehadiran</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredParticipants.map((p) => (
                      <tr key={p.booking_id}>
                        <td className="font-semibold text-foreground">
                          {p.participant_name}
                        </td>
                        <td>
                          <PartnerStatusBadge
                            status={p.booking_status}
                            labelOverride={formatBookingStatusLabel(
                              p.booking_status,
                            )}
                          />
                        </td>
                        <td className="partner-mono text-xs">
                          {p.ticket_code ?? "—"}
                        </td>
                        <td>
                          {p.ticket_status ? (
                            <PartnerStatusBadge
                              status={p.ticket_status}
                              labelOverride={formatTicketStatusLabel(
                                p.ticket_status,
                              )}
                            />
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              Belum terbit
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="grid gap-2.5 sm:hidden" role="list">
                {filteredParticipants.map((p) => (
                  <li
                    key={p.booking_id}
                    className="grid gap-2 rounded-lg border border-border bg-surface-warm/50 p-3.5 text-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        {p.participant_name}
                      </span>
                      <PartnerStatusBadge
                        status={p.booking_status}
                        labelOverride={formatBookingStatusLabel(
                          p.booking_status,
                        )}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="partner-mono">
                        {p.ticket_code ?? "Belum terbit"}
                      </span>
                      <span>
                        {p.ticket_status
                          ? formatTicketStatusLabel(p.ticket_status)
                          : "—"}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
    </div>
  );
}
