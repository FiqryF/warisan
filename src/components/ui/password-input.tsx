"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { IconButton } from "./button";
import { Input } from "./form-controls";

export function PasswordInput({
  className,
  disabled,
  ...props
}: Readonly<Omit<ComponentProps<typeof Input>, "type">>) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        {...props}
        className={[className, "pr-14"].filter(Boolean).join(" ")}
        type={visible ? "text" : "password"}
        disabled={disabled}
      />
      <IconButton
        aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        aria-controls={props.id}
        className="absolute top-1/2 right-1 -translate-y-1/2"
        disabled={disabled}
        onClick={() => setVisible(!visible)}
      >
        {visible ? (
          <EyeOff aria-hidden="true" size={19} />
        ) : (
          <Eye aria-hidden="true" size={19} />
        )}
      </IconButton>
    </div>
  );
}
