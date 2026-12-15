import type { Metadata } from "next";
import { UserFeaturePage } from "@/features/discovery/components/user-feature-page";
import { LandingLanguagePreview } from "@/features/learning/components/landing-language-preview";

export const metadata: Metadata = {
  title: "Pembelajaran Bahasa Daerah | WARISAN",
};

export default function Page() {
  return (
    <UserFeaturePage
      title="Pembelajaran Bahasa Daerah"
      description="Coba kartu kosakata dan kuis singkat. Pratinjau berjalan lokal tanpa menyimpan progres."
    >
      <section
        className="user-language-page"
        aria-label="Pratinjau latihan bahasa"
      >
        <LandingLanguagePreview heading={<h2>Latihan kosakata</h2>} />
      </section>
    </UserFeaturePage>
  );
}
