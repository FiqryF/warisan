"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AuthForm } from "@/features/auth/components/form";
import {
  DiscoveryBrand,
  DiscoveryIcon,
} from "@/components/shared/discovery-ui";
import {
  currentMobileDestination,
  featureNavigation,
  userMobileDestinations,
} from "@/config/discovery-navigation";
import { previewLocations } from "@/features/maps/preview-locations";
import { cn } from "@/lib/utils/cn";
import { useHeroHeaderSolid } from "./use-hero-header-solid";

const mobileIcons = [
  "home",
  "explore",
  "menu_book",
  "calendar_today",
  "person",
] as const;
const desktopIcons = [
  "explore",
  "diversity_3",
  "event",
  "translate",
  "forum",
] as const;
const searchItems = [
  ...featureNavigation.map(({ label, id }) => ({
    label,
    section: id,
    hint: "Pratinjau fitur",
  })),
  ...previewLocations.map(({ name, region }) => ({
    label: name,
    section: "arsip",
    hint: region,
  })),
  {
    label: "Praktik Canting & Warna Alam",
    section: "workshop",
    hint: "Contoh workshop",
  },
  {
    label: "Batik Tulis & Pewarna Alam Nusantara",
    section: "regenerasi",
    hint: "Contoh program dan mentor",
  },
];
const sideClass = "ui-focus stitch-side-link";

function subscribeToSection(callback: () => void) {
  globalThis.addEventListener("hashchange", callback);
  globalThis.addEventListener("popstate", callback);
  return () => {
    globalThis.removeEventListener("hashchange", callback);
    globalThis.removeEventListener("popstate", callback);
  };
}

