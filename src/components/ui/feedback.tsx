import {
  CircleAlert,
  CircleCheck,
  Info,
  LoaderCircle,
  TriangleAlert,
} from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

const tones = {
  info: { icon: Info, colors: "border-info/25 bg-surface-sage text-info" },
  success: {
    icon: CircleCheck,
    colors: "border-success/25 bg-secondary text-success",
  },
  warning: {
    icon: TriangleAlert,
    colors: "border-warning/35 bg-accent-container text-foreground",
  },
  error: {
    icon: CircleAlert,
    colors: "border-destructive/30 bg-destructive/5 text-destructive",
  },
};

const alertStyle =
  "flex items-start gap-3 rounded-lg border px-4 py-3 text-sm leading-6";

export function Alert({
  tone = "info",
  className,
  children,
  ...props
}: ComponentProps<"div"> & { tone?: keyof typeof tones }) {
  const { icon: Icon, colors } = tones[tone];
  return (
    <div {...props} className={cn(alertStyle, colors, className)}>
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function StatusAlert({
  message,
  tone = "info",
}: Readonly<{ message?: string; tone?: keyof typeof tones }>) {
  const { icon: Icon, colors } = tones[tone];
  return (
    <output
      aria-atomic="true"
      className={message ? cn(alertStyle, colors) : "sr-only"}
    >
      {message && (
        <>
          <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <span className="min-w-0">{message}</span>
        </>
      )}
    </output>
  );
}

export function Spinner() {
  return (
    <LoaderCircle
      className="size-4 shrink-0 motion-safe:animate-spin"
      aria-hidden="true"
    />
  );
}

export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      {...props}
      aria-hidden="true"
      className={cn(
        "rounded-md bg-[var(--bg-subtle)] motion-safe:animate-pulse",
        className,
      )}
    />
  );
}

export function EmptyState({
  title,
  children,
}: Readonly<{
  title: string;
  children?: ReactNode;
}>) {
  return (
    <div className="grid gap-2 rounded-lg border border-border bg-card p-6 text-center">
      <h2 className="text-small-heading text-foreground">{title}</h2>
      {children}
    </div>
  );
}

export function ErrorState({
  title,
  children,
}: Readonly<{
  title: string;
  children?: ReactNode;
}>) {
  return (
    <Alert tone="error">
      <h2 className="text-small-heading">{title}</h2>
      {children}
    </Alert>
  );
}
