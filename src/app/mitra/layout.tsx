import type { ReactNode } from "react";
import { requirePageAccount } from "@/features/auth/server/account";

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requirePageAccount("partner");
  return children;
}