export function PreviewSearch() {
  const [query, setQuery] = useState("");
  const matches = query.trim()
    ? searchItems.filter(({ label, hint }) =>
        (label + " " + hint)
          .toLocaleLowerCase("id")
          .includes(query.trim().toLocaleLowerCase("id")),
      )
    : [];
  return (
    <details className="user-menu user-search">
      <summary className="ui-focus" aria-label="Buka pencarian">
        <DiscoveryIcon name="search" />
        <span>Cari budaya, workshop, atau mentor...</span>
      </summary>
      <div className="user-dropdown">
        <label className="grid gap-2 text-sm font-semibold text-primary">
          Cari konten pratinjau
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari budaya, workshop, atau mentor..."
            className="ui-focus min-h-11 w-full rounded-lg border border-input bg-background px-3 font-normal text-foreground"
          />
        </label>
        <output className="mt-2 block text-xs text-muted-foreground">
          {query.trim()
            ? matches.length + " hasil pratinjau"
            : "Coba cari Borobudur atau batik."}
        </output>
        <ul className="mt-2 grid">
          {matches.map(({ label, section, hint }) => (
            <li key={label}>
              <a
                href={"/beranda#" + section}
                onClick={(event) =>
                  event.currentTarget
                    .closest("details")
                    ?.removeAttribute("open")
                }
                className="ui-focus flex min-h-11 flex-col justify-center rounded-lg px-2 py-2 text-sm font-semibold text-primary hover:bg-secondary"
              >
                {label}
                <small className="text-xs font-normal text-muted-foreground">
                  {hint}
                </small>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}

function AccountAvatar({
  avatarUrl,
  initials,
}: Readonly<{ avatarUrl?: string; initials: string }>) {
  const [failed, setFailed] = useState<string>();
  return (
    <span className="user-avatar" aria-hidden="true">
      {avatarUrl && avatarUrl !== failed ? (
        <Image
          src={avatarUrl}
          alt=""
          width={36}
          height={36}
          unoptimized
          className="size-full object-cover"
          onError={() => setFailed(avatarUrl)}
        />
      ) : (
        initials
      )}
    </span>
  );
}

export function UserDiscoveryLayout({
  name,
  avatarUrl,
  children,
}: Readonly<{ name: string; avatarUrl?: string; children: ReactNode }>) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const solid = useHeroHeaderSolid();
  const section = useSyncExternalStore(
    subscribeToSection,
    () => globalThis.location.hash.slice(1),
    () => "",
  );
  const mobileActive = currentMobileDestination(pathname, section);
  const initials =
    name
      .trim()
      .split(/\s+/u)
      .slice(0, 2)
      .map((part) => Array.from(part)[0] ?? "")
      .join("")
      .toLocaleUpperCase("id") || "W";
  const atHome = pathname === "/beranda";
  const shortName = name.trim().split(/\s+/u)[0] || "Akun";
  return (
    <div
      className={cn(
        "stitch-page user-discovery",
        collapsed && "user-discovery-collapsed",
        !atHome && "user-discovery-profile",
      )}
    >
      <a
        href="#main-content"
        className="ui-focus sr-only focus:not-sr-only focus:fixed focus:z-[120] focus:rounded-md focus:bg-background focus:p-3"
      >
        Lewati ke konten
      </a>
      <aside className="user-sidebar" aria-label="Bilah samping pengguna">
        <div>
          <div className="user-side-brand">
            <DiscoveryBrand href="/beranda" />
            <button
              className="ui-focus stitch-sidebar-toggle"
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              aria-label={
                collapsed ? "Perluas bilah samping" : "Ringkas bilah samping"
              }
              aria-expanded={!collapsed}
              aria-controls="user-sidebar-links"
              title={
                collapsed ? "Perluas bilah samping" : "Ringkas bilah samping"
              }
            >
              <DiscoveryIcon name={collapsed ? "menu" : "menu_open"} />
            </button>
          </div>
          <nav id="user-sidebar-links" aria-label="Navigasi pengguna desktop">
            <a
              className={sideClass}
              href="/beranda"
              aria-current={atHome && !section ? "page" : undefined}
              title="Beranda"
            >
              <DiscoveryIcon name="home" />
              <span className="user-side-label">Beranda</span>
            </a>
            {featureNavigation.map(({ id, label }, index) => (
              <a
                key={id}
                className={sideClass}
                href={"/beranda#" + id}
                aria-current={atHome && section === id ? "location" : undefined}
                title={label}
              >
                <DiscoveryIcon name={desktopIcons[index]} />
                <span className="user-side-label">
                  {id === "belajar" ? "Bahasa Daerah" : label}
                </span>
              </a>
            ))}
            <p className="user-side-label stitch-sidebar-group">Pribadi</p>
            <a
              className={sideClass}
              href="/beranda#aktivitas"
              aria-current={
                atHome && section === "aktivitas" ? "location" : undefined
              }
              title="Aktivitas Saya"
            >
              <DiscoveryIcon name="calendar_today" />
              <span className="user-side-label">Aktivitas Saya</span>
            </a>
            <span
              className="stitch-side-link stitch-preview-link"
              aria-disabled="true"
              title="Portofolio belum tersedia"
            >
              <DiscoveryIcon name="workspace_premium" />
              <span className="user-side-label">Portofolio</span>
            </span>
            <span
              className="stitch-side-link stitch-preview-link"
              aria-disabled="true"
              title="Tersimpan belum tersedia"
            >
              <DiscoveryIcon name="bookmark" />
              <span className="user-side-label">Tersimpan</span>
            </span>
          </nav>
        </div>
        <div className="stitch-sidebar-footer">
          <Link
            href="/#mitra-budaya"
            className={sideClass}
            title="Daftar Mitra Budaya"
          >
            <DiscoveryIcon name="handshake" />
            <span className="user-side-label">Daftar Mitra Budaya</span>
            <DiscoveryIcon
              className="user-side-label ml-auto"
              name="arrow_forward"
            />
          </Link>
          <Link
            className={sideClass}
            href="/profil"
            aria-current={pathname === "/profil" ? "page" : undefined}
            title="Profil"
          >
            <AccountAvatar avatarUrl={avatarUrl} initials={initials} />
            <span className="user-side-label">
              <strong>{shortName}</strong>
              <small>Pelestari Budaya</small>
            </span>
          </Link>
        </div>
      </aside>
      <div className="user-stage">
        <header className="user-topbar" data-solid={solid}>
          <div className="min-w-0 lg:hidden">
            <DiscoveryBrand href="/beranda" inverse={atHome} />
          </div>
          <div className="stitch-top-search hidden lg:block">
            <PreviewSearch />
          </div>
          <div className="stitch-user-controls">
            <details className="user-menu user-notifications">
              <summary
                className="ui-focus"
                aria-label="Notifikasi"
                title="Notifikasi"
              >
                <DiscoveryIcon name="notifications" />
              </summary>
              <p className="user-dropdown text-sm leading-6 text-muted-foreground">
                Notifikasi aktivitas akan tersedia saat fitur program dan
                workshop aktif.
              </p>
            </details>
            <details className="user-menu user-account">
              <summary className="ui-focus" aria-label="Menu akun">
                <AccountAvatar avatarUrl={avatarUrl} initials={initials} />
                <span className="hidden max-w-36 truncate lg:block">
                  {shortName}
                </span>
                <DiscoveryIcon
                  name="expand_more"
                  className="hidden lg:inline-block"
                />
              </summary>
              <div className="user-dropdown grid gap-2">
                <p className="break-words border-b border-border pb-3 text-sm font-bold text-primary">
                  {name || "Akun saya"}
                </p>
                <Link className={sideClass} href="/profil">
                  <DiscoveryIcon name="person" />
                  Profil Saya
                </Link>
                <Link className={sideClass} href="/#mitra-budaya">
                  <DiscoveryIcon name="handshake" />
                  Daftar Mitra Budaya
                </Link>
                <AuthForm mode="logout" />
              </div>
            </details>
          </div>
        </header>
        {children}
      </div>
      <nav className="user-bottom-nav" aria-label="Navigasi pengguna mobile">
        {userMobileDestinations.map(({ label, href }, index) => {
          return (
            <a
              key={label}
              className="ui-focus"
              href={href}
              aria-current={
                mobileActive === label
                  ? href.includes("#")
                    ? "location"
                    : "page"
                  : undefined
              }
            >
              <DiscoveryIcon name={mobileIcons[index]} />
              <span>{label}</span>
            </a>
          );
        })}
      </nav>
    </div>
  );
}
