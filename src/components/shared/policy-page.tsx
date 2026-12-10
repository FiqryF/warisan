import Link from "next/link";
import type { ReactNode } from "react";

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
    <main className="min-h-dvh bg-surface-warm px-4 py-8 text-foreground sm:px-6 sm:py-12">
      <article className="mx-auto max-w-3xl rounded-2xl border border-border bg-card p-6 sm:p-10">
        <header className="grid gap-3 border-b border-border pb-6">
          <Link
            href="/"
            className="ui-focus w-fit rounded-sm font-extrabold tracking-wider text-primary"
          >
            WARISAN
          </Link>
          <h1 className="text-balance text-3xl font-extrabold tracking-tight text-primary sm:text-4xl">
            {title}
          </h1>
          <p className="text-sm text-muted-foreground">
            Versi 1 untuk lingkungan pengembangan
          </p>
        </header>
        <div className="mt-6 space-y-6 text-base leading-7 text-muted-foreground [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-foreground [&_li+li]:mt-1 [&_ul]:list-disc [&_ul]:pl-5">
          {children}
        </div>
        <nav
          aria-label="Dokumen dan pendaftaran"
          className="mt-8 flex flex-wrap gap-x-6 border-t border-border pt-3 text-sm"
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
