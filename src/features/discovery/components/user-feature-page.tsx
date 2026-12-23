import type { ReactNode } from "react";
import { requirePageAccount } from "@/features/auth/server/account";
import { UserCatalogCover } from "./user-catalog-cover";

export async function UserFeaturePage({
  title,
  description,
  photo,
  children,
}: Readonly<{
  title: string;
  description: string;
  photo?: string;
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
