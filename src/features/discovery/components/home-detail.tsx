"use client";

import Link from "next/link";
import { useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { DiscoveryPhoto } from "@/components/shared/discovery-ui";

type DetailProps = {
  title: string;
  description: string;
  meta: string;
  photo?: string;
  href: string;
  action: string;
  className: string;
  children: ReactNode;
};

export function HomeDetail({
  title,
  description,
  meta,
  photo,
  href,
  action,
  className,
  children,
}: DetailProps) {
  const panel = useRef<HTMLDialogElement>(null);
  const label = useId();
  return (
    <>
      <Link
        href={href}
        className={className}
        onClick={(event) => {
          if (
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            !window.matchMedia("(min-width: 64rem)").matches ||
            !panel.current
          )
            return;
          event.preventDefault();
          panel.current.showModal();
        }}
      >
        {children}
      </Link>
      <dialog
        ref={panel}
        aria-labelledby={label}
        className="home-detail"
        onClick={(event) => {
          if (
            event.target === event.currentTarget &&
            event.clientX < event.currentTarget.getBoundingClientRect().left
          )
            event.currentTarget.close();
        }}
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-7 py-4">
          <strong className="text-xs tracking-widest text-[#9a3918] uppercase">
            Detail budaya
          </strong>
          <button
            className="ui-focus grid size-11 cursor-pointer place-items-center rounded-full hover:bg-stone-200"
            aria-label="Tutup detail"
            type="button"
            onClick={() => panel.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <div className="flex flex-1 flex-col gap-5 p-8">
          {photo && (
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl">
              <DiscoveryPhoto src={photo} alt="" sizes="448px" />
            </div>
          )}
          <p className="text-xs font-semibold text-stone-600">{meta}</p>
          <h3 id={label}>{title}</h3>
          <p className="leading-relaxed text-stone-700">{description}</p>
          <Link
            className="home-pill ui-focus mt-auto self-end"
            href={href}
            onClick={() => panel.current?.close()}
          >
            {action}
          </Link>
        </div>
      </dialog>
    </>
  );
}
