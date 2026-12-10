import type { ReactNode } from "react";

export default function AuthenticationTemplate({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <div className="auth-route-panel relative z-10 -mt-5 min-w-0 rounded-t-[1.8rem] bg-card lg:col-start-2 lg:row-start-2 lg:mt-0 lg:min-h-0 lg:overflow-y-auto lg:rounded-none lg:overscroll-contain">
      {children}
    </div>
  );
}
