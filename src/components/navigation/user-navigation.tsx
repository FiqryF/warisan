"use client";

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { MapPin, X } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import Form from "next/form";
import { usePathname } from "next/navigation";
import { AuthForm } from "@/features/auth/components/form";
import { NotificationBellMenu } from "@/features/notifications/components/notification-bell";
import {
  AssistantPopup,
  openCulturalAiPopup,
} from "@/features/cultural-ai/components/assistant-popup";
import {
  DiscoveryBrand,
  DiscoveryIcon,
  WarisanMonogram,
} from "@/components/shared/discovery-ui";
import {
  currentUserRoute,
  userPersonalRoutes,
  userPrimaryRoutes,
  userRoutes,
} from "@/config/user-navigation";
import { cn } from "@/lib/utils/cn";

const searchItems = [
  ...userPrimaryRoutes
    .slice(1)
    .map(({ label, href }) => ({ label, href, hint: "Fitur WARISAN" })),
  {
    label: "Praktik Canting & Warna Alam",
    href: userRoutes.workshop.href + "#workshop-batik",
    hint: "Pratinjau workshop",
  },
  {
    label: "Batik Tulis & Pewarna Alam Nusantara",
    href: userRoutes.regenerasi.href,
    hint: "Pratinjau program",
  },
];

function closeDetails(event: MouseEvent<HTMLAnchorElement>) {
  event.currentTarget.closest("details")?.removeAttribute("open");
}

