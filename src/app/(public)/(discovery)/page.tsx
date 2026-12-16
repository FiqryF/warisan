import { DiscoveryHero } from "@/components/shared/discovery-ui";
import {
  LearningSection,
  MapSection,
  PartnerInvitation,
  RegenerationSection,
  WorkshopSection,
} from "@/components/shared/cultural-previews";
import { CulturalUrgency } from "@/components/landing/cultural-urgency";
import { CulturalChat } from "@/features/cultural-ai/components/cultural-chat";
import { connection } from "next/server";
import { readCulturePreview } from "@/features/exploration/server/preview";
import { readPublicLandingLanguages } from "@/features/learning/server/catalogue";
import { readPublicLandingRegenerationPrograms } from "@/features/regeneration/server/catalogue";

export default async function HomePage() {
  await connection();
  const [{ locations, unavailable }, learning, regeneration] =
    await Promise.all([
      readCulturePreview("/budaya"),
      readPublicLandingLanguages(),
      readPublicLandingRegenerationPrograms(),
    ]);
  return (
    <main id="main-content" tabIndex={-1} className="discovery-public">
      <DiscoveryHero />
      <CulturalUrgency />
      <MapSection locations={locations} unavailable={unavailable} />
      <RegenerationSection programs={regeneration.items} />
      <WorkshopSection />
      <div className="stitch-learning-landing stitch-frame">
        <LearningSection
          items={learning.items}
          unavailable={learning.unavailable}
        />
      </div>
      <PartnerInvitation />
      <CulturalChat />
    </main>
  );
}
