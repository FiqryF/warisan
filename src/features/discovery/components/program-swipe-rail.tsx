"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

interface ProgramSwipeRailProps {
  readonly itemCount: number;
  readonly children: ReactNode;
}

export function ProgramSwipeRail({
  itemCount,
  children,
}: ProgramSwipeRailProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(itemCount > 3);
  const [scrollRatio, setScrollRatio] = useState(0);

  const updateScrollState = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
    setCanPrev(rail.scrollLeft > 4);
    setCanNext(rail.scrollLeft < maxScroll - 4);
    setScrollRatio(maxScroll > 0 ? rail.scrollLeft / maxScroll : 0);
  }, []);

  useEffect(() => {
    if (itemCount <= 3) return;
    const rail = railRef.current;
    if (!rail) return;

    updateScrollState();
    rail.addEventListener("scroll", updateScrollState, { passive: true });
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(updateScrollState);
    observer?.observe(rail);

    return () => {
      rail.removeEventListener("scroll", updateScrollState);
      observer?.disconnect();
    };
  }, [itemCount, updateScrollState]);

  const scrollByCard = useCallback((direction: -1 | 1) => {
    const rail = railRef.current;
    if (!rail) return;
    const firstCard = rail.firstElementChild as HTMLElement | null;
    const gap = 24;
    const step = firstCard
      ? firstCard.getBoundingClientRect().width + gap
      : rail.clientWidth * 0.85;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    rail.scrollBy({
      left: direction * step,
      behavior: reduced ? "auto" : "smooth",
    });
  }, []);

  if (itemCount <= 3) {
    return <div className="home-programs-grid">{children}</div>;
  }

  const thumbWidth = Math.max(25, Math.min(100, (3 / itemCount) * 100));
  const thumbOffset = scrollRatio * (100 - thumbWidth);

  return (
    <div className="home-programs-carousel">
      <div className="home-programs-controls">
        <p className="home-programs-hint">
          Geser untuk melihat program lainnya{" "}
          <span className="stitch-mono tabular-nums">
            · {itemCount} program
          </span>
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="home-programs-nav ui-focus"
            aria-label="Program sebelumnya"
            disabled={!canPrev}
            onClick={() => scrollByCard(-1)}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="home-programs-nav ui-focus"
            aria-label="Program berikutnya"
            disabled={!canNext}
            onClick={() => scrollByCard(1)}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={railRef}
        className="home-programs-rail"
        role="region"
        aria-roledescription="carousel"
        aria-label="Daftar Program Regenerasi"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") {
            event.preventDefault();
            scrollByCard(1);
          } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            scrollByCard(-1);
          }
        }}
      >
        {children}
      </div>

      <div className="home-programs-progress" aria-hidden="true">
        <span
          className="home-programs-progress-bar"
          style={{
            width: `${thumbWidth}%`,
            transform: `translateX(${(thumbOffset / thumbWidth) * 100}%)`,
          }}
        />
      </div>
    </div>
  );
}
