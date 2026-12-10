import { Sprout } from "lucide-react";
import localFont from "next/font/local";
import Link from "next/link";
import type { ReactNode } from "react";
import { CulturalShowcase } from "@/features/auth/components/cultural-showcase";

const inter = localFont({
  src: "../../styles/fonts/inter.woff2",
  variable: "--warisan-inter",
  weight: "400 800",
  display: "swap",
});

const jakarta = localFont({
  src: "../../styles/fonts/plus-jakarta-sans.woff2",
  variable: "--warisan-jakarta",
  weight: "400 800",
  display: "swap",
});

export default function AuthenticationLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <div
      className={`${inter.variable} ${jakarta.variable} relative grid min-h-dvh min-w-0 grid-rows-[auto_1fr] bg-card font-body text-foreground antialiased lg:h-dvh lg:min-h-0 lg:grid-cols-[minmax(0,1.18fr)_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:overflow-hidden`}
    >
      <a
        href="#auth-content"
        className="ui-focus sr-only z-40 rounded-lg bg-background px-4 py-3 font-semibold text-primary focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        Langsung ke formulir
      </a>
      <Link
        href="/"
        aria-label="WARISAN, halaman utama"
        className="ui-focus absolute top-4 left-4 z-20 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/50 bg-primary/95 px-3.5 font-display text-sm font-extrabold tracking-[0.08em] text-white focus-visible:outline-white lg:static lg:col-start-2 lg:row-start-1 lg:mt-5 lg:ml-[max(2rem,calc((100%_-_28rem)/2))] lg:justify-self-start lg:border-primary/15 lg:bg-secondary lg:text-primary lg:focus-visible:outline-ring"
      >
        <Sprout
          aria-hidden="true"
          size={19}
          className="text-amber-200 lg:text-primary"
        />
        WARISAN
      </Link>
      {children}
      <div className="auth-photo-side row-start-1 min-w-0 lg:col-start-1 lg:row-span-2 lg:min-h-0">
        <CulturalShowcase />
      </div>
    </div>
  );
}
