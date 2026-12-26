import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function AuthShell({
  title,
  description,
  backHref,
  backLabel = "Kembali ke halaman utama",
  children,
}: Readonly<{
  title: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  children: ReactNode;
}>) {
  return (
    <main
      id="auth-content"
      tabIndex={-1}
      className="flex min-w-0 flex-col px-5 py-8 sm:px-8 lg:min-h-full lg:justify-center lg:py-10"
    >
      {backHref && (
        <Link
          href={backHref}
          aria-label={backLabel}
          title={backLabel}
          className="ui-focus fixed right-4 top-4 z-30 inline-grid size-11 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--background)]/95 text-[var(--primary)] shadow-[0_4px_14px_rgb(13_32_23/0.16)] transition-colors duration-150 ease-out hover:border-[var(--primary)] hover:bg-[var(--secondary)] lg:left-6 lg:right-auto lg:top-6"
        >
          <ArrowLeft size={18} aria-hidden="true" />
        </Link>
      )}
      <div className="auth-content mx-auto grid w-full max-w-[28rem] gap-4">
        <header className="auth-heading grid gap-2 border-b border-border pb-4">
          <h1 className="text-balance">{title}</h1>
          {description && (
            <p className="text-base leading-6 text-muted-foreground">
              {description}
            </p>
          )}
        </header>
        {children}
      </div>
    </main>
  );
}
