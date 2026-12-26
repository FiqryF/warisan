"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function AdminConfirmDialog({
  open,
  onClose,
  title,
  description,
  tone = "default",
  children,
}: Readonly<{
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  tone?: "default" | "warning" | "danger";
  children: ReactNode;
}>) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={ref}
      className={cn("admin-dialog", tone === "danger" && "admin-dialog-danger")}
      aria-labelledby="admin-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="admin-dialog-header">
        <div className="grid gap-1">
          <h2 id="admin-dialog-title" className="admin-dialog-title">
            {title}
          </h2>
          {description && (
            <p className="text-xs leading-5 text-[#57524a]">{description}</p>
          )}
        </div>
        <button
          type="button"
          className="ui-focus admin-icon-button shrink-0"
          aria-label="Tutup dialog"
          onClick={onClose}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="admin-dialog-body">{children}</div>
    </dialog>
  );
}

export function AdminFeedbackBanner({
  error,
  notice,
  onDismissError,
  onDismissNotice,
}: Readonly<{
  error?: string | null;
  notice?: string | null;
  onDismissError?: () => void;
  onDismissNotice?: () => void;
}>) {
  if (!error && !notice) return null;
  return (
    <div className="grid gap-2">
      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-lg border border-[#f3bbb7] bg-[#fdeceb] px-4 py-3 text-sm font-medium text-[#8f1d18]"
        >
          <span>{error}</span>
          {onDismissError && (
            <button
              type="button"
              onClick={onDismissError}
              aria-label="Tutup pesan kesalahan"
              className="ui-focus rounded p-0.5 text-[#8f1d18] hover:bg-black/5"
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
      {notice && (
        <output className="flex items-start justify-between gap-3 rounded-lg border border-[#b7dec8] bg-[#e6f4ec] px-4 py-3 text-sm font-medium text-[#134d32]">
          <span className="flex items-start gap-2">
            <CheckCircle2
              size={16}
              aria-hidden="true"
              className="mt-0.5 shrink-0"
            />
            <span>{notice}</span>
          </span>
          {onDismissNotice && (
            <button
              type="button"
              onClick={onDismissNotice}
              aria-label="Tutup notifikasi berhasil"
              className="ui-focus rounded p-0.5 text-[#134d32] hover:bg-black/5"
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </output>
      )}
    </div>
  );
}

export type SortDirection = "asc" | "desc";

export function ariaSortValue(
  active: boolean,
  direction: SortDirection,
): "ascending" | "descending" | "none" {
  if (!active) return "none";
  return direction === "asc" ? "ascending" : "descending";
}

export function AdminSortButton({
  label,
  active,
  direction,
  onClick,
}: Readonly<{
  label: string;
  active: boolean;
  direction: SortDirection;
  onClick: () => void;
}>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="ui-focus admin-sort-btn rounded px-1 py-0.5"
    >
      <span>{label}</span>
      {active ? (
        direction === "asc" ? (
          <ArrowUp size={13} aria-hidden="true" />
        ) : (
          <ArrowDown size={13} aria-hidden="true" />
        )
      ) : (
        <ArrowUpDown size={13} className="opacity-50" aria-hidden="true" />
      )}
    </button>
  );
}

export function AdminPagination({
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  itemLabel = "data",
}: Readonly<{
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
  itemLabel?: string;
}>) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(total, safePage * pageSize);

  return (
    <nav aria-label="Paginasi tabel" className="admin-pagination">
      <div className="flex flex-wrap items-center gap-3">
        <span className="stitch-mono">
          Menampilkan <strong>{start}</strong>–<strong>{end}</strong> dari{" "}
          <strong>{total}</strong> {itemLabel}
        </span>
        <label className="inline-flex items-center gap-2">
          <span>Baris:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(1);
            }}
            className="ui-focus min-h-8 rounded-md border border-border-strong bg-background px-2 text-xs text-foreground"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </label>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="ui-focus admin-outline-link min-h-8 px-2.5 text-xs"
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          <span>Sebelumnya</span>
        </button>
        <span className="stitch-mono px-1 text-xs font-semibold text-primary">
          {safePage} / {totalPages}
        </span>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="ui-focus admin-outline-link min-h-8 px-2.5 text-xs"
          aria-label="Halaman berikutnya"
        >
          <span>Berikutnya</span>
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
