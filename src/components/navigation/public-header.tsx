"use client";

import type { ReactNode } from "react";
import { useHeroHeaderSolid } from "./use-hero-header-solid";

export function PublicHeader({ children }: Readonly<{ children: ReactNode }>) {
  const solid = useHeroHeaderSolid();
  return (
    <header className="stitch-public-header" data-solid={solid}>
      {children}
    </header>
  );
}
