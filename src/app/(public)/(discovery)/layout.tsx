import type { ReactNode } from "react";
import {
  PublicFooter,
  PublicNavigation,
} from "@/components/navigation/public-navigation";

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
      <PublicNavigation />
      {children}
      <PublicFooter />
    </div>
  );
}
