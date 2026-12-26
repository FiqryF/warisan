"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function PartnerPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: Readonly<{
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}>) {
  return (
    <header className="partner-page-banner">
      <div className="grid min-w-0 gap-1.5">
        {eyebrow && <p className="partner-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && (
          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </header>
  );
}

export type PartnerStatTone =
  "emerald" | "terracotta" | "amber" | "slate" | "hero";

export function PartnerStatCard({
  label,
  value,
  hint,
  icon,
  href,
  tone = "emerald",
}: Readonly<{
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  href?: string;
  tone?: PartnerStatTone;
}>) {
  const isHero = tone === "hero";
  const iconToneClass = isHero ? "" : `partner-kpi-icon-${tone}`;

  const inner = (
    <>
      <div className="partner-kpi-top">
        <span className="partner-kpi-label">{label}</span>
        {icon && (
          <span
            className={cn("partner-kpi-icon", iconToneClass)}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
      </div>
      <strong className="partner-kpi-value">{value}</strong>
      {hint && <span className="partner-kpi-hint">{hint}</span>}
    </>
  );

  const cardClass = cn("partner-kpi-card", isHero && "partner-kpi-card-hero");

  if (href) {
    return (
      <Link href={href} className={cn("ui-focus", cardClass)}>
        {inner}
      </Link>
    );
  }
  return <div className={cardClass}>{inner}</div>;
}

const STATUS_META = new Map<
  string,
  { label: string; tone: "success" | "warning" | "danger" | "info" | "neutral" }
>([
  ["published", { label: "Dipublikasikan", tone: "success" }],
  ["verified", { label: "Terverifikasi", tone: "success" }],
  ["approved", { label: "Disetujui", tone: "success" }],
  ["accepted", { label: "Diterima", tone: "success" }],
  ["completed", { label: "Selesai", tone: "success" }],
  ["confirmed", { label: "Terkonfirmasi", tone: "success" }],
  ["paid", { label: "Lunas", tone: "success" }],
  ["free_confirmed", { label: "Gratis · Sah", tone: "success" }],
  ["used", { label: "Sudah Check-in", tone: "success" }],
  ["valid", { label: "Tervalidasi", tone: "success" }],
  ["in_progress", { label: "Aktif Berjalan", tone: "info" }],
  ["under_review", { label: "Sedang Ditinjau", tone: "info" }],
  ["submitted", { label: "Diajukan", tone: "warning" }],
  ["pending_review", { label: "Menunggu Moderasi", tone: "warning" }],
  ["pending", { label: "Menunggu", tone: "warning" }],
  ["awaiting_payment", { label: "Menunggu Pembayaran", tone: "warning" }],
  ["refund_pending", { label: "Menunggu Refund", tone: "warning" }],
  ["review_required", { label: "Perlu Ditinjau", tone: "warning" }],
  ["rejected", { label: "Perlu Revisi", tone: "danger" }],
  ["failed", { label: "Gagal", tone: "danger" }],
  ["cancelled", { label: "Dibatalkan", tone: "danger" }],
  ["expired", { label: "Kedaluwarsa", tone: "neutral" }],
  ["refunded", { label: "Dikembalikan", tone: "neutral" }],
  ["withdrawn", { label: "Mundur", tone: "neutral" }],
  ["archived", { label: "Diarsipkan", tone: "neutral" }],
  ["draft", { label: "Draf", tone: "neutral" }],
]);

export function PartnerStatusBadge({
  status,
  labelOverride,
}: Readonly<{
  status: string;
  labelOverride?: string;
}>) {
  const meta = STATUS_META.get(status) ?? {
    label: labelOverride ?? status,
    tone: "neutral" as const,
  };
  return (
    <span className={cn("partner-badge", `partner-badge-${meta.tone}`)}>
      <span className="partner-badge-dot" aria-hidden="true" />
      {labelOverride ?? meta.label}
    </span>
  );
}

export function PartnerFeedbackBanner({
  tone,
  message,
  onDismiss,
}: Readonly<{
  tone: "success" | "error" | "info";
  message: string;
  onDismiss?: () => void;
}>) {
  const Icon =
    tone === "success" ? CheckCircle2 : tone === "error" ? AlertCircle : Info;

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("partner-banner", `partner-banner-${tone}`)}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <Icon size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p className="min-w-0">{message}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup pemberitahuan"
          className="ui-focus grid size-7 shrink-0 place-items-center rounded-md hover:bg-black/5"
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function PartnerConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Konfirmasi",
  cancelLabel = "Batal",
  tone = "primary",
  busy = false,
  onConfirm,
  onCancel,
}: Readonly<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}>) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="partner-dialog"
      aria-labelledby={titleId}
      aria-describedby={descId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !busy) {
          onCancel();
        }
      }}
    >
      <div className="partner-dialog-body">
        <h2 id={titleId} className="font-display text-lg font-semibold">
          {title}
        </h2>
        <p
          id={descId}
          className="text-sm leading-relaxed text-muted-foreground"
        >
          {description}
        </p>
      </div>
      <div className="partner-dialog-actions">
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="ui-focus partner-btn-secondary partner-btn-sm"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className={cn(
            "ui-focus partner-btn-sm",
            tone === "danger" ? "partner-btn-danger" : "partner-btn-primary",
          )}
        >
          {busy ? "Memproses..." : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}

export function PartnerPagination({
  page,
  totalPages,
  totalItems,
  onPageChange,
}: Readonly<{
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
}>) {
  if (totalPages <= 1) return null;
  return (
    <nav
      aria-label="Navigasi halaman"
      className="flex flex-wrap items-center justify-between gap-3 pt-2"
    >
      <span className="partner-mono text-xs text-muted-foreground">
        Halaman {page} dari {totalPages} · {totalItems} data
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="ui-focus partner-btn-secondary partner-btn-sm"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          Sebelumnya
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="ui-focus partner-btn-secondary partner-btn-sm"
        >
          Berikutnya
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

export function PartnerEmptyPanel({
  icon,
  title,
  description,
  action,
}: Readonly<{
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}>) {
  return (
    <div className="partner-empty-panel">
      {icon && (
        <span className="grid size-11 place-items-center rounded-xl bg-surface-sage text-primary">
          {icon}
        </span>
      )}
      <h3 className="text-sm font-bold text-foreground">{title}</h3>
      <p className="max-w-md text-sm text-muted-foreground">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
