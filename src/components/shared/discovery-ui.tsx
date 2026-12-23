import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export const discoveryFrame = "stitch-frame";

export function DiscoveryIcon({
  name,
  className,
}: Readonly<{ name: string; className?: string }>) {
  return (
    <span aria-hidden="true" className={cn("stitch-symbol", className)}>
      {name}
    </span>
  );
}

export function DiscoveryBrand({
  href = "/",
  inverse = false,
  ariaLabel,
}: Readonly<{ href?: string; inverse?: boolean; ariaLabel?: string }>) {
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={cn("ui-focus stitch-brand", inverse && "stitch-brand-inverse")}
    >
      <svg
        width="30"
        height="30"
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="24"
          height="24"
          rx="6"
          fill={inverse ? "#FFFFFF" : "#1B4332"}
        />
        <path
          d="M8 10L11.5 18L14 12.5L16.5 18L20 10"
          stroke={inverse ? "#1B4332" : "#FFFFFF"}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="14" cy="8" r="1.5" fill="#D97706" />
      </svg>
      <span>WARISAN</span>
    </Link>
  );
}

export function DiscoveryHeading({
  title,
  kicker,
  children,
}: Readonly<{ title: ReactNode; kicker?: string; children?: ReactNode }>) {
  return (
    <div className="stitch-heading-group">
      {kicker && <p className="stitch-eyebrow">{kicker}</p>}
      <h2 className="stitch-heading">{title}</h2>
      {children && <div className="stitch-intro">{children}</div>}
    </div>
  );
}

export function DiscoveryLink({
  href,
  children,
  variant = "solid",
  icon = "arrow_forward",
}: Readonly<{
  href: string;
  children: ReactNode;
  variant?: "solid" | "light" | "glass" | "text" | "outline";
  icon?: string | false;
}>) {
  return (
    <Link
      href={href}
      className={cn("ui-focus stitch-button", "stitch-button-" + variant)}
    >
      {children}
      {icon && <DiscoveryIcon name={icon} />}
    </Link>
  );
}

export function DiscoveryPhoto({
  src,
  alt,
  sizes,
  preload,
  className,
}: Readonly<{
  src: string;
  alt: string;
  sizes: string;
  preload?: boolean;
  className?: string;
}>) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      preload={preload}
      className={cn("object-cover", className)}
    />
  );
}

export function DiscoveryHero({ user = false }: Readonly<{ user?: boolean }>) {
  return (
    <section
      aria-label={user ? "Sorotan budaya Nusantara" : "Pengenalan WARISAN"}
      className={cn("stitch-hero", user && "stitch-hero-user")}
    >
      <DiscoveryPhoto
        src="/images/discovery/kampung.webp"
        alt="Rumah adat di Kampung Naga, Tasikmalaya"
        sizes={
          user ? "(min-width: 1024px) calc(100vw - 256px), 100vw" : "100vw"
        }
        preload
      />
      <div className="stitch-hero-shade" aria-hidden="true" />
      <div className="stitch-hero-fade" aria-hidden="true" />
      <div className="stitch-hero-inner">
        <div className="stitch-hero-message">
          <h1 className="stitch-display">
            Hidupkan Budaya,
            <br className="hidden lg:block" /> <em>Sambungkan Generasi.</em>
          </h1>
          <p>
            Jelajahi kekayaan budaya Nusantara, pelajari langsung dari pelaku
            budaya, dan ikut meneruskan warisan budaya kepada generasi
            berikutnya.
          </p>
        </div>
        <div className="stitch-hero-actions">
          <DiscoveryLink href="#arsip" variant="light" icon={false}>
            <DiscoveryIcon name="explore" /> Jelajahi Budaya
          </DiscoveryLink>
          <DiscoveryLink
            href={user ? "#aktivitas" : "#kenali"}
            variant="glass"
            icon={false}
          >
            {user ? "Aktivitas Saya" : "Kenali WARISAN"}
          </DiscoveryLink>
        </div>
      </div>
    </section>
  );
}
