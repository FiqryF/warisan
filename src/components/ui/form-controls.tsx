import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

const control =
  "ui-focus ui-transition w-full border border-input bg-surface-warm px-4 text-base text-foreground placeholder:text-muted-foreground focus:bg-background disabled:bg-disabled disabled:text-disabled-foreground aria-invalid:border-destructive";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      {...props}
      className={cn(control, "min-h-12 rounded-full py-2", className)}
    />
  );
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      {...props}
      className={cn(control, "min-h-24 rounded-lg py-3", className)}
    />
  );
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      {...props}
      className={cn(control, "min-h-12 rounded-full py-2", className)}
    />
  );
}

export function Label({
  className,
  htmlFor,
  ...props
}: Readonly<ComponentProps<"label"> & { htmlFor: string }>) {
  return (
    <label
      {...props}
      htmlFor={htmlFor}
      className={cn("text-sm leading-5 font-semibold", className)}
    />
  );
}

export function Checkbox({
  className,
  ...props
}: Readonly<Omit<ComponentProps<"input">, "type">>) {
  return (
    <input
      {...props}
      type="checkbox"
      className={cn("ui-focus size-5 shrink-0 accent-primary", className)}
    />
  );
}

export function CheckboxField({
  children,
  labelClassName,
  ...props
}: Readonly<
  Omit<ComponentProps<typeof Checkbox>, "children"> & {
    children: ReactNode;
    labelClassName?: string;
  }
>) {
  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer items-start gap-3 rounded-md py-2 text-sm leading-5",
        labelClassName,
      )}
    >
      <Checkbox {...props} />
      <span>{children}</span>
    </label>
  );
}

type RadioOption = { value: string; label: string };

export function RadioGroup({
  name,
  legend,
  options,
  defaultValue,
  required,
}: Readonly<{
  name: string;
  legend: string;
  options: readonly RadioOption[];
  defaultValue?: string;
  required?: boolean;
}>) {
  return (
    <fieldset className="grid gap-2">
      <legend className="text-sm font-semibold">{legend}</legend>
      {options.map(({ value, label }) => (
        <label
          key={value}
          className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"
        >
          <input
            className="ui-focus size-5 accent-primary"
            type="radio"
            name={name}
            value={value}
            defaultChecked={value === defaultValue}
            required={required}
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

export function FormHelper({
  id,
  children,
  className,
}: Readonly<{
  id: string;
  children: ReactNode;
  className?: string;
}>) {
  return (
    <p id={id} className={cn("text-helper", className)}>
      {children}
    </p>
  );
}

export function FormError({
  id,
  children,
}: Readonly<{
  id?: string;
  children: ReactNode;
}>) {
  return (
    <p id={id} className="text-sm font-medium text-destructive" role="alert">
      {children}
    </p>
  );
}

export function FormField({
  id,
  label,
  hint,
  error,
  hideLabel = false,
  hintOnFocus = false,
  children,
}: Readonly<{
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  hideLabel?: boolean;
  hintOnFocus?: boolean;
  children: ReactNode;
}>) {
  return (
    <div className="group/field grid min-w-0 gap-1.5">
      <Label htmlFor={id} className={hideLabel ? "sr-only" : undefined}>
        {label}
      </Label>
      {children}
      {error ? (
        <FormError id={id + "-error"}>{error}</FormError>
      ) : (
        hint && (
          <FormHelper
            id={id + "-help"}
            className={
              hintOnFocus
                ? "sr-only group-focus-within/field:not-sr-only"
                : undefined
            }
          >
            {hint}
          </FormHelper>
        )
      )}
    </div>
  );
}
