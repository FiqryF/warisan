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
  Plus,
  UserRound,
  X,
} from "lucide-react";
import { AuthForm } from "@/features/auth/components/form";
import { NotificationBellMenu } from "@/features/notifications/components/notification-bell";
import { DiscoveryBrand } from "@/components/shared/discovery-ui";
import {
  currentPartnerRoute,
  partnerRouteGroups,
  partnerRoutes,
} from "@/config/partner-navigation";
import {
  PARTNER_STATUS_LABELS,
  PARTNER_TYPE_LABELS,
} from "@/features/partners/schemas";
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
  return partnerRouteGroups.map((group, index) => (
    <div className="user-side-group" key={group.title}>
      {index > 0 && (
        <p className="user-side-label stitch-sidebar-group">{group.title}</p>
      )}
      {group.routes.map(({ label, href, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className="ui-focus stitch-side-link"
          title={collapsed ? label : undefined}
          aria-current={activeHref === href ? "page" : undefined}
          onClick={onNavigate}
        >
          <Icon
            size={17}
            strokeWidth={1.8}
            className="shrink-0"
            aria-hidden="true"
          />
          <span className="user-side-label truncate">{label}</span>
        </Link>
      ))}
    </div>
  ));
}

function PartnerIdentityCard({
  displayName,
  initials,
  statusLabel,
  isVerified,
  typeLabel,
}: Readonly<{
  displayName: string;
  initials: string;
  statusLabel: string;
  isVerified: boolean;
  typeLabel?: string;
}>) {
  return (
    <div className="partner-identity-card" title={displayName}>
      <span className="partner-identity-avatar" aria-hidden="true">
        {initials}
      </span>
      <div className="partner-identity-text grid min-w-0 gap-0.5">
        <p className="truncate text-xs font-bold text-[#faf8f3]">
          {displayName}
        </p>
        <p
          className={cn(
            "partner-identity-status truncate",
            !isVerified && "partner-identity-status-pending",
          )}
        >
          {statusLabel}
        </p>
        {typeLabel && (
          <p className="truncate text-[10.5px] text-[#9eb8ab]">{typeLabel}</p>
        )}
      </div>
    </div>
  );
}

