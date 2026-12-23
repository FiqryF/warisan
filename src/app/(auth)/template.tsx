import type { ReactNode } from "react";

export default function AuthenticationTemplate({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <div className="auth-route-panel relative z-10 min-w-0 bg-card lg:col-start-2 lg:row-start-2 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain">
      {children}
    </div>
  );
}
