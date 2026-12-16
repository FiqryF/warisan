"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge, Card } from "@/components/ui/surfaces";
import {
  formatBookingStatusLabel,
  formatRupiah,
  formatTicketStatusLabel,
  formatTransactionStatusLabel,
  formatWorkshopDateTime,
} from "@/features/experiences/engine";
import type { UserWorkshopBookingView } from "@/features/experiences/server/catalogue";

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: () => void;
          onPending?: () => void;
          onError?: () => void;
          onClose?: () => void;
        },
      ) => void;
    };
  }
}

interface BookingCheckoutPanelProps {
  readonly initialBooking: UserWorkshopBookingView;
  readonly midtransClientKey: string | null;
  readonly snapScriptUrl: string;
  readonly sandboxOnly: boolean;
  readonly webhookOverrideConfigured: boolean;
}

function getBookingToneClass(
  status: UserWorkshopBookingView["status"],
): string {
  if (status === "confirmed" || status === "completed") {
    return "bg-primary text-primary-foreground";
  }
  if (status === "cancelled" || status === "expired") {
    return "bg-muted text-muted-foreground";
  }
  return "bg-primary/15 text-primary";
}

function describeBookingTransactionLabel(
  booking: UserWorkshopBookingView,
): string {
  if (booking.is_free) return "Gratis (tanpa Midtrans)";
  if (booking.transaction) {
    return formatTransactionStatusLabel(booking.transaction.status);
  }
  return "Belum diinisialisasi";
}

