"use client";

import Link from "next/link";
import { RefreshCw, ShieldAlert } from "lucide-react";

export default function AdminError({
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
      <div
        role="alert"
        className="admin-panel grid max-w-2xl gap-4 border-[#f3bbb7] bg-[#fffaf9] p-6"
      >
        <div className="flex items-center gap-3 text-[#8f1d18]">
          <ShieldAlert size={22} aria-hidden="true" className="shrink-0" />
          <h1 className="admin-section-title text-[#8f1d18]">
            Halaman administrasi belum dapat dimuat
          </h1>
        </div>
        <p className="text-sm leading-6 text-muted-foreground">
          Data belum dapat dimuat. Coba muat ulang halaman ini atau kembali ke
          ringkasan dasbor.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => reset()}
            className="ui-focus admin-btn-primary"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Muat Ulang
          </button>
          <Link href="/admin" className="ui-focus admin-outline-link">
            Kembali ke Ringkasan
          </Link>
        </div>
      </div>
    </main>
  );
}
