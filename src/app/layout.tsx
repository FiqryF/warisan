import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "../styles/cultural-chat.css";

export const metadata: Metadata = {
  title: "WARISAN",
  description:
    "Ekosistem digital untuk eksplorasi, pembelajaran, regenerasi, dan pelestarian budaya Nusantara.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
