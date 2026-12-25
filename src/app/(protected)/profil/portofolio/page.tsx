import type { Metadata } from "next";
import Link from "next/link";
import { BackButton } from "@/components/ui/back-button";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { PortfolioWorkspace } from "@/features/portfolio/components/portfolio-workspace";
import { readPersonalPortfolio } from "@/features/portfolio/server/catalogue";

export const metadata: Metadata = {
  title: "Portofolio Keterampilan Budaya | WARISAN",
  description:
    "Kelola karya budaya mandiri, keterampilan tervalidasi mentor Program Regenerasi, pencapaian belajar bahasa daerah, partisipasi workshop, dan privasi portofolio.",
};

export default async function PersonalPortfolioPage() {
  const { profile } = await requirePageAccount("user");
  const client = await createRequestSupabaseClient();
  const result = await readPersonalPortfolio(client, profile.id);

  if (!result.ok) {
    return (
      <main id="main-content" tabIndex={-1} className="user-content grid gap-4">
        <div>
          <BackButton fallbackHref="/profil" label="Kembali" />
        </div>
        <h1 className="font-serif text-2xl font-medium text-foreground">
          Portofolio Keterampilan Budaya
        </h1>
        <p role="alert" className="text-sm text-destructive">
          {result.message}
        </p>
        <Link
          href="/profil"
          className="ui-focus text-sm font-semibold underline"
        >
          Kembali ke Profil
        </Link>
      </main>
    );
  }

  return (
    <main id="main-content" tabIndex={-1} className="user-content grid gap-6">
      <div>
        <BackButton fallbackHref="/profil" label="Kembali" />
      </div>
      <PortfolioWorkspace initialPortfolio={result.data} />
    </main>
  );
}
