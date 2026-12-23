import Link from "next/link";
import {
  DiscoveryLink,
  DiscoveryPhoto,
} from "@/components/shared/discovery-ui";
import { CulturalMap } from "@/features/maps/components/cultural-map";
import type { CulturalLocation } from "@/features/maps/preview-locations";
import { userRoutes } from "@/config/user-navigation";

export const regenerationPreview = {
  title: "Pewarisan Laras Angklung",
  region: "Bandung, Jawa Barat",
  photo: "/images/discovery/angklung.webp",
  description:
    "Kenali pewarisan keterampilan memilih bambu, meraut, dan menyetem laras angklung.",
};

export const workshopPreviews = [
  {
    id: "workshop-angklung",
    title: "Lokakarya Angklung & Bambu",
    region: "Bandung, Jawa Barat",
    photo: "/images/discovery/angklung.webp",
    description: "Mengenal permainan angklung bersama komunitas lokal.",
  },
  {
    id: "workshop-batik",
    title: "Praktik Canting & Warna Alam",
    region: "Cirebon, Jawa Barat",
    photo: "/images/discovery/batik.webp",
    description: "Mengenal pola batik tulis dan pewarna alami.",
  },
] as const;

export function UserCultureMap({
  overview = false,
  locations,
  unavailable = false,
}: Readonly<{
  overview?: boolean;
  locations: readonly CulturalLocation[];
  unavailable?: boolean;
}>) {
  return (
    <section
      id="arsip"
      aria-label="Peta Budaya Nusantara"
      className="stitch-map-section stitch-map-user user-culture-map"
    >
      {overview && (
        <div className="user-section-heading">
          <div>
            <h2>Peta budaya Nusantara</h2>
            <p className="lg:hidden">
              Pilih penanda untuk melihat lokasi dan ceritanya.
            </p>
            <p className="home-title hidden lg:block">
              Pilih titik untuk membaca <em>ceritanya</em>
            </p>
          </div>
          <DiscoveryLink
            href={userRoutes.arsip.href + "/peta"}
            variant="outline"
          >
            Jelajahi Peta Budaya
          </DiscoveryLink>
        </div>
      )}
      {unavailable && (
        <p role="status">Pratinjau peta sementara tidak tersedia.</p>
      )}
      <CulturalMap locations={locations} mode="user" />
    </section>
  );
}

export function UserArchivePreview({
  locations,
}: Readonly<{ locations: readonly CulturalLocation[] }>) {
  return (
    <section aria-labelledby="user-archive-preview">
      <div className="user-section-heading">
        <h2 id="user-archive-preview">Arsip Budaya</h2>
        <DiscoveryLink href={userRoutes.arsip.href} variant="text">
          Lihat Semua
        </DiscoveryLink>
      </div>
      <div className="user-preview-gallery">
        {!locations.length && <p>Belum ada pilihan arsip yang tersedia.</p>}
        {locations.map(({ id, name, region, photo, detailHref }) => (
          <Link
            key={id}
            href={detailHref ?? userRoutes.arsip.href}
            className="ui-focus user-gallery-item"
          >
            <div className="user-preview-photo">
              {photo && (
                <DiscoveryPhoto
                  src={photo}
                  alt=""
                  sizes="(min-width: 768px) 48vw, 90vw"
                />
              )}
            </div>
            <h3>{name}</h3>
            <p>{region}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function UserWorkshopList({
  overview = false,
}: Readonly<{ overview?: boolean }>) {
  return (
    <div className="user-workshop-list">
      {workshopPreviews.map(({ id, title, region, description, photo }) => (
        <article key={id} id={overview ? undefined : id}>
          <div className="user-preview-photo">
            <DiscoveryPhoto src={photo} alt="" sizes="160px" />
          </div>
          <div>
            <h3>
              {overview ? (
                <Link
                  className="ui-focus hover:underline"
                  href={userRoutes.workshop.href + "#" + id}
                >
                  {title}
                </Link>
              ) : (
                title
              )}
            </h3>
            <p>{region}</p>
            {!overview && <p>{description}</p>}
          </div>
        </article>
      ))}
    </div>
  );
}
