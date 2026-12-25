import type { ComponentProps } from "react";
import { cn } from "@/lib/utils/cn";
import { Spinner } from "./feedback";

const variants = {
  primary:
    "bg-primary text-primary-foreground hover:bg-primary-hover border border-transparent",
  secondary:
    "bg-secondary text-secondary-foreground hover:bg-border/60 border border-border",
  outline:
    "border border-border bg-card text-foreground hover:border-primary hover:bg-secondary hover:text-primary",
  ghost: "text-primary hover:bg-secondary",
  destructive:
    "bg-destructive text-destructive-foreground hover:bg-destructive/90 border border-transparent",
  link: "text-primary hover:underline underline-offset-4",
};

export type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof variants;
  size?: "default" | "icon";
  pending?: boolean;
};

export function Button({
  className,
  variant = "primary",
  size = "default",
  pending = false,
  disabled,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={cn(
        "ui-focus ui-transition inline-flex shrink-0 items-center justify-center gap-2 rounded-full text-sm font-semibold active:opacity-90 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-disabled disabled:text-disabled-foreground",
        size === "icon" ? "size-11" : "min-h-12 px-5 py-2.5",
        variants[variant],
        className,
      )}
    >
      {pending && <Spinner />}
      {children}
    </button>
  );
}

export function IconButton(
  props: Omit<ButtonProps, "size"> & { "aria-label": string },
) {
  return <Button variant="ghost" {...props} size="icon" />;
}
