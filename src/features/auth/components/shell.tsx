import type { ReactNode } from "react";

export function AuthShell({
  title,
  description,
  centered = false,
  children,
}: Readonly<{
  title: string;
  description?: string;
  centered?: boolean;
  children: ReactNode;
}>) {
  return (
    <main
      id="auth-content"
      tabIndex={-1}
      className={`flex min-w-0 flex-col py-6 sm:px-8 lg:min-h-full lg:justify-center lg:px-8 ${centered ? "px-3" : "px-5"}`}
    >
      <div
        className={`auth-content mx-auto grid w-full ${centered ? "max-w-[23.5rem] gap-4 lg:max-w-[26rem]" : "max-w-[28rem] gap-3"}`}
      >
        <header className={`grid gap-1.5 ${centered ? "text-center" : ""}`}>
          <h1
            className={`text-balance font-display leading-tight font-extrabold tracking-[-0.04em] ${centered ? "text-[2.35rem] text-foreground" : "text-[1.75rem] text-primary lg:text-[2.55rem]"}`}
          >
            {title}
          </h1>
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
