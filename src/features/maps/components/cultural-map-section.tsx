import {
  DiscoveryHeading,
  DiscoveryLink,
} from "@/components/shared/discovery-ui";
import type { CulturalLocation } from "../preview-locations";
import { CulturalMap } from "./cultural-map";

export function CulturalMapSection({
  mode = "public",
  locations,
  unavailable,
}: Readonly<{
  mode?: "public" | "user";
  locations: readonly CulturalLocation[];
  unavailable: boolean;
}>) {
  const user = mode === "user";
  return (
    <section
      id="arsip"
      aria-label={
        user ? "Peta Budaya Nusantara" : "Arsip Budaya dan Peta Interaktif"
      }
      className={`stitch-map-section stitch-map-landing${user ? " user-culture-map" : ""}`}
    >
      <div className="stitch-map-shell">
        <CulturalMap
          locations={locations}
          mode={mode}
          landingStyle
          cluster
          categories={[...new Set(locations.map(({ category }) => category))]}
          heading={
            <DiscoveryHeading
              title={
                <>
                  Jelajahi Budaya dari Berbagai <em>Penjuru Nusantara.</em>
                </>
              }
            >
              <p>Pilih penanda untuk mengenal lokasi budaya di Nusantara.</p>
            </DiscoveryHeading>
          }
        />
        {unavailable && (
          <p role="status">Peta budaya sementara tidak tersedia.</p>
        )}
        {user && (
          <div className="mt-5 flex justify-end px-4 lg:px-[var(--user-gutter,40px)]">
            <DiscoveryLink href="/arsip-budaya/peta" variant="text">
              Jelajahi Peta Budaya
            </DiscoveryLink>
          </div>
        )}
      </div>
    </section>
  );
}
