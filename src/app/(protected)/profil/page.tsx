import type { Metadata } from "next";
import { BackButton } from "@/components/ui/back-button";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { AccountPage } from "@/features/auth/components/account-page";
import { requirePageAccount } from "@/features/auth/server/account";
import { readUserProfileOverview } from "@/features/profile/server/service";
import { readOwnPartnerApplication } from "@/features/partners/server/service";
import { ProfileWorkspace } from "@/features/profile/components/profile-workspace";

export const metadata: Metadata = { title: "Profil Saya | WARISAN" };

export default async function Page() {
  const { email, profile } = await requirePageAccount();
  if (profile.role !== "user") return <AccountPage title="Halaman User" />;

  const client = await createRequestSupabaseClient();
  const [overview, partnerApp] = await Promise.all([
    readUserProfileOverview(
      client,
      profile.id,
      profile.avatar_path,
      profile.privacy_settings,
    ),
    readOwnPartnerApplication(profile.id).catch(() => undefined),
  ]);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div>
        <BackButton fallbackHref="/beranda" label="Kembali" />
      </div>
      <header className="user-feature-heading">
        <h1 className="stitch-display">Profil</h1>
        <p className="stitch-intro">
          Kelola informasi akun, foto profil, ringkasan aktivitas, privasi
          portofolio, dan pengajuan Mitra Budaya WARISAN.
        </p>
      </header>

      <ProfileWorkspace
        email={email}
        profile={profile}
        overview={overview}
        initialPartnerApplication={partnerApp}
      />
    </main>
  );
}