export function PreviewSearch() {
  const [query, setQuery] = useState("");
  const term = query.trim().toLocaleLowerCase("id");
  const matches = term
    ? searchItems.filter(({ label, hint }) =>
        (label + " " + hint).toLocaleLowerCase("id").includes(term),
      )
    : [];

  return (
    <details className="user-menu user-search">
      <summary className="ui-focus" aria-label="Buka pencarian">
        <DiscoveryIcon name="search" />
        <span>Cari budaya, workshop, atau mentor...</span>
      </summary>
      <div className="user-dropdown">
        <Form
          action={userRoutes.arsip.href}
          onSubmit={(event) =>
            event.currentTarget.closest("details")?.removeAttribute("open")
          }
        >
          <label className="grid gap-2 text-sm font-semibold text-primary">
            <span>Cari konten pratinjau</span>
            <input
              type="search"
              name="search"
              maxLength={120}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Coba Borobudur atau batik"
              className="ui-focus min-h-11 w-full rounded-lg border border-input bg-background px-3 font-normal text-foreground"
            />
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="ui-focus min-h-11 text-sm font-semibold text-primary underline"
            >
              Cari di Arsip Budaya
            </button>
            <Link
              href={
                query.trim()
                  ? `/pencarian?q=${encodeURIComponent(query.trim())}`
                  : "/pencarian"
              }
              onClick={closeDetails}
              className="ui-focus inline-flex min-h-11 items-center text-sm font-semibold text-primary underline"
            >
              Pencarian Global
            </Link>
          </div>
        </Form>
        <output className="mt-2 block text-xs text-muted-foreground">
          {term
            ? matches.length + " hasil pratinjau"
            : "Coba cari Borobudur atau batik."}
        </output>
        <ul className="mt-2 grid">
          {matches.map(({ label, href, hint }) => (
            <li key={label}>
              <Link
                href={href}
                onClick={closeDetails}
                className="ui-focus flex min-h-11 flex-col justify-center rounded-lg px-2 py-2 text-sm font-semibold text-primary hover:bg-secondary"
              >
                {label}
                <small className="text-xs font-normal text-muted-foreground">
                  {hint}
                </small>
              </Link>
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

const groups = {
  Jelajahi: {
    icon: "explore",
    routes: [userRoutes.arsip, userRoutes.workshop],
  },
  Belajar: {
    icon: "menu_book",
    routes: [userRoutes.belajar, userRoutes.regenerasi, userRoutes.asisten],
  },
} as const;
type MobileGroup = keyof typeof groups;

function resolveMobileAriaCurrent(
  active: ReturnType<typeof currentUserRoute>,
  groupName: "Aktivitas" | "Profil",
  targetHref: string,
): "page" | "location" | undefined {
  if (active?.mobile !== groupName) return undefined;
  return active.href === targetHref ? "page" : "location";
}

function UserMobileNavigation({ pathname }: Readonly<{ pathname: string }>) {
  const active = currentUserRoute(pathname);
  const [group, setGroup] = useState<MobileGroup>("Jelajahi");
  const sheet = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const desktop = globalThis.matchMedia("(min-width: 64rem)");
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) sheet.current?.close();
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  function showGroup(name: MobileGroup) {
    setGroup(name);
    sheet.current?.showModal();
  }

  return (
    <>
      <nav className="user-bottom-nav" aria-label="Navigasi pengguna mobile">
        <Link
          href={userRoutes.beranda.href}
          className="ui-focus"
          aria-current={active?.mobile === "Beranda" ? "page" : undefined}
        >
          <DiscoveryIcon name="home" />
          <span>Beranda</span>
        </Link>
        {(["Jelajahi", "Belajar"] as const).map((name) => (
          <button
            key={name}
            type="button"
            className="ui-focus"
            aria-haspopup="dialog"
            aria-controls="user-navigation-sheet"
            aria-current={active?.mobile === name ? "true" : undefined}
            onClick={() => showGroup(name)}
          >
            <DiscoveryIcon name={groups[name].icon} />
            <span>{name}</span>
          </button>
        ))}
        <Link
          href={userRoutes.aktivitas.href}
          className="ui-focus"
          aria-current={resolveMobileAriaCurrent(
            active,
            "Aktivitas",
            userRoutes.aktivitas.href,
          )}
        >
          <DiscoveryIcon name="calendar_today" />
          <span>Aktivitas</span>
        </Link>
        <Link
          href={userRoutes.profil.href}
          className="ui-focus"
          aria-current={resolveMobileAriaCurrent(
            active,
            "Profil",
            userRoutes.profil.href,
          )}
        >
          <DiscoveryIcon name="person" />
          <span>Profil</span>
        </Link>
      </nav>
      <dialog
        ref={sheet}
        id="user-navigation-sheet"
        className="user-navigation-sheet"
        aria-labelledby="user-navigation-sheet-title"
      >
        <div className="user-navigation-sheet-heading">
          <h2 id="user-navigation-sheet-title">{group}</h2>
          <button
            type="button"
            className="ui-focus"
            aria-label="Tutup menu navigasi"
            onClick={() => sheet.current?.close()}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <ul>
          {groups[group].routes.map(({ label, href, icon }) => (
            <li key={href}>
              {href === userRoutes.asisten.href ? (
                <button
                  type="button"
                  className="ui-focus stitch-side-link w-full text-left"
                  onClick={() => {
                    sheet.current?.close();
                    openCulturalAiPopup();
                  }}
                >
                  <DiscoveryIcon name={icon} />
                  <span>{label}</span>
                </button>
              ) : (
                <Link
                  href={href}
                  className="ui-focus stitch-side-link"
                  aria-current={active?.href === href ? "page" : undefined}
                  onClick={() => sheet.current?.close()}
                >
                  <DiscoveryIcon name={icon} />
                  <span>{label}</span>
                </Link>
              )}
            </li>
          ))}
        </ul>
      </dialog>
    </>
  );
}

const HOME_LINKS = [
  ["Beranda", "/beranda"],
  ["Eksplorasi", "#eksplorasi"],
  ["Regenerasi", "#program-regenerasi"],
  ["Bahasa Daerah", "#bahasa-daerah"],
  ["Peta Budaya", "#arsip"],
  ["Workshop", "#katalog-workshop"],
] as const;

const USER_HEADER_LINKS = [
  ["Beranda", userRoutes.beranda.href],
  ["Eksplorasi", userRoutes.arsip.href],
  ["Regenerasi", userRoutes.regenerasi.href],
  ["Bahasa Daerah", userRoutes.belajar.href],
  ["Peta Budaya", "/arsip-budaya/peta"],
  ["Workshop", userRoutes.workshop.href],
] as const;

function FeatureNavigation({ pathname }: Readonly<{ pathname: string }>) {
  const current =
    pathname === "/arsip-budaya/peta"
      ? pathname
      : currentUserRoute(pathname)?.href;
  return (
    <nav aria-label="Navigasi utama" className="flex items-center">
      {USER_HEADER_LINKS.map(([title, href]) => (
        <Link
          key={href}
          href={href}
          aria-current={current === href ? "page" : undefined}
          className="ui-focus inline-flex min-h-11 items-center rounded-full"
        >
          {title}
        </Link>
      ))}
    </nav>
  );
}

function HomeNavigation() {
  const [current, setCurrent] = useState("/beranda");

  useEffect(() => {
    const sections = HOME_LINKS.slice(1);
    function syncSection() {
      // The last section may not reach the header on tall screens.
      const atEnd =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 1;
      const active = sections.findLast(([, hash]) => {
        const element = document.getElementById(hash.slice(1));
        return element && (atEnd || element.getBoundingClientRect().top <= 140);
      });
      setCurrent(active?.[1] ?? "/beranda");
    }
    syncSection();
    window.addEventListener("scroll", syncSection, { passive: true });
    window.addEventListener("resize", syncSection);
    return () => {
      window.removeEventListener("scroll", syncSection);
      window.removeEventListener("resize", syncSection);
    };
  }, []);

  return (
    <nav aria-label="Navigasi utama" className="flex items-center">
      {HOME_LINKS.map(([title, href]) => (
        <Link
          key={href}
          href={href}
          aria-current={current === href ? "location" : undefined}
          className="ui-focus inline-flex min-h-11 items-center rounded-full"
        >
          {title}
        </Link>
      ))}
    </nav>
  );
}

export function UserDiscoveryLayout({
  name,
  avatarUrl,
  children,
}: Readonly<{
  name: string;
  avatarUrl?: string;
  children: ReactNode;
}>) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const [showSidebar, setShowSidebar] = useState(false);
  const home = pathname === userRoutes.beranda.href;
  const hasHeroCover =
    home ||
    pathname === userRoutes.arsip.href ||
    pathname === userRoutes.regenerasi.href ||
    pathname === userRoutes.workshop.href;
  const learning =
    pathname === userRoutes.belajar.href ||
    pathname.startsWith(userRoutes.belajar.href + "/");
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (!hasHeroCover) return;
    const update = () => setScrolled(window.scrollY > 40);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [hasHeroCover]);
  const isDarkTopbar = hasHeroCover && !scrolled && !showSidebar;
  const active = currentUserRoute(pathname);
  const nameParts = name.trim().split(/\s+/u);
  const shortName = nameParts[0] || "Akun";
  const initials =
    nameParts
      .slice(0, 2)
      .map((part) => Array.from(part)[0] ?? "")
      .join("")
      .toLocaleUpperCase("id") || "W";

  return (
    <div
      className={cn(
        "stitch-page user-discovery",
        collapsed && "user-discovery-collapsed",
        home && "home-shell",
        hasHeroCover && "hero-header-shell",
        learning && "language-studio-shell",
        showSidebar && "user-sidebar-open",
      )}
    >
      <a
        href="#main-content"
        className="ui-focus sr-only focus:not-sr-only focus:fixed focus:z-[120] focus:rounded-md focus:bg-background focus:p-3"
      >
        Lewati ke konten
      </a>
      <aside className="user-sidebar" aria-label="Bilah samping pengguna">
        <div className="user-side-brand">
          <DiscoveryBrand href={userRoutes.beranda.href} inverse />
          <button
            className="ui-focus stitch-sidebar-toggle"
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={
              collapsed ? "Perluas bilah samping" : "Ringkas bilah samping"
            }
            aria-expanded={!collapsed}
            aria-controls="user-sidebar-links"
          >
            <DiscoveryIcon name={collapsed ? "menu" : "menu_open"} />
          </button>
        </div>
        <nav aria-label="Navigasi pengguna desktop" id="user-sidebar-links">
          {[userPrimaryRoutes, userPersonalRoutes].map((routes, index) => (
            <div className="user-side-group" key={routes[0].href}>
              {index === 1 && (
                <p className="user-side-label stitch-sidebar-group">Pribadi</p>
              )}
              {routes.map(({ label, href, icon }) =>
                href === userRoutes.asisten.href ? (
                  <button
                    key={href}
                    type="button"
                    className="ui-focus stitch-side-link w-full text-left"
                    title={collapsed ? label : undefined}
                    onClick={() => openCulturalAiPopup()}
                  >
                    <DiscoveryIcon name={icon} />
                    <span className="user-side-label">{label}</span>
                  </button>
                ) : (
                  <Link
                    key={href}
                    href={href}
                    className="ui-focus stitch-side-link"
                    title={collapsed ? label : undefined}
                    aria-current={active?.href === href ? "page" : undefined}
                  >
                    <DiscoveryIcon name={icon} />
                    <span className="user-side-label">{label}</span>
                  </Link>
                ),
              )}
            </div>
          ))}
        </nav>
      </aside>
      <div className="user-stage">
        <header
          className="user-topbar"
          data-solid={!hasHeroCover || scrolled || showSidebar}
        >
          <div className="home-nav hidden lg:flex">
            <button
              type="button"
              className="ui-focus home-mark grid size-8 place-items-center rounded-full"
              aria-label={
                showSidebar ? "Tutup menu pengguna" : "Buka menu pengguna"
              }
              aria-expanded={showSidebar}
              aria-controls="user-sidebar-links"
              onClick={() => setShowSidebar(!showSidebar)}
            >
              {showSidebar ? (
                <X size={19} aria-hidden="true" />
              ) : (
                <WarisanMonogram inverse={isDarkTopbar} />
              )}
            </button>
            <DiscoveryBrand
              href="/beranda"
              variant="wordmark"
              inverse={isDarkTopbar}
            />
            {home ? (
              <HomeNavigation />
            ) : (
              <FeatureNavigation pathname={pathname} />
            )}
          </div>
          <div className="min-w-0 lg:hidden">
            <DiscoveryBrand
              href={userRoutes.beranda.href}
              inverse={isDarkTopbar}
            />
          </div>
          <div className="stitch-top-search">
            <PreviewSearch />
          </div>
          <div className="stitch-user-controls">
            {home && (
              <Link
                className="ui-focus hidden min-h-11 items-center gap-1.5 rounded-full px-1 text-xs font-medium lg:inline-flex"
                href="#lokasi-budaya"
              >
                <MapPin size={14} />
                Lokasi budaya
              </Link>
            )}
            <NotificationBellMenu />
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
                <Link
                  href={userRoutes.profil.href}
                  className="ui-focus stitch-side-link"
                  onClick={closeDetails}
                >
                  <DiscoveryIcon name="person" />
                  <span>Profil Saya</span>
                </Link>
                <Link
                  href={userRoutes.portofolio.href}
                  className="ui-focus stitch-side-link"
                  onClick={closeDetails}
                >
                  <DiscoveryIcon name="workspace_premium" />
                  <span>Portofolio</span>
                </Link>
                <Link
                  href="/pelaku-budaya"
                  className="ui-focus stitch-side-link"
                  onClick={closeDetails}
                >
                  <DiscoveryIcon name="explore" />
                  <span>Pelaku Budaya</span>
                </Link>
                <Link
                  href="/transaksi"
                  className="ui-focus stitch-side-link"
                  onClick={closeDetails}
                >
                  <DiscoveryIcon name="calendar_today" />
                  <span>Riwayat Transaksi</span>
                </Link>
                <Link
                  href="/profil/daftar-mitra"
                  className="ui-focus stitch-side-link"
                  onClick={closeDetails}
                >
                  <DiscoveryIcon name="handshake" />
                  <span>Daftar Mitra Budaya</span>
                </Link>
                <AuthForm mode="logout" />
              </div>
            </details>
          </div>
        </header>
        {children}
        <AssistantPopup />
        <UserMobileNavigation pathname={pathname} />
      </div>
    </div>
  );
}
