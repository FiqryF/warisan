import Image from "next/image";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils/cn";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      {...props}
      className={cn(
        "rounded-xl border border-border bg-card p-5 text-card-foreground",
        className,
      )}
    />
  );
}

export function Badge({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      {...props}
      className={cn(
        "inline-flex w-fit items-center rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground",
        className,
      )}
    />
  );
}

export function Avatar({
  src,
  alt,
  fallback,
}: Readonly<{
  src?: string;
  alt: string;
  fallback: string;
}>) {
  return src ? (
    <Image
      src={src}
      alt={alt}
      width={40}
      height={40}
      className="size-10 rounded-full object-cover"
    />
  ) : (
    <span
      className="inline-grid size-10 place-items-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground"
      role="img"
      aria-label={alt}
    >
      {fallback}
    </span>
  );
}

export function Separator({ label }: Readonly<{ label?: string }>) {
  if (!label) return <hr className="border-border" />;
  return (
    <div className="flex items-center gap-3 text-sm text-muted-foreground">
      <hr aria-hidden="true" className="flex-1 border-border" />
      {label}
      <hr aria-hidden="true" className="flex-1 border-border" />
    </div>
  );
}
