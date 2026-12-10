"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";

export function ServerSubmit({
  children,
  pendingLabel = "Memproses…",
  ...props
}: Pick<ButtonProps, "variant" | "className"> & {
  children: ReactNode;
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button {...props} type="submit" pending={pending}>
      {pending ? pendingLabel : children}
    </Button>
  );
}
