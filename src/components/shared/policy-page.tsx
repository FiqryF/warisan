import Link from "next/link";
import type { ReactNode } from "react";
import { BackButton } from "@/components/ui/back-button";

export function PolicyPage({
  title,
  children,
  related,
}: Readonly<{
  title: string;
  children: ReactNode;
  related: { href: string; label: string };
}>) {
  return (
    <main className="min-h-dvh bg-[var(--bg-canvas)] px-4 py-8 text-[var(--ink-primary)] sm:px-6 sm:py-12">
      <div className="mx-auto mb-4 max-w-3xl">
        <BackButton fallbackHref="/" label="Kembali" />
      </div>
      <article className="mx-auto max-w-3xl rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-10">
        <header className="grid gap-3 border-b border-[var(--border-hairline)] pb-6">
          <Link
            href="/"
            className="ui-focus w-fit rounded-sm font-serif text-lg font-medium tracking-tight text-[var(--accent-forest)]"
          >
            WARISAN
          </Link>
          <h1 className="text-balance font-serif text-3xl font-medium tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            {title}
          </h1>
          <p className="font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
            Versi 1 untuk lingkungan pengembangan
          </p>
        </header>
        <div className="mt-6 space-y-6 text-base leading-7 text-[var(--ink-secondary)] [&_h2]:mb-2 [&_h2]:font-serif [&_h2]:text-xl [&_h2]:font-medium [&_h2]:text-[var(--ink-primary)] [&_li+li]:mt-1 [&_ul]:list-disc [&_ul]:pl-5">
          {children}
        </div>
        <nav
          aria-label="Dokumen dan pendaftaran"
          className="mt-8 flex flex-wrap gap-x-6 border-t border-[var(--border-hairline)] pt-3 text-sm"
        >
          <Link href="/daftar" className="auth-link">
            Ke halaman daftar
          </Link>
          <Link href={related.href} className="auth-link">
            {related.label}
          </Link>
        </nav>
      </article>
    </main>
  );
}
