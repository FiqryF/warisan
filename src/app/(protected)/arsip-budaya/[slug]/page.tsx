import { requirePageAccount } from "@/features/auth/server/account";
import { CultureDetailContent } from "@/features/exploration/components/culture-detail";

export default async function Page({
  params,
}: Readonly<PageProps<"/arsip-budaya/[slug]">>) {
  const { profile } = await requirePageAccount("user");
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <CultureDetailContent
        slug={(await params).slug}
        base="/arsip-budaya"
        bookmarkUserId={profile.id}
      />
    </main>
  );
}
