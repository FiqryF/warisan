import { Suspense, use } from "react";
import { DiscoveryHero } from "@/components/shared/discovery-ui";
import {
  LearningSection,
  PartnerInvitation,
  RegenerationSection,
  WorkshopSection,
} from "@/components/shared/cultural-previews";
import { CulturalUrgency } from "@/components/landing/cultural-urgency";
import { readCulturePreview } from "@/features/exploration/server/preview";
import { CulturalMapSection } from "@/features/maps/components/cultural-map-section";
import { readPublicLandingLanguages } from "@/features/learning/server/catalogue";
import { readPublicLandingRegenerationPrograms } from "@/features/regeneration/server/catalogue";

type LandingMapData = Awaited<ReturnType<typeof readCulturePreview>>;
type LandingRegenerationData = Awaited<
  ReturnType<typeof readPublicLandingRegenerationPrograms>
>;
type LandingLearningData = Awaited<
  ReturnType<typeof readPublicLandingLanguages>
>;

function LandingCultureMap({
  data,
}: Readonly<{ data: Promise<LandingMapData> }>) {
  const { locations, unavailable } = use(data);
  return <CulturalMapSection locations={locations} unavailable={unavailable} />;
}

function LandingRegeneration({
  data,
}: Readonly<{ data: Promise<LandingRegenerationData> }>) {
  const regeneration = use(data);
  return <RegenerationSection programs={regeneration.items} />;
}

function LandingLanguages({
  data,
}: Readonly<{ data: Promise<LandingLearningData> }>) {
  const learning = use(data);
  return (
    <div className="stitch-learning-landing stitch-frame">
      <LearningSection
        items={learning.items}
        unavailable={learning.unavailable}
      />
    </div>
  );
}

function SectionLoading({ label }: Readonly<{ label: string }>) {
  return (
    <div className="stitch-frame py-10" role="status" aria-live="polite">
      {label}
    </div>
  );
}

function MapLoading() {
  return (
    <section
      id="arsip"
      aria-label="Peta Budaya Nusantara"
      className="stitch-map-section stitch-map-landing"
    >
      <div className="stitch-map-shell">
        <div
          className="cultural-viewport cultural-map-placeholder"
          role="status"
        >
          <output>Memuat peta budaya Nusantara…</output>
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const mapData = readCulturePreview("/budaya");
  const regenerationData = readPublicLandingRegenerationPrograms();
  const learningData = readPublicLandingLanguages();

  return (
    <main id="main-content" tabIndex={-1} className="discovery-public">
      <DiscoveryHero />
      <CulturalUrgency />
      <Suspense fallback={<MapLoading />}>
        <LandingCultureMap data={mapData} />
      </Suspense>
      <Suspense
        fallback={<SectionLoading label="Memuat Program Regenerasi…" />}
      >
        <LandingRegeneration data={regenerationData} />
      </Suspense>
      <WorkshopSection />
      <Suspense
        fallback={<SectionLoading label="Memuat pembelajaran bahasa…" />}
      >
        <LandingLanguages data={learningData} />
      </Suspense>
      <PartnerInvitation />
    </main>
  );
}
