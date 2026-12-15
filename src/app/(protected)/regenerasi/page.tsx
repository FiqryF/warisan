import type { Metadata } from "next";
import { UserFeaturePage } from "@/features/discovery/components/user-feature-page";
import { regenerationPreview } from "@/features/discovery/components/user-discovery-previews";
import { DiscoveryPhoto } from "@/components/shared/discovery-ui";

export const metadata: Metadata = { title: "Program Regenerasi | WARISAN" };

export default function Page() {
  return (
    <UserFeaturePage
      title="Program Regenerasi"
      description="Kenali contoh pendampingan budaya lintas generasi. Pendaftaran program mengikuti fase pengembangan berikutnya."
    >
      <article className="user-archive-card">
        <div className="user-preview-photo">
          <DiscoveryPhoto
            src={regenerationPreview.photo}
            alt="Pertunjukan angklung di Bandung"
            sizes="(min-width: 768px) 50vw, 92vw"
          />
        </div>
        <div>
          <p className="stitch-mono">{regenerationPreview.region}</p>
          <h2>{regenerationPreview.title}</h2>
          <p>{regenerationPreview.description}</p>
        </div>
      </article>
    </UserFeaturePage>
  );
}
