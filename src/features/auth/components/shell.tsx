import Link from "next/link";
import type { ReactNode } from "react";

export function AuthShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto grid w-full max-w-xl gap-5 px-4 py-10 text-slate-900">
      <Link className="w-fit underline" href="/">
        WARISAN
      </Link>
      <h1 className="text-2xl font-semibold">{title}</h1>
      {children}
    </main>
  );
}
