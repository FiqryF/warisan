"use client";

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { AuthForm } from "@/features/auth/components/form";
import { NotificationBellMenu } from "@/features/notifications/components/notification-bell";
import {
  DiscoveryBrand,
  DiscoveryIcon,
} from "@/components/shared/discovery-ui";
import {
  currentPartnerRoute,
  partnerAccountRoutes,
  partnerMobileMoreRoutes,
  partnerPrimaryRoutes,
  partnerRoutes,
} from "@/config/partner-navigation";
import { cn } from "@/lib/utils/cn";

function closeDetails(event: MouseEvent<HTMLAnchorElement>) {
  event.currentTarget.closest("details")?.removeAttribute("open");
}

function PartnerMobileNavigation({ pathname }: Readonly<{ pathname: string }>) {
  const active = currentPartnerRoute(pathname);
  const sheet = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const desktop = globalThis.matchMedia("(min-width: 64rem)");
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) sheet.current?.close();
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-background/95 px-1 py-1.5 backdrop-blur lg:hidden"
        aria-label="Navigasi mitra mobile"
      >
        <Link
          href={partnerRoutes.ringkasan.href}
          className="ui-focus flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-primary"
          aria-current={active?.mobileGroup === "Beranda" ? "page" : undefined}
        >
          <DiscoveryIcon name="home" />
          <span>Beranda</span>
        </Link>
        <Link
          href={partnerRoutes.regenerasi.href}
          className="ui-focus flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-primary"
          aria-current={active?.mobileGroup === "Program" ? "page" : undefined}
        >
          <DiscoveryIcon name="handshake" />
          <span>Program</span>
        </Link>
        <Link
          href={partnerRoutes.workshop.href}
          className="ui-focus flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-primary"
          aria-current={active?.mobileGroup === "Workshop" ? "page" : undefined}
        >
          <DiscoveryIcon name="calendar_today" />
          <span>Workshop</span>
        </Link>
        <Link
          href={partnerRoutes.peserta.href}
          className="ui-focus flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-primary"
          aria-current={active?.mobileGroup === "Peserta" ? "page" : undefined}
        >
          <DiscoveryIcon name="person" />
          <span>Peserta</span>
        </Link>
        <button
          type="button"
          className="ui-focus flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-primary"
          aria-haspopup="dialog"
          aria-controls="partner-navigation-sheet"
          aria-current={active?.mobileGroup === "Lainnya" ? "true" : undefined}
          onClick={() => sheet.current?.showModal()}
        >
          <DiscoveryIcon name="menu" />
          <span>Lainnya</span>
        </button>
      </nav>
      <dialog
        ref={sheet}
        id="partner-navigation-sheet"
        className="user-navigation-sheet"
        aria-labelledby="partner-navigation-sheet-title"
      >
        <div className="user-navigation-sheet-heading">
          <h2 id="partner-navigation-sheet-title">Menu Mitra Lainnya</h2>
          <button
            type="button"
            className="ui-focus"
            aria-label="Tutup menu mitra"
            onClick={() => sheet.current?.close()}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <ul>
          {partnerMobileMoreRoutes.map(({ label, href, icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="ui-focus stitch-side-link"
                aria-current={active?.href === href ? "page" : undefined}
                onClick={() => sheet.current?.close()}
              >
                <DiscoveryIcon name={icon} />
                <span>{label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </dialog>
    </>
  );
}

export function PartnerDashboardLayout({
  name,
  organizationName,
  children,
}: Readonly<{
  name: string;
  organizationName?: string | null;
  children: ReactNode;
}>) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const active = currentPartnerRoute(pathname);
  const displayName = organizationName || name || "Mitra WARISAN";
  const nameParts = displayName.trim().split(/\s+/u);
  const shortName = nameParts[0] || "Mitra";
  const initials =
    nameParts
      .slice(0, 2)
      .map((part) => Array.from(part)[0] ?? "")
      .join("")
      .toLocaleUpperCase("id") || "M";

  return (
    <div
      className={cn(
        "stitch-page user-discovery",
        collapsed && "user-discovery-collapsed",
      )}
    >
      <a
        href="#main-content"
        className="ui-focus sr-only focus:not-sr-only focus:fixed focus:z-[120] focus:rounded-md focus:bg-background focus:p-3"
      >
        Lewati ke konten
      </a>
      <aside className="user-sidebar" aria-label="Bilah samping mitra">
        <div className="user-side-brand">
          <DiscoveryBrand href={partnerRoutes.ringkasan.href} />
          <button
            className="ui-focus stitch-sidebar-toggle"
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={
              collapsed ? "Perluas bilah samping" : "Ringkas bilah samping"
            }
            aria-expanded={!collapsed}
            aria-controls="partner-sidebar-links"
          >
            <DiscoveryIcon name={collapsed ? "menu" : "menu_open"} />
          </button>
        </div>
        <nav aria-label="Navigasi mitra desktop" id="partner-sidebar-links">
          {[partnerPrimaryRoutes, partnerAccountRoutes].map((routes, index) => (
            <div className="user-side-group" key={routes[0].href}>
              <p className="user-side-label stitch-sidebar-group">
                {index === 0 ? "Operasional Mitra" : "Laporan & Akun"}
              </p>
              {routes.map(({ label, href, icon }) => (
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
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <div className="user-stage">
        <header className="user-topbar" data-solid="true">
          <div className="min-w-0 lg:hidden">
            <DiscoveryBrand href={partnerRoutes.ringkasan.href} />
          </div>
          <div className="hidden items-center gap-2 lg:flex">
            <span className="rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              Dasbor Mitra Terverifikasi
            </span>
            <span className="truncate text-sm font-semibold text-foreground">
              {displayName}
            </span>
          </div>
          <div className="stitch-user-controls">
            <NotificationBellMenu />
            <details className="user-menu user-account">
              <summary className="ui-focus" aria-label="Menu akun mitra">
                <span className="user-avatar" aria-hidden="true">
                  {initials}
                </span>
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
                  {displayName}
                </p>
                <Link
                  href={partnerRoutes.profil.href}
                  className="ui-focus stitch-side-link"
                  onClick={closeDetails}
                >
                  <DiscoveryIcon name="person" />
                  <span>Profil &amp; Verifikasi Mitra</span>
                </Link>
                <Link
                  href={partnerRoutes.notifikasi.href}
                  className="ui-focus stitch-side-link"
                  onClick={closeDetails}
                >
                  <DiscoveryIcon name="notifications" />
                  <span>Notifikasi Mitra</span>
                </Link>
                <AuthForm mode="logout" />
              </div>
            </details>
          </div>
        </header>
        {children}
        <PartnerMobileNavigation pathname={pathname} />
      </div>
    </div>
  );
}
