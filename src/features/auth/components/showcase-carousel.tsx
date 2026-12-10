"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState, type ReactNode } from "react";
import { IconButton } from "@/components/ui/button";

type ShowcaseSlide = {
  id: string;
  photo: ReactNode;
  caption: ReactNode;
  credit: ReactNode;
};

export function ShowcaseCarousel({
  slides,
}: Readonly<{
  slides: readonly ShowcaseSlide[];
}>) {
  const [active, setActive] = useState(0);
  const slide = slides[active];
  const move = (step: number) =>
    setActive((index) => (index + step + slides.length) % slides.length);

  return (
    <>
      <div className="auth-photo-mask absolute inset-0 overflow-hidden rounded-t-[1.8rem] bg-primary">
        <div key={slide.id} className="auth-photo-image absolute inset-0">
          {slide.photo}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-linear-to-b from-primary-hover/35 via-transparent via-36% to-[#071e14]"
        />
      </div>
      <div className="auth-photo-caption relative grid gap-2 lg:w-[65%] lg:gap-3">
        <div
          aria-live="polite"
          aria-atomic="true"
          className="grid gap-2 [text-shadow:0_2px_9px_#071e14]"
        >
          {slide.caption}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-white/35 pt-1.5 lg:pt-2.5">
          <p className="text-xs text-white/95 [text-shadow:0_2px_8px_#071e14]">
            {slide.credit}
          </p>
          <fieldset
            aria-label="Kontrol sorotan budaya"
            className="m-0 flex min-w-0 items-center gap-1.5 border-0 p-0"
          >
            <IconButton
              aria-label="Foto sebelumnya"
              onClick={() => move(-1)}
              className="border border-white/60 bg-primary-hover/70 text-white hover:bg-primary focus-visible:outline-white"
            >
              <ArrowLeft aria-hidden="true" size={17} />
            </IconButton>
            <span
              className="px-1 text-xs font-semibold tabular-nums"
              aria-label={`Foto ${active + 1} dari ${slides.length}`}
            >
              {active + 1} / {slides.length}
            </span>
            <IconButton
              aria-label="Foto berikutnya"
              onClick={() => move(1)}
              className="border border-white/60 bg-primary-hover/70 text-white hover:bg-primary focus-visible:outline-white"
            >
              <ArrowRight aria-hidden="true" size={17} />
            </IconButton>
          </fieldset>
        </div>
      </div>
    </>
  );
}
