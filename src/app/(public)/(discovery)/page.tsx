import {
  DiscoveryHero,
  DiscoveryLink,
  DiscoveryPhoto,
} from "@/components/shared/discovery-ui";
import {
  AssistantSection,
  LearningSection,
  MapSection,
  PartnerInvitation,
  PhotoCredits,
  RegenerationSection,
  WorkshopSection,
} from "@/components/shared/cultural-previews";
import { CulturalUrgency } from "@/components/landing/cultural-urgency";

export default function HomePage() {
  return (
    <main id="main-content" tabIndex={-1} className="discovery-public">
      <DiscoveryHero />
      <CulturalUrgency />
      <MapSection />
      <RegenerationSection />
      <WorkshopSection />
      <div className="stitch-learning-landing stitch-frame">
        <LearningSection />
        <AssistantSection />
      </div>
      <PartnerInvitation />
      <section
        aria-label="Ajakan bergabung WARISAN"
        className="stitch-frame stitch-closing-frame"
      >
        <div className="stitch-closing">
          <DiscoveryPhoto
            src="/images/auth/rancabali.webp"
            alt=""
            sizes="(min-width: 1024px) 1344px, 92vw"
          />
          <div className="stitch-closing-shade" aria-hidden="true" />
          <div className="stitch-closing-copy">
            <h2 className="stitch-display">
              Masa Depan Budaya Ada di Tangan Kita.
            </h2>
            <p>
              Mulai perjalananmu untuk mengenal, mempelajari, dan meneruskan
              warisan budaya Nusantara.
            </p>
            <div className="stitch-closing-actions">
              <DiscoveryLink href="/daftar" variant="light" icon={false}>
                Bergabung Sekarang
              </DiscoveryLink>
              <DiscoveryLink href="#arsip" variant="glass" icon={false}>
                Jelajahi Budaya
              </DiscoveryLink>
            </div>
          </div>
        </div>
        <PhotoCredits />
      </section>
    </main>
  );
}
