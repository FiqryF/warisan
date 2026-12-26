"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function PartnerError({
  reset,
}: Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
}>) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div className="partner-empty-panel mx-auto max-w-lg">
        <span className="grid size-12 place-items-center rounded-full bg-[#fdf2f0] text-[#9e2a1b]">
          <AlertTriangle size={22} aria-hidden="true" />
        </span>
        <h1 className="text-xl font-semibold text-foreground">
          Halaman mitra gagal dimuat
        </h1>
        <p className="text-sm text-muted-foreground">
          Terjadi kendala sementara saat mengambil data dari server. Coba muat
          ulang atau kembali ke Ringkasan Mitra.
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={reset}
            className="ui-focus partner-btn-primary partner-btn-sm"
          >
            <RotateCcw size={14} aria-hidden="true" />
            Muat Ulang
          </button>
          <Link
            href="/mitra"
            className="ui-focus partner-btn-secondary partner-btn-sm"
          >
            Kembali ke Ringkasan
          </Link>
        </div>
      </div>
    </main>
  );
}
