"use client";

import { useSyncExternalStore } from "react";

function subscribe(listener: () => void) {
  globalThis.addEventListener("scroll", listener, { passive: true });
  globalThis.addEventListener("resize", listener);
  return () => {
    globalThis.removeEventListener("scroll", listener);
    globalThis.removeEventListener("resize", listener);
  };
}

function readSolid() {
  const hero = document.querySelector(".stitch-hero");
  return Boolean(hero && hero.getBoundingClientRect().bottom <= 116);
}

export function useHeroHeaderSolid() {
  return useSyncExternalStore(subscribe, readSolid, () => false);
}