export function BookingCheckoutPanel({
  initialBooking,
  midtransClientKey,
  snapScriptUrl,
  sandboxOnly,
  webhookOverrideConfigured,
}: BookingCheckoutPanelProps) {
  const [booking, setBooking] = useState(initialBooking);
  const [busyAction, setBusyAction] = useState<
    null | "pay" | "sync" | "cancel"
  >(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fallbackRedirectUrl, setFallbackRedirectUrl] = useState<string | null>(
    initialBooking.transaction?.snap_redirect_url ?? null,
  );

  const needsMidtransPayment =
    !booking.is_free &&
    (booking.status === "awaiting_payment" || booking.status === "pending");

  useEffect(() => {
    if (!needsMidtransPayment || !sandboxOnly || !midtransClientKey) return;
    if (document.querySelector(`script[src="${snapScriptUrl}"]`)) return;

    const script = document.createElement("script");
    script.src = snapScriptUrl;
    script.async = true;
    script.dataset.clientKey = midtransClientKey;
    document.head.appendChild(script);
  }, [needsMidtransPayment, sandboxOnly, midtransClientKey, snapScriptUrl]);

  async function runServerSync(advisoryNotice?: string) {
    setBusyAction("sync");
    setErrorMessage(null);
    if (advisoryNotice) setStatusMessage(advisoryNotice);
    try {
      const response = await fetch(
        `/api/v1/bookings/${booking.id}/payment/sync`,
        {
          method: "POST",
        },
      );
      const json = (await response.json().catch(() => null)) as {
        success?: boolean;
        data?: { booking?: UserWorkshopBookingView };
        error?: { message?: string };
      } | null;

      if (!response.ok || !json?.success || !json.data?.booking) {
        setErrorMessage(
          json?.error?.message ?? "Gagal menyinkronkan status pembayaran.",
        );
        return;
      }

      setBooking(json.data.booking);
      if (json.data.booking.status === "confirmed") {
        setStatusMessage(
          "Pembayaran terverifikasi oleh server. E-tiket Anda sudah terbit.",
        );
      } else if (json.data.booking.transaction?.status === "review_required") {
        setStatusMessage(
          "Pembayaran tercatat dan ditandai Perlu Rekonsiliasi oleh sistem.",
        );
      } else {
        setStatusMessage(
          `Status terkini dari server: ${formatBookingStatusLabel(json.data.booking.status)}.`,
        );
      }
    } catch {
      setErrorMessage("Gangguan jaringan saat memeriksa status pembayaran.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleStartPayment() {
    if (busyAction) return;
    setBusyAction("pay");
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const response = await fetch(`/api/v1/bookings/${booking.id}/payment`, {
        method: "POST",
      });
      const json = (await response.json().catch(() => null)) as {
        success?: boolean;
        data?: {
          booking?: UserWorkshopBookingView;
          snap_token?: string;
          snap_redirect_url?: string;
        };
        error?: { message?: string };
      } | null;

      if (!response.ok || !json?.success || !json.data?.snap_token) {
        setErrorMessage(
          json?.error?.message ??
            "Gagal memulai sesi pembayaran Midtrans Sandbox.",
        );
        return;
      }

      if (json.data.booking) setBooking(json.data.booking);
      if (json.data.snap_redirect_url) {
        setFallbackRedirectUrl(json.data.snap_redirect_url);
      }

      const token = json.data.snap_token;
      if (globalThis.window?.snap?.pay) {
        setStatusMessage(
          "Jendela Midtrans Snap Sandbox terbuka. Status akhir tetap diverifikasi oleh server.",
        );
        globalThis.window.snap.pay(token, {
          onSuccess: () => {
            void runServerSync(
              "Pembayaran dikirim. Memverifikasi status otoritatif dari server...",
            );
          },
          onPending: () => {
            void runServerSync(
              "Instruksi pembayaran dibuat. Memeriksa status dari server...",
            );
          },
          onError: () => {
            void runServerSync(
              "Pembayaran belum berhasil. Memeriksa status terbaru dari server...",
            );
          },
          onClose: () => {
            void runServerSync(
              "Jendela pembayaran ditutup. Memeriksa status terbaru dari server...",
            );
          },
        });
      } else if (json.data.snap_redirect_url) {
        setStatusMessage(
          "Snap popup belum siap. Gunakan tombol Buka Halaman Pembayaran Midtrans Sandbox di bawah.",
        );
      }
    } catch {
      setErrorMessage("Terjadi gangguan jaringan saat memulai checkout.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleCancelUnpaid() {
    if (busyAction) return;
    setBusyAction("cancel");
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const response = await fetch(`/api/v1/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      const json = (await response.json().catch(() => null)) as {
        success?: boolean;
        data?: { booking?: UserWorkshopBookingView };
        error?: { message?: string };
      } | null;

      if (!response.ok || !json?.success || !json.data?.booking) {
        setErrorMessage(
          json?.error?.message ?? "Reservasi tidak dapat dibatalkan.",
        );
        await runServerSync();
        return;
      }

      setBooking(json.data.booking);
      setStatusMessage("Reservasi belum dibayar berhasil dibatalkan.");
    } catch {
      setErrorMessage("Gangguan jaringan saat membatalkan reservasi.");
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="grid gap-5">
      <Card className="grid gap-4 bg-surface-sage p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={getBookingToneClass(booking.status)}>
              {formatBookingStatusLabel(booking.status)}
            </Badge>
            <Badge>{booking.demo_label}</Badge>
            {!booking.is_free && (
              <Badge>Pembayaran Simulasi — Midtrans Sandbox</Badge>
            )}
          </div>
          <span className="stitch-mono text-xs text-muted-foreground">
            ID Reservasi: {booking.id.slice(0, 8)}
          </span>
        </div>

        <div className="grid gap-1">
          <h2 className="font-display text-2xl font-extrabold text-primary">
            {booking.workshop_title}
          </h2>
          <p className="text-sm text-muted-foreground">
            Penyelenggara: {booking.organizer_name} · {booking.workshop_region}
          </p>
        </div>

        <dl className="grid gap-3 rounded-xl border border-border bg-background/80 p-4 sm:grid-cols-2">
          <div>
            <dt className="stitch-mono text-xs text-muted-foreground">
              Jadwal Sesi
            </dt>
            <dd className="text-sm font-semibold text-foreground">
              {formatWorkshopDateTime(booking.starts_at)}
            </dd>
          </div>
          <div>
            <dt className="stitch-mono text-xs text-muted-foreground">
              Lokasi Ilustratif
            </dt>
            <dd className="text-sm font-semibold text-foreground">
              {booking.location_name ??
                `${booking.city ?? ""}, ${booking.province ?? ""}`}
            </dd>
          </div>
          <div>
            <dt className="stitch-mono text-xs text-muted-foreground">
              Jumlah Peserta & Harga Total
            </dt>
            <dd className="font-display text-lg font-extrabold text-primary">
              {booking.quantity} peserta · {formatRupiah(booking.total_price)}
            </dd>
          </div>
          <div>
            <dt className="stitch-mono text-xs text-muted-foreground">
              Status Transaksi
            </dt>
            <dd className="text-sm font-semibold text-foreground">
              {describeBookingTransactionLabel(booking)}
            </dd>
          </div>
          {booking.expires_at && needsMidtransPayment && (
            <div className="sm:col-span-2">
              <dt className="stitch-mono text-xs text-muted-foreground">
                Batas Penahanan Kursi (15 Menit)
              </dt>
              <dd className="text-xs text-muted-foreground">
                {formatWorkshopDateTime(booking.expires_at)}. Pelepasan kursi
                dan konfirmasi akhir hanya ditetapkan setelah verifikasi status
                otoritatif di server.
              </dd>
            </div>
          )}
          {booking.transaction?.provider_order_id && (
            <div className="sm:col-span-2">
              <dt className="stitch-mono text-xs text-muted-foreground">
                Order ID Midtrans Sandbox
              </dt>
              <dd className="stitch-mono text-xs font-semibold text-foreground">
                {booking.transaction.provider_order_id}
                {booking.transaction.payment_type
                  ? ` · Metode: ${booking.transaction.payment_type}`
                  : ""}
              </dd>
            </div>
          )}
        </dl>

        {booking.transaction?.status === "review_required" && (
          <div
            role="alert"
            className="rounded-xl border border-amber-500/40 bg-amber-50 p-4 text-sm text-amber-950"
          >
            <p className="font-semibold">Transaksi Memerlukan Rekonsiliasi</p>
            <p className="mt-1 text-xs">
              <span>
                Pembayaran Anda tetap dicatat aman oleh sistem (kode:{" "}
              </span>
              <code>
                {booking.transaction.exception_code ?? "review_required"}
              </code>
              <span>
                ), namun tiket tidak diterbitkan otomatis agar tidak terjadi
                overbooking. Hubungi pengelola untuk tindak lanjut.
              </span>
            </p>
          </div>
        )}

        {needsMidtransPayment && !webhookOverrideConfigured && (
          <output className="block rounded-xl border border-amber-500/40 bg-amber-50 p-4 text-xs text-amber-950">
            <span>Mode Development lokal: URL webhook HTTPS publik (</span>
            <code>MIDTRANS_NOTIFICATION_URL</code>
            <span>
              ) belum aktif di server sehingga inisialisasi live Midtrans
              Sandbox ditahan demi isolasi merchant shared.
            </span>
          </output>
        )}

        {statusMessage && (
          <output className="block rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm text-primary">
            {statusMessage}
          </output>
        )}

        {errorMessage && (
          <p
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {errorMessage}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {booking.ticket && (
            <Link
              href={`/workshop/tiket/${booking.ticket.id}`}
              className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              Buka E-Tiket & QR Code ({booking.ticket.ticket_code})
            </Link>
          )}

          {needsMidtransPayment && (
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={handleStartPayment}
              className="ui-focus inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
            >
              {busyAction === "pay"
                ? "Menyiapkan Midtrans Snap..."
                : "Bayar Sekarang (Midtrans Sandbox)"}
            </button>
          )}

          {needsMidtransPayment && fallbackRedirectUrl && (
            <a
              href={fallbackRedirectUrl}
              target="_blank"
              rel="noreferrer"
              className="ui-focus inline-flex min-h-11 items-center rounded-full border border-primary px-5 text-sm font-semibold text-primary hover:bg-primary/5"
            >
              Buka Halaman Pembayaran Midtrans
            </a>
          )}

          {!booking.is_free && booking.transaction?.provider_order_id && (
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => runServerSync()}
              className="ui-focus inline-flex min-h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-semibold text-foreground hover:bg-muted disabled:opacity-50"
            >
              {busyAction === "sync"
                ? "Memeriksa Status..."
                : "Periksa Status Pembayaran"}
            </button>
          )}

          {needsMidtransPayment && (
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={handleCancelUnpaid}
              className="ui-focus inline-flex min-h-11 items-center rounded-full border border-destructive/40 px-5 text-sm font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-50"
            >
              {busyAction === "cancel"
                ? "Membatalkan..."
                : "Batalkan Reservasi"}
            </button>
          )}
        </div>

        {booking.ticket && (
          <p className="text-xs text-muted-foreground">
            Status E-Tiket:{" "}
            <strong>{formatTicketStatusLabel(booking.ticket.status)}</strong>.
            {!booking.is_free &&
              " Kebijakan Development (DD-017): transaksi berbayar yang sudah lunas tidak memiliki pembatalan/refund otomatis."}
          </p>
        )}
      </Card>

      <div className="flex flex-wrap gap-3 text-sm">
        <Link
          href={`/workshop/${booking.workshop_slug}`}
          className="ui-focus font-semibold text-primary underline"
        >
          Kembali ke Detail Workshop
        </Link>
        <Link
          href="/workshop"
          className="ui-focus font-semibold text-primary underline"
        >
          Katalog Workshop
        </Link>
        <Link
          href="/aktivitas"
          className="ui-focus font-semibold text-primary underline"
        >
          Riwayat di Aktivitas Saya
        </Link>
      </div>
    </div>
  );
}
