import type { Metadata } from "next";
import { BackButton } from "@/components/ui/back-button";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { AccountPage } from "@/features/auth/components/account-page";
import { requirePageAccount } from "@/features/auth/server/account";
import { readUserProfileOverview } from "@/features/profile/server/service";
import { ProfileWorkspace } from "@/features/profile/components/profile-workspace";

export const metadata: Metadata = { title: "Profil Saya | WARISAN" };

export default async function Page() {
  const { email, profile } = await requirePageAccount();
  if (profile.role !== "user") return <AccountPage title="Halaman User" />;

  const client = await createRequestSupabaseClient();
  const overview = await readUserProfileOverview(
    client,
    profile.id,
    profile.avatar_path,
    profile.privacy_settings,
  );

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <BackButton fallbackHref="/beranda" label="Kembali" />
      <header className="user-feature-heading grid gap-2">
        <p className="user-editorial-eyebrow">Akun Pengguna WARISAN</p>
        <h1 className="stitch-display">Profil</h1>
        <p className="stitch-intro max-w-2xl">
          Kelola identitas akun, foto profil, ringkasan aktivitas, dan keamanan
          sesi WARISAN Anda.
        </p>
      </header>

      <ProfileWorkspace email={email} profile={profile} overview={overview} />
    </main>
  );
}
