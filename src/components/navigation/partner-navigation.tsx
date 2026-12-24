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
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  UserRound,
  X,
} from "lucide-react";
import { AuthForm } from "@/features/auth/components/form";
import { NotificationBellMenu } from "@/features/notifications/components/notification-bell";
import { DiscoveryBrand } from "@/components/shared/discovery-ui";
import {
  currentPartnerRoute,
  partnerAccountRoutes,
  partnerPrimaryRoutes,
  partnerRoutes,
} from "@/config/partner-navigation";
import { cn } from "@/lib/utils/cn";

function closeDetails(event: MouseEvent<HTMLAnchorElement>) {
  event.currentTarget.closest("details")?.removeAttribute("open");
}

function PartnerLinks({
  activeHref,
  collapsed,
  onNavigate,
}: Readonly<{
  activeHref?: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}>) {
  return [partnerPrimaryRoutes, partnerAccountRoutes].map((routes, index) => (
    <div className="user-side-group" key={routes[0].href}>
      <p className="user-side-label stitch-sidebar-group">
        {index === 0 ? "Operasional" : "Laporan & Akun"}
      </p>
      {routes.map(({ label, href, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className="ui-focus stitch-side-link"
          title={collapsed ? label : undefined}
          aria-current={activeHref === href ? "page" : undefined}
          onClick={onNavigate}
        >
          <Icon
            size={18}
            strokeWidth={1.75}
            className="shrink-0"
            aria-hidden="true"
          />
          <span className="user-side-label">{label}</span>
        </Link>
      ))}
    </div>
  ));
}

function PartnerMobileNavigation({
  activeHref,
}: Readonly<{ activeHref?: string }>) {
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
    <div className="lg:hidden">
      <button
        className="ui-focus partner-icon-button"
        type="button"
        aria-label="Buka navigasi mitra"
        aria-haspopup="dialog"
        aria-controls="partner-navigation-sheet"
        onClick={() => sheet.current?.showModal()}
      >
        <Menu size={21} aria-hidden="true" />
      </button>
      <dialog
        ref={sheet}
        id="partner-navigation-sheet"
        className="partner-navigation-sheet"
        aria-labelledby="partner-menu-title"
      >
        <div className="partner-sheet-heading">
          <h2 id="partner-menu-title">Navigasi Mitra</h2>
          <button
            className="ui-focus partner-icon-button"
            type="button"
            aria-label="Tutup navigasi mitra"
            onClick={() => sheet.current?.close()}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Navigasi mitra mobile">
          <PartnerLinks
            activeHref={activeHref}
            onNavigate={() => sheet.current?.close()}
          />
        </nav>
      </dialog>
    </div>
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
        "stitch-page user-discovery partner-console",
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
            onClick={() => setCollapsed((value) => !value)}
            aria-label={
              collapsed ? "Perluas bilah samping" : "Ringkas bilah samping"
            }
            aria-expanded={!collapsed}
            aria-controls="partner-sidebar-links"
          >
            {collapsed ? (
              <PanelLeftOpen size={18} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={18} aria-hidden="true" />
            )}
          </button>
        </div>
        <nav aria-label="Navigasi mitra desktop" id="partner-sidebar-links">
          <PartnerLinks activeHref={active?.href} collapsed={collapsed} />
        </nav>
      </aside>
      <div className="user-stage">
        <header className="user-topbar" data-solid="true">
          <div className="flex min-w-0 items-center gap-1 lg:hidden">
            <PartnerMobileNavigation activeHref={active?.href} />
            <DiscoveryBrand href={partnerRoutes.ringkasan.href} />
          </div>
          <nav
            aria-label="Lokasi halaman mitra"
            className="hidden min-w-0 items-center gap-2 text-sm lg:flex"
          >
            <Link
              className="ui-focus inline-flex min-h-11 items-center font-semibold text-muted-foreground hover:underline"
              href={partnerRoutes.ringkasan.href}
            >
              Ruang Mitra
            </Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page" className="font-semibold">
              {active?.label ?? "Mitra"}
            </span>
          </nav>
          <div className="stitch-user-controls">
            <NotificationBellMenu inboxHref={partnerRoutes.notifikasi.href} />
            <details className="user-menu user-account">
              <summary className="ui-focus" aria-label="Menu akun mitra">
                <span className="user-avatar" aria-hidden="true">
                  {initials}
                </span>
                <span className="hidden max-w-36 truncate lg:block">
                  {shortName}
                </span>
                <ChevronDown size={15} aria-hidden="true" />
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
                  <UserRound size={18} aria-hidden="true" />
                  <span>Profil &amp; Verifikasi Mitra</span>
                </Link>
                <Link
                  href={partnerRoutes.notifikasi.href}
                  className="ui-focus stitch-side-link"
                  onClick={closeDetails}
                >
                  <Bell size={18} aria-hidden="true" />
                  <span>Notifikasi Mitra</span>
                </Link>
                <AuthForm mode="logout" />
              </div>
            </details>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
