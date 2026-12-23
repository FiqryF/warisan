import type { ReactNode } from "react";
import "@/styles/public-landing.css";
import { PublicFooter } from "@/components/navigation/public-navigation";
import { PublicHeader } from "@/components/navigation/public-header";

export default function PublicLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <div className="stitch-page stitch-landing">
      <a
        href="#main-content"
        className="ui-focus sr-only focus:not-sr-only focus:fixed focus:z-[60] focus:rounded-md focus:bg-background focus:p-3"
      >
        Lewati ke konten
      </a>
      <PublicHeader />
      {children}
      <PublicFooter />
    </div>
  );
}
