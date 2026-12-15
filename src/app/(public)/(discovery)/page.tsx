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

export default async function HomePage() {
  await connection();
  const { locations, unavailable } = await readCulturePreview("/budaya");
  return (
    <main id="main-content" tabIndex={-1} className="discovery-public">
      <DiscoveryHero />
      <CulturalUrgency />
      <MapSection locations={locations} unavailable={unavailable} />
      <RegenerationSection />
      <WorkshopSection />
      <div className="stitch-learning-landing stitch-frame">
        <LearningSection />
      </div>
      <PartnerInvitation />
      <CulturalChat />
    </main>
  );
}