function PartnerMobileNavigation({
  activeHref,
  displayName,
  initials,
  statusLabel,
  isVerified,
  typeLabel,
}: Readonly<{
  activeHref?: string;
  displayName: string;
  initials: string;
  statusLabel: string;
  isVerified: boolean;
  typeLabel?: string;
}>) {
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
        <Menu size={20} aria-hidden="true" />
      </button>
      <dialog
        ref={sheet}
        id="partner-navigation-sheet"
        className="partner-navigation-sheet"
        aria-labelledby="partner-menu-title"
        onClick={(event) => {
          if (event.target === sheet.current) sheet.current?.close();
        }}
      >
        <div className="partner-sheet-heading">
          <div id="partner-menu-title" className="min-w-0">
            <DiscoveryBrand
              href={partnerRoutes.ringkasan.href}
              inverse
              ariaLabel="WARISAN Studio Mitra"
            />
          </div>
          <button
            className="ui-focus partner-icon-button"
            type="button"
            aria-label="Tutup navigasi mitra"
            onClick={() => sheet.current?.close()}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <p className="partner-studio-tag mt-2">Studio Mitra</p>
        <PartnerIdentityCard
          displayName={displayName}
          initials={initials}
          statusLabel={statusLabel}
          isVerified={isVerified}
          typeLabel={typeLabel}
        />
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
  email,
  organizationName,
  partnerStatus,
  partnerType,
  children,
}: Readonly<{
  name: string;
  email?: string;
  organizationName?: string | null;
  partnerStatus?: string | null;
  partnerType?: string | null;
  children: ReactNode;
}>) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const active = currentPartnerRoute(pathname);
  const activeGroup = active
    ? partnerRouteGroups.find((g) =>
        g.routes.some((r) => r.href === active.href),
      )
    : undefined;
  const showGroupInBreadcrumb =
    activeGroup &&
    active &&
    activeGroup.title !== "Utama" &&
    activeGroup.title !== active.label;

  const displayName = organizationName || name || "Mitra WARISAN";
  const nameParts = displayName.trim().split(/\s+/u);
  const shortName = nameParts[0] || "Mitra";
  const initials =
    nameParts
      .slice(0, 2)
      .map((part) => Array.from(part)[0] ?? "")
      .join("")
      .toLocaleUpperCase("id") || "M";

  const isVerified = partnerStatus === "verified";
  const statusLabel = partnerStatus
    ? (PARTNER_STATUS_LABELS[partnerStatus] ?? partnerStatus)
    : "Akun Mitra";
  const typeLabel = partnerType
    ? (PARTNER_TYPE_LABELS[partnerType] ?? partnerType)
    : undefined;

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
          <DiscoveryBrand
            href={partnerRoutes.ringkasan.href}
            inverse
            ariaLabel="WARISAN Studio Mitra"
          />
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
              <PanelLeftOpen size={17} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={17} aria-hidden="true" />
            )}
          </button>
        </div>
        <p className="partner-studio-tag">Studio Mitra</p>
        <PartnerIdentityCard
          displayName={displayName}
          initials={initials}
          statusLabel={statusLabel}
          isVerified={isVerified}
          typeLabel={typeLabel}
        />
        <nav aria-label="Navigasi mitra desktop" id="partner-sidebar-links">
          <PartnerLinks activeHref={active?.href} collapsed={collapsed} />
        </nav>
        <div className="partner-sidebar-footer">
          <p className="font-semibold text-[#faf8f3]">Ruang Pelaku Budaya</p>
          <p>Kelola kegiatan, peserta, dan dampak pelestarian.</p>
        </div>
      </aside>
      <div className="user-stage">
        <header className="user-topbar" data-solid="true">
          <div className="flex min-w-0 items-center gap-1.5 lg:hidden">
            <PartnerMobileNavigation
              activeHref={active?.href}
              displayName={displayName}
              initials={initials}
              statusLabel={statusLabel}
              isVerified={isVerified}
              typeLabel={typeLabel}
            />
            <DiscoveryBrand href={partnerRoutes.ringkasan.href} />
          </div>
          <nav
            aria-label="Lokasi halaman mitra"
            className="partner-breadcrumb hidden lg:flex"
          >
            <Link href={partnerRoutes.ringkasan.href} className="ui-focus">
              Ruang Mitra
            </Link>
            {showGroupInBreadcrumb && (
              <>
                <ChevronRight
                  size={14}
                  className="shrink-0 opacity-60"
                  aria-hidden="true"
                />
                <span className="truncate">{activeGroup.title}</span>
              </>
            )}
            <ChevronRight
              size={14}
              className="shrink-0 opacity-60"
              aria-hidden="true"
            />
            <span aria-current="page" className="truncate">
              {active?.label ?? "Mitra"}
            </span>
          </nav>
          <div className="stitch-user-controls">
            {pathname !== partnerRoutes.ringkasan.href && (
              <>
                <Link
                  href={`${partnerRoutes.regenerasi.href}?buat=1`}
                  className="ui-focus partner-topbar-secondary hidden xl:inline-flex"
                >
                  <Plus size={14} aria-hidden="true" />
                  Program
                </Link>
                <Link
                  href={`${partnerRoutes.workshop.href}?buat=1`}
                  className="ui-focus partner-topbar-cta hidden xl:inline-flex"
                >
                  <Plus size={15} aria-hidden="true" />
                  Workshop Baru
                </Link>
              </>
            )}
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
              <div className="user-dropdown grid gap-3">
                <div className="grid gap-1 border-b border-border pb-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="break-words text-sm font-bold text-foreground">
                      {displayName}
                    </p>
                    <span
                      className={cn(
                        "partner-badge",
                        isVerified
                          ? "partner-badge-success"
                          : "partner-badge-warning",
                      )}
                    >
                      <span className="partner-badge-dot" aria-hidden="true" />
                      {statusLabel}
                    </span>
                  </div>
                  {email && (
                    <p className="break-all text-xs text-muted-foreground">
                      {email}
                    </p>
                  )}
                </div>
                <div className="grid gap-1">
                  <Link
                    href={partnerRoutes.profil.href}
                    className="ui-focus partner-dropdown-item"
                    onClick={closeDetails}
                  >
                    <span className="flex items-center gap-2">
                      <UserRound size={15} aria-hidden="true" />
                      Profil &amp; Verifikasi Mitra
                    </span>
                  </Link>
                  <Link
                    href={partnerRoutes.notifikasi.href}
                    className="ui-focus partner-dropdown-item"
                    onClick={closeDetails}
                  >
                    <span className="flex items-center gap-2">
                      <Bell size={15} aria-hidden="true" />
                      Notifikasi Mitra
                    </span>
                  </Link>
                </div>
                <div className="border-t border-border pt-2">
                  <AuthForm mode="logout" />
                </div>
              </div>
            </details>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
