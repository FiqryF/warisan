import type { ReactNode } from "react";
import { requirePageAccount } from "@/features/auth/server/account";
import { UserDiscoveryLayout } from "@/components/navigation/user-navigation";
import { readSupabaseUrl } from "@/config/public-env";
import { PhotoCredits } from "@/components/shared/cultural-previews";
import "@/styles/user-discovery.css";
import "@/styles/user-editorial-experiment.css";
import "@/styles/user-home.css";
import "@/styles/user-pages.css";
import "@/styles/language-studio.css";

export default async function ProtectedLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const { profile } = await requirePageAccount();
  if (profile.role !== "user") return children;

  const path = profile.avatar_path;
  const [owner, filename, extra] = path?.split("/") ?? [];
  const avatarUrl =
    owner === profile.id &&
    filename &&
    extra === undefined &&
    /^[a-z0-9_-]+\.(?:webp|png|jpe?g)$/i.test(filename)
      ? readSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL) +
        "/storage/v1/object/public/avatars-public/" +
        profile.id +
        "/" +
        filename
      : undefined;
  return (
    <UserDiscoveryLayout name={profile.full_name} avatarUrl={avatarUrl}>
      {children}
      <footer className="user-photo-credits">
        <PhotoCredits />
      </footer>
    </UserDiscoveryLayout>
  );
}
