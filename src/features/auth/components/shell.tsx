import type { ReactNode } from "react";

export function AuthShell({
  title,
  description,
  children,
}: Readonly<{
  title: string;
  description?: string;
  children: ReactNode;
}>) {
  return (
    <main
      id="auth-content"
      tabIndex={-1}
      className="flex min-w-0 flex-col px-5 py-8 sm:px-8 lg:min-h-full lg:justify-center lg:py-10"
    >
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
