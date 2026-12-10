import type { Metadata } from "next";
import { requirePageAccount } from "@/features/auth/server/account";
import { DiscoveryHero, DiscoveryLink } from "@/components/shared/discovery-ui";
import {
  AssistantSection,
  EditorialDiscovery,
  LearningSection,
  MapSection,
  RegenerationSection,
  WorkshopSection,
} from "@/components/shared/cultural-previews";
import { PreviewSearch } from "@/components/navigation/user-navigation";

export const metadata: Metadata = { title: "Beranda | WARISAN" };

const starts = [
  {
    tag: "Arsip Budaya",
    title: "Jelajahi Peta Nusantara",
    text: "Temukan kesenian dan tradisi dari daerah yang ingin kamu pelajari.",
    href: "#arsip",
    action: "Buka Peta Budaya",
  },
  {
    tag: "Pembelajaran",
    title: "Pilih Bahasa Pertamamu",
    text: "Mulai dari sapaan sehari-hari dalam Bahasa Sunda atau Jawa.",
    href: "#belajar",
    action: "Mulai Belajar",
  },
  {
    tag: "Workshop Budaya",
    title: "Jelajahi Workshop",
    text: "Kenali contoh kegiatan budaya dari komunitas lokal.",
    href: "#workshop",
    action: "Lihat Workshop",
  },
] as const;

export default async function UserHomepage() {
  const { profile } = await requirePageAccount("user");
  const name = profile.full_name.trim();
  return (
    <main id="main-content" tabIndex={-1} className="stitch-dashboard">
      <DiscoveryHero user />
      <div className="user-content">
        <header aria-label="Sapaan pengguna" className="user-welcome">
          <h2 className="stitch-heading">
            {name ? "Halo, " + name + "!" : "Halo, Pelestari!"}
          </h2>
          <p>Budaya apa yang ingin kamu kenali hari ini?</p>
          <div className="lg:hidden">
            <PreviewSearch />
          </div>
        </header>
        <section id="aktivitas" className="stitch-activity">
          <div className="stitch-heading-group">
            <h2 className="stitch-heading">Lanjutkan Perjalananmu</h2>
            <p className="stitch-intro">
              Riwayat belajar, program, dan workshop belum tersedia di beranda.
            </p>
          </div>
          <div className="stitch-activity-cards">
            {starts.map(({ tag, title, text, href, action }) => (
              <article key={title}>
                <p className="stitch-eyebrow">{tag}</p>
                <h3>{title}</h3>
                <p className="stitch-intro">{text}</p>
                <DiscoveryLink href={href} variant="text">
                  {action}
                </DiscoveryLink>
              </article>
            ))}
          </div>
        </section>
        <MapSection user />
        <div className="hidden lg:block">
          <EditorialDiscovery />
        </div>
        <RegenerationSection user />
        <WorkshopSection user />
        <div className="stitch-dashboard-learning">
          <LearningSection user />
          <AssistantSection user />
        </div>
      </div>
    </main>
  );
}
