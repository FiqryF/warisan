"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import { AuthForm } from "@/features/auth/components/form";
import { DiscoveryBrand } from "@/components/shared/discovery-ui";
import {
  adminRouteGroups,
  adminRoutes,
  currentAdminRoute,
} from "@/config/admin-navigation";
import { cn } from "@/lib/utils/cn";

function AdminLinks({
  activeHref,
  compact = false,
  onNavigate,
}: Readonly<{
  activeHref?: string;
  compact?: boolean;
  onNavigate?: () => void;
}>) {
  return adminRouteGroups.map((group) => (
    <div className="user-side-group" key={group.title}>
      {group.routes[0]?.href !== adminRoutes.dashboard.href && (
        <p className="user-side-label stitch-sidebar-group">{group.title}</p>
      )}
      {group.routes.map(({ label, href, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className="ui-focus stitch-side-link"
          title={compact ? label : undefined}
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

function AdminMobileNavigation({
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
        type="button"
        className="ui-focus admin-icon-button"
        aria-label="Buka navigasi admin"
        aria-haspopup="dialog"
        aria-controls="admin-navigation-sheet"
        onClick={() => sheet.current?.showModal()}
      >
        <Menu size={21} aria-hidden="true" />
      </button>
      <dialog
        ref={sheet}
        id="admin-navigation-sheet"
        className="admin-navigation-sheet"
        aria-labelledby="admin-navigation-sheet-title"
      >
        <div className="admin-sheet-heading">
          <h2 id="admin-navigation-sheet-title">Navigasi Admin</h2>
          <button
            className="ui-focus admin-icon-button"
            type="button"
            aria-label="Tutup menu admin"
            onClick={() => sheet.current?.close()}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Navigasi admin mobile">
          <AdminLinks
            activeHref={activeHref}
            onNavigate={() => sheet.current?.close()}
          />
        </nav>
      </dialog>
    </div>
  );
}

export function AdminDashboardLayout({
  name,
  email,
  children,
}: Readonly<{
  name: string;
  email: string;
  children: ReactNode;
}>) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const active = currentAdminRoute(pathname);
  const shortName = name.trim().split(/\s+/u)[0] || "Admin";
  const initials =
    name
      .trim()
      .split(/\s+/u)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "AD";

  return (
    <div
      className={cn(
        "stitch-page user-discovery admin-console",
        collapsed && "user-discovery-collapsed",
      )}
    >
      <a
        href="#main-content"
        className="ui-focus sr-only focus:not-sr-only focus:fixed focus:z-[120] focus:rounded-md focus:bg-background focus:p-3"
      >
        Lewati ke konten
      </a>
      <aside className="user-sidebar" aria-label="Bilah samping administrator">
        <div className="user-side-brand">
          <DiscoveryBrand
            href={adminRoutes.dashboard.href}
            inverse
            ariaLabel="WARISAN Admin"
          />
          <button
            className="ui-focus stitch-sidebar-toggle"
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={
              collapsed ? "Perluas bilah samping" : "Ringkas bilah samping"
            }
            aria-expanded={!collapsed}
            aria-controls="admin-sidebar-links"
          >
            {collapsed ? (
              <PanelLeftOpen size={18} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={18} aria-hidden="true" />
            )}
          </button>
        </div>
        <nav aria-label="Navigasi admin desktop" id="admin-sidebar-links">
          <AdminLinks activeHref={active?.href} compact={collapsed} />
        </nav>
      </aside>
      <div className="user-stage">
        <header className="user-topbar" data-solid="true">
          <div className="flex min-w-0 items-center gap-2 lg:hidden">
            <AdminMobileNavigation activeHref={active?.href} />
            <DiscoveryBrand href={adminRoutes.dashboard.href} />
          </div>
          <nav
            aria-label="Lokasi halaman admin"
            className="admin-breadcrumb hidden items-center gap-2 lg:flex"
          >
            <Link
              href={adminRoutes.dashboard.href}
              className="ui-focus inline-flex items-center gap-2"
            >
              Administrasi
            </Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">{active?.label ?? "Admin"}</span>
          </nav>
          <div className="stitch-user-controls">
            <details className="user-menu user-account">
              <summary
                className="ui-focus"
                aria-label="Menu akun administrator"
              >
                <span className="user-avatar" aria-hidden="true">
                  {initials}
                </span>
                <span className="hidden max-w-36 truncate lg:block">
                  {shortName}
                </span>
                <ChevronDown size={16} aria-hidden="true" />
              </summary>
              <div className="user-dropdown grid gap-2">
                <p className="break-words border-b border-border pb-2 text-sm font-bold text-primary">
                  {name || "Administrator"}
                </p>
                <p className="break-all text-xs text-muted-foreground">
                  {email}
                </p>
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
