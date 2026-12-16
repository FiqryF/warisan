import type { Metadata } from "next";
import Link from "next/link";
import { requirePageAccount } from "@/features/auth/server/account";
import { PartnerWorkshopCheckinBoard } from "@/features/experiences/components/partner-workshop-checkin";
import { listPartnerWorkshopSessions } from "@/features/experiences/server/catalogue";

export const metadata: Metadata = {
  title: "Check-in Workshop Mitra | WARISAN",
};

export default async function PartnerWorkshopCheckinPage() {
  const { profile } = await requirePageAccount("partner");
  const sessions = await listPartnerWorkshopSessions(profile.id);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="stitch-display text-2xl font-extrabold text-primary">
            Check-in Kehadiran Workshop Budaya
          </h1>
          <p className="text-sm text-muted-foreground">
            Validasi QR e-tiket atau kode tiket manual peserta untuk sesi
            workshop milik Mitra Budaya terverifikasi.
          </p>
        </div>
        <Link
          href="/mitra"
          className="ui-focus text-sm font-semibold text-primary underline"
        >
          Kembali ke Halaman Mitra
        </Link>
      </header>

      <PartnerWorkshopCheckinBoard initialSessions={sessions} />
    </main>
  );
}
