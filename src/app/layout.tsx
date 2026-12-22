import { cookies } from "next/headers";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SessionMonitor } from "@/features/auth/components/session-monitor";
import "./globals.css";
import "../styles/cultural-chat.css";

export const metadata: Metadata = {
  title: "WARISAN",
  description:
    "Ekosistem digital untuk eksplorasi, pembelajaran, regenerasi, dan pelestarian budaya Nusantara.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id">
      <body>
        {children}
        <SessionMonitor
          hasCookie={(await cookies())
            .getAll()
            .some(({ name }) =>
              /^sb-[a-z0-9]+-auth-token(?:\.\d+)?$/.test(name),
            )}
        />
      </body>
    </html>
  );
}
