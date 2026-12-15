import type { Metadata } from "next";
import { readCulturePreview } from "@/features/exploration/server/preview";
import { requirePageAccount } from "@/features/auth/server/account";
import {
  DiscoveryIcon,
  DiscoveryLink,
  DiscoveryPhoto,
} from "@/components/shared/discovery-ui";
import { userRoutes } from "@/config/user-navigation";
import {
  regenerationPreview,
  UserArchivePreview,
  UserCultureMap,
  UserWorkshopList,
} from "@/features/discovery/components/user-discovery-previews";

export const metadata: Metadata = { title: "Beranda | WARISAN" };

export default async function UserHomepage() {
  const { profile } = await requirePageAccount("user");
  const name = profile.full_name.trim();
  const { locations, unavailable } = await readCulturePreview("/arsip-budaya");
  const featured = locations[0];
  return (
    <main id="main-content" tabIndex={-1} className="user-content user-home">
      <header className="user-welcome">
        <h1 className="stitch-display">
          {name ? "Halo, " + name + "!" : "Halo, Pelestari!"}
        </h1>
        <p>Budaya apa yang ingin kamu kenali hari ini?</p>
      </header>
      {featured && (
        <section
          className="user-featured"
          aria-labelledby="user-featured-title"
        >
          {featured.photo && (
            <DiscoveryPhoto
              src={featured.photo}
              alt=""
              sizes="(min-width: 1024px) 72vw, 100vw"
            />
          )}
          <div className="user-featured-copy">
            <p className="stitch-mono">
              <DiscoveryIcon name="location_on" /> {featured.region}
            </p>
            <h2 id="user-featured-title">
              Mengenal <em>{featured.name}.</em>
            </h2>
            <DiscoveryLink
              variant="light"
              href={featured.detailHref ?? userRoutes.arsip.href}
            >
              Jelajahi Budaya
            </DiscoveryLink>
          </div>
        </section>
      )}
      <UserCultureMap
        overview
        locations={locations}
        unavailable={unavailable}
      />
      <UserArchivePreview locations={locations} />
      <div className="user-discovery-grid">
        <section
          className="user-regeneration-preview"
          aria-labelledby="user-programs-title"
        >
          <h2 id="user-programs-title">Program Regenerasi</h2>
          <article>
            <div className="user-preview-photo">
              <DiscoveryPhoto
                src={regenerationPreview.photo}
                alt="Pertunjukan angklung di Bandung"
                sizes="(min-width: 1024px) 35vw, 90vw"
              />
            </div>
            <p className="stitch-mono">{regenerationPreview.region}</p>
            <h3>{regenerationPreview.title}</h3>
            <p>{regenerationPreview.description}</p>
          </article>
          <DiscoveryLink href={userRoutes.regenerasi.href} variant="text">
            Lihat Semua Program
          </DiscoveryLink>
        </section>
        <section aria-labelledby="user-workshops-title">
          <div className="user-section-heading">
            <h2 id="user-workshops-title">Katalog Workshop</h2>
          </div>
          <UserWorkshopList overview />
          <DiscoveryLink href={userRoutes.workshop.href} variant="text">
            Lihat Semua Workshop
          </DiscoveryLink>
        </section>
      </div>
      <div className="user-discovery-grid">
        <section
          className="user-learning-preview"
          aria-labelledby="user-learning-title"
        >
          <h2 id="user-learning-title">Pembelajaran Bahasa Daerah</h2>
          <p className="user-word-example" lang="su">
            Hatur nuhun.
          </p>
          <p className="stitch-intro">Terima kasih dalam bahasa Sunda.</p>
          <DiscoveryLink href={userRoutes.belajar.href}>
            Mulai Belajar
          </DiscoveryLink>
        </section>
        <section
          className="user-assistant-preview"
          aria-labelledby="user-assistant-title"
        >
          <h2 id="user-assistant-title">Asisten Budaya AI</h2>
          <p>Apa bedanya angklung dan calung?</p>
          <DiscoveryLink href={userRoutes.asisten.href} variant="outline">
            Buka Asisten Budaya
          </DiscoveryLink>
        </section>
      </div>
      <div className="user-discovery-grid user-personal-preview">
        <section aria-labelledby="user-activity-title">
          <h2 id="user-activity-title">Aktivitas Saya</h2>
          <p>Mulai dari budaya atau bahasa yang ingin kamu pelajari.</p>
          <DiscoveryLink href={userRoutes.aktivitas.href} variant="text">
            Buka Aktivitas
          </DiscoveryLink>
        </section>
        <section aria-labelledby="user-portfolio-title">
          <h2 id="user-portfolio-title">Portofolio Keterampilan</h2>
          <p>Kenali ruang untuk karya dan keterampilan budaya.</p>
          <DiscoveryLink href={userRoutes.portofolio.href} variant="text">
            Lihat Portofolio
          </DiscoveryLink>
        </section>
      </div>
    </main>
  );
}
