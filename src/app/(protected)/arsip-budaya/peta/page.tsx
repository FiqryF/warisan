import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requirePageAccount } from "@/features/auth/server/account";
import { ArchiveContent } from "@/features/exploration/components/archive";
import "@/styles/user-map-page.css";

export const metadata: Metadata = { title: "Peta Budaya | WARISAN" };

export default async function Page({
  searchParams,
}: PageProps<"/arsip-budaya/peta">) {
  await requirePageAccount("user");

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-map-page"
    >
      <header className="user-map-heading">
        <div>
          <h1>Peta Budaya Nusantara</h1>
          <p>Pilih penanda pada peta untuk melihat informasi lokasi budaya.</p>
        </div>
        <Link href="/arsip-budaya" className="ui-focus user-map-back">
          <ArrowLeft size={16} aria-hidden="true" />
          Kembali ke Arsip Budaya
        </Link>
      </header>
      <ArchiveContent
        raw={await searchParams}
        base="/arsip-budaya"
        isMap
        atlas
      />
    </main>
  );
}
