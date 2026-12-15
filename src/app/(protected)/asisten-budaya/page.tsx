import type { Metadata } from "next";
import { UserFeaturePage } from "@/features/discovery/components/user-feature-page";
import { instrumentExample } from "@/features/cultural-ai/chat-examples";

export const metadata: Metadata = { title: "Asisten Budaya AI | WARISAN" };

export default function Page() {
  return (
    <UserFeaturePage
      title="Asisten Budaya AI"
      description="Contoh percakapan budaya dari tim editorial. Layanan AI tersedia pada fase pengembangan asisten."
    >
      <section className="user-feature-note" aria-labelledby="contoh-asisten">
        <h2 id="contoh-asisten">Contoh percakapan</h2>
        <p>
          <strong>{instrumentExample.question}</strong>
        </p>
        <p>{instrumentExample.answer}</p>
      </section>
    </UserFeaturePage>
  );
}
