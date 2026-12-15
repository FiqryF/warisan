import type { ReactNode } from "react";
import { requirePageAccount } from "@/features/auth/server/account";

export async function UserFeaturePage({
  title,
  description,
  children,
}: Readonly<{
  title: string;
  description: string;
  children: ReactNode;
}>) {
  await requirePageAccount("user");
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <header className="user-feature-heading">
        <h1 className="stitch-display">{title}</h1>
        <p className="stitch-intro">{description}</p>
      </header>
      {children}
    </main>
  );
}
