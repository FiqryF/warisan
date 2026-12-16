"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Badge, Card } from "@/components/ui/surfaces";
import {
  formatRupiah,
  formatWorkshopDateTime,
} from "@/features/experiences/engine";
import type { WorkshopSessionSummary } from "@/features/experiences/schemas";

interface WorkshopSessionBookingProps {
  readonly workshopTitle: string;
  readonly isFree: boolean;
  readonly paymentNotice: string | null;
  readonly sessions: WorkshopSessionSummary[];
  readonly existingBookingBySession: Record<string, string>;
}

function buildClientRetryKey(sessionId: string): string {
  const shortSession = sessionId.replaceAll("-", "").slice(0, 12);
  const stamp = Date.now().toString(36);
  const rand = globalThis.crypto.randomUUID().replaceAll("-", "").slice(0, 8);
  return `ui-${shortSession}-${stamp}-${rand}`;
}

function describeSeatAvailability(session: WorkshopSessionSummary): string {
  if (session.is_expired) return "Jadwal sudah lewat";
  if (session.is_full) return "Kuota penuh";
  return `${session.remaining_seats} dari ${session.capacity} kursi tersisa`;
}

function describeReserveButtonLabel(
  submitting: boolean,
  isFree: boolean,
): string {
  if (submitting) return "Memproses Reservasi...";
  if (isFree) return "Konfirmasi Reservasi Gratis";
  return "Lanjut ke Checkout";
}

export function WorkshopSessionBooking({
  workshopTitle,
  isFree,
  paymentNotice,
  sessions,
  existingBookingBySession,
}: WorkshopSessionBookingProps) {
  const router = useRouter();
  const firstAvailable =
    sessions.find((s) => s.can_reserve)?.id ?? sessions[0]?.id ?? "";
  const [selectedSessionId, setSelectedSessionId] = useState(firstAvailable);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedSession =
    sessions.find((s) => s.id === selectedSessionId) ?? null;
  const existingBookingId = selectedSession
    ? existingBookingBySession[selectedSession.id]
    : undefined;

  async function handleReserve() {
    if (!selectedSession || !selectedSession.can_reserve || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const response = await fetch("/api/v1/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: selectedSession.id,
          quantity: 1,
          idempotency_key: buildClientRetryKey(selectedSession.id),
        }),
      });
      const json = (await response.json().catch(() => null)) as {
        success?: boolean;
        data?: { booking?: { id: string } };
        error?: { message?: string };
      } | null;

      if (!response.ok || !json?.success || !json.data?.booking?.id) {
        setErrorMsg(
          json?.error?.message ??
            "Reservasi tidak dapat diproses saat ini. Silakan coba lagi.",
        );
        return;
      }

      router.push(`/workshop/reservasi/${json.data.booking.id}`);
      router.refresh();
    } catch {
      setErrorMsg("Terjadi gangguan jaringan saat membuat reservasi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="grid gap-4 bg-surface-sage p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-primary">
          Pilih Jadwal Sesi
        </h2>
        <Badge className="bg-primary text-primary-foreground">
          1 Peserta / Reservasi
        </Badge>
      </div>

      {!isFree && paymentNotice && (
        <p className="rounded-lg border border-border bg-background/80 px-3 py-2 text-xs text-muted-foreground">
          {paymentNotice}. Kursi ditahan selama 15 menit setelah reservasi
          dibuat; tidak ada biaya layanan tambahan maupun komisi pada mode
          Development (DD-017).
        </p>
      )}

      {sessions.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Belum ada jadwal sesi aktif untuk workshop ini.
        </p>
      ) : (
        <fieldset className="grid gap-3">
          <legend className="sr-only">Daftar sesi untuk {workshopTitle}</legend>
          {sessions.map((session, index) => {
            const isSelected = session.id === selectedSessionId;
            const hasExisting = Boolean(existingBookingBySession[session.id]);
            const seatLabel = describeSeatAvailability(session);
            const inputId = `workshop-session-${session.id}`;
            return (
              <div
                key={session.id}
                className={`ui-focus flex flex-col gap-2 rounded-xl border p-4 transition-colors ${
                  isSelected
                    ? "border-primary bg-background"
                    : "border-border bg-background/60 hover:bg-background"
                } ${session.can_reserve ? "" : "opacity-75"}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <input
                      id={inputId}
                      type="radio"
                      name="workshop_session"
                      value={session.id}
                      checked={isSelected}
                      onChange={() => {
                        setSelectedSessionId(session.id);
                        setErrorMsg(null);
                      }}
                      className="mt-1 size-4 cursor-pointer accent-primary"
                    />
                    <label
                      htmlFor={inputId}
                      className="grid cursor-pointer gap-0.5"
                    >
                      <span className="font-display text-sm font-bold text-primary">
                        Sesi {index + 1} ·{" "}
                        {formatWorkshopDateTime(session.starts_at)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Lokasi ilustratif:{" "}
                        {session.location_name ??
                          `${session.city ?? ""}, ${session.province ?? ""}`}
                      </span>
                    </label>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>{formatRupiah(session.price)}</Badge>
                    <Badge
                      className={
                        session.can_reserve
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground"
                      }
                    >
                      {seatLabel}
                    </Badge>
                    {hasExisting && (
                      <Badge className="bg-primary text-primary-foreground">
                        Sudah Dipesan
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </fieldset>
      )}

      {errorMsg && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {errorMsg}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <div className="grid gap-0.5">
          <span className="stitch-mono text-xs text-muted-foreground">
            Total Harga Otoritatif (1 Peserta)
          </span>
          <span className="font-display text-xl font-extrabold text-primary">
            {formatRupiah(selectedSession?.price ?? 0)}
          </span>
        </div>

        {existingBookingId ? (
          <Link
            href={`/workshop/reservasi/${existingBookingId}`}
            className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            Buka Reservasi Aktif Saya
          </Link>
        ) : (
          <button
            type="button"
            disabled={!selectedSession?.can_reserve || submitting}
            onClick={handleReserve}
            className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {describeReserveButtonLabel(submitting, isFree)}
          </button>
        )}
      </div>
    </Card>
  );
}
