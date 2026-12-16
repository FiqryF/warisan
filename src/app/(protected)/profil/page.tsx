import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { AccountPage } from "@/features/auth/components/account-page";
import { requirePageAccount } from "@/features/auth/server/account";
import { DiscoveryLink } from "@/components/shared/discovery-ui";
import { userRoutes } from "@/config/user-navigation";
import { readUserPortfolioPreview } from "@/features/portfolio/server/catalogue";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Profil | WARISAN" };

export default async function Page() {
  const { email, profile } = await requirePageAccount();
  if (profile.role !== "user") return <AccountPage title="Halaman User" />;
  const client = await createRequestSupabaseClient();
  const portfolio = await readUserPortfolioPreview(client, profile.id).catch(
    () => null,
  );
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <header className="user-feature-heading">
        <h1 className="stitch-display">Profil</h1>
        <p className="stitch-intro">Informasi akun WARISAN kamu.</p>
      </header>
      <dl className="user-profile-data">
        <div>
          <dt>Nama</dt>
          <dd>{profile.full_name}</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{email}</dd>
        </div>
        <div>
          <dt>Peran</dt>
          <dd>{profile.role}</dd>
        </div>
        <div>
          <dt>Status akun</dt>
          <dd>{profile.account_status}</dd>
        </div>
        {portfolio && (
          <div>
            <dt>Portofolio Keterampilan</dt>
            <dd>
              {portfolio.visibility === "public" ? "Publik" : "Privat"} ·{" "}
              {portfolio.stats.verified_skills_count} keterampilan tervalidasi ·{" "}
              {portfolio.stats.cultural_works_count} karya budaya ·{" "}
              {portfolio.stats.attended_workshops_count} workshop dihadiri
            </dd>
          </div>
        )}
      </dl>
      <div className="user-feature-actions">
        <DiscoveryLink href={userRoutes.portofolio.href} variant="outline">
          Portofolio Keterampilan
        </DiscoveryLink>
        <DiscoveryLink href={userRoutes.tersimpan.href} variant="text">
          Tersimpan
        </DiscoveryLink>
      </div>
    </main>
  );
}
