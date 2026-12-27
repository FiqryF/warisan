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

export function WarisanMonogram({
  inverse = false,
}: Readonly<{ inverse?: boolean }>) {
  return (
    <Image
      src={
        inverse
          ? "/images/brand/monogram-beige.webp"
          : "/images/brand/monogram-green.webp"
      }
      className="warisan-monogram"
      alt=""
      width={28}
      height={20}
      unoptimized
    />
  );
}

export function DiscoveryBrand({
  href = "/",
  inverse = false,
  responsiveAuth = false,
  ariaLabel = "WARISAN",
  variant = "compact",
}: Readonly<{
  href?: string;
  inverse?: boolean;
  responsiveAuth?: boolean;
  ariaLabel?: string;
  variant?: "compact" | "full" | "wordmark";
}>) {
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={cn(
        "ui-focus stitch-brand",
        inverse && "stitch-brand-inverse",
        variant === "full" && "stitch-brand-full",
        variant === "wordmark" && "home-wordmark",
      )}
    >
      {variant === "full" ? (
        responsiveAuth ? (
          <>
            <Image
              src="/images/brand/logo-stacked-beige.webp"
              className="warisan-full-logo lg:hidden"
              width={112}
              height={60}
              alt=""
              loading="eager"
              unoptimized
            />
            <Image
              src="/images/brand/logo-stacked-green.webp"
              className="warisan-full-logo hidden lg:block"
              width={112}
              height={57}
              alt=""
              loading="eager"
              unoptimized
            />
          </>
        ) : (
          <Image
            src={
              inverse
                ? "/images/brand/logo-stacked-beige.webp"
                : "/images/brand/logo-stacked-green.webp"
            }
            className="warisan-full-logo"
            width={112}
            height={inverse ? 60 : 57}
            alt=""
            loading="eager"
            unoptimized
          />
        )
      ) : (
        <span className="warisan-lockup">
          {variant === "compact" && <WarisanMonogram inverse={inverse} />}
          <Image
            src={
              inverse
                ? "/images/brand/wordmark-beige.webp"
                : "/images/brand/wordmark-green.webp"
            }
            className="warisan-wordmark"
            width={96}
            height={12}
            alt=""
            unoptimized
          />
        </span>
      )}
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
  icon = false,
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
