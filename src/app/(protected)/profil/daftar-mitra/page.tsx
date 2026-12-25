import type { Metadata } from "next";
import { BackButton } from "@/components/ui/back-button";
import { requirePageAccount } from "@/features/auth/server/account";
import { readOwnPartnerApplication } from "@/features/partners/server/service";
import { PartnerApplicationWorkspace } from "@/features/partners/components/partner-application-workspace";

export const metadata: Metadata = {
  title: "Daftar Mitra Budaya | WARISAN",
  description:
    "Ajukan pendaftaran sebagai Mitra Budaya terverifikasi untuk menyelenggarakan Workshop dan Program Regenerasi di WARISAN.",
};

export default async function DaftarMitraPage() {
  const { profile } = await requirePageAccount("user");
  const partnerApp = await readOwnPartnerApplication(profile.id).catch(
    () => undefined,
  );

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <BackButton fallbackHref="/profil" label="Kembali" />

      <header className="user-feature-heading grid gap-2">
        <p className="user-editorial-eyebrow">Kemitraan Budaya WARISAN</p>
        <h1 className="stitch-display">Daftar Mitra Budaya</h1>
        <p className="stitch-intro max-w-2xl">
          Bergabung sebagai sanggar, komunitas, mentor, atau praktisi budaya
          terverifikasi untuk menyelenggarakan Workshop dan Program Regenerasi
          Nusantara.
        </p>
      </header>

      <PartnerApplicationWorkspace initialPartnerApplication={partnerApp} />
    </main>
  );
}
