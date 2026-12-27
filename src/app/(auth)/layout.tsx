import type { ReactNode } from "react";
import { DiscoveryBrand } from "@/components/shared/discovery-ui";
import { CulturalShowcase } from "@/features/auth/components/cultural-showcase";
import "@/styles/auth-pages.css";

export default function AuthenticationLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <div className="auth-pages relative grid min-h-dvh min-w-0 grid-rows-[auto_1fr] bg-card text-foreground antialiased lg:h-dvh lg:min-h-0 lg:grid-cols-[minmax(0,1.18fr)_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:overflow-hidden">
      <a
        href="#auth-content"
        className="ui-focus sr-only z-40 rounded-lg bg-background px-4 py-3 font-semibold text-primary focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        Langsung ke formulir
      </a>
      <div className="auth-brand absolute top-4 left-5 z-20 lg:static lg:col-start-2 lg:row-start-1 lg:mt-6 lg:ml-[max(2rem,calc((100%_-_28rem)/2))] lg:justify-self-start">
        <DiscoveryBrand
          variant="full"
          responsiveAuth
          ariaLabel="WARISAN, halaman utama"
        />
      </div>
      {children}
      <div className="auth-photo-side row-start-1 min-w-0 lg:col-start-1 lg:row-span-2 lg:min-h-0">
        <CulturalShowcase />
      </div>
    </div>
  );
}
