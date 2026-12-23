import type { ReactNode } from "react";
import { DiscoveryPhoto } from "@/components/shared/discovery-ui";

export function UserCatalogCover({
  title,
  description,
  photo,
  children,
}: Readonly<{
  title: string;
  description: string;
  photo: string;
  children?: ReactNode;
}>) {
  return (
    <header className="user-catalog-cover">
      <DiscoveryPhoto src={photo} alt="" sizes="100vw" preload />
      <div className="user-catalog-cover-copy">
        <h1 className="stitch-display">{title}</h1>
        <p>{description}</p>
        {children && <div className="mt-1">{children}</div>}
      </div>
    </header>
  );
}
