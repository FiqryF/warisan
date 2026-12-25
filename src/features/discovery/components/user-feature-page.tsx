import type { ReactNode } from "react";
import { BackButton } from "@/components/ui/back-button";
import { requirePageAccount } from "@/features/auth/server/account";
import { UserCatalogCover } from "./user-catalog-cover";

export async function UserFeaturePage({
  title,
  description,
  photo,
  backHref = "/beranda",
  backLabel = "Kembali",
  children,
}: Readonly<{
  title: string;
  description: string;
  photo?: string;
  backHref?: string;
  backLabel?: string;
  children: ReactNode;
}>) {
  await requirePageAccount("user");
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className={
        photo
          ? "user-content user-feature-page user-catalog-page"
          : "user-content user-feature-page"
      }
    >
      <div className="mb-1">
        <BackButton fallbackHref={backHref} label={backLabel} />
      </div>
      {photo ? (
        <UserCatalogCover
          title={title}
          description={description}
          photo={photo}
        />
      ) : (
        <header className="user-feature-heading">
          <h1 className="stitch-display">{title}</h1>
          <p className="stitch-intro">{description}</p>
        </header>
      )}
      {children}
    </main>
  );
}
