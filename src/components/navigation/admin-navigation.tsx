"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, X } from "lucide-react";
import { AuthForm } from "@/features/auth/components/form";
import {
  DiscoveryBrand,
  DiscoveryIcon,
} from "@/components/shared/discovery-ui";
import {
  adminMobileMoreRoutes,
  adminRouteGroups,
  adminRoutes,
  currentAdminRoute,
} from "@/config/admin-navigation";
import { cn } from "@/lib/utils/cn";

function AdminMobileNavigation({ pathname }: Readonly<{ pathname: string }>) {
  const active = currentAdminRoute(pathname);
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
        aria-label="Navigasi admin mobile"
      >
        <Link
          href={adminRoutes.dashboard.href}
          className="ui-focus flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-primary"
          aria-current={active?.mobileGroup === "Beranda" ? "page" : undefined}
        >
          <DiscoveryIcon name="home" />
          <span>Beranda</span>
        </Link>
        <Link
          href={adminRoutes.pengguna.href}
          className="ui-focus flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-primary"
          aria-current={active?.mobileGroup === "Pengguna" ? "page" : undefined}
        >
          <DiscoveryIcon name="person" />
          <span>Pengguna</span>
        </Link>
        <Link
          href={adminRoutes.budaya.href}
          className="ui-focus flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-primary"
          aria-current={active?.mobileGroup === "Moderasi" ? "page" : undefined}
        >
          <DiscoveryIcon name="explore" />
          <span>Moderasi</span>
        </Link>
        <Link
          href={adminRoutes.knowledgeBase.href}
          className="ui-focus flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-primary"
          aria-current={active?.mobileGroup === "AI" ? "page" : undefined}
        >
          <DiscoveryIcon name="auto_awesome" />
          <span>AI</span>
        </Link>
        <button
          type="button"
          className="ui-focus flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-primary"
          aria-haspopup="dialog"
          aria-controls="admin-navigation-sheet"
          aria-current={active?.mobileGroup === "Lainnya" ? "true" : undefined}
          onClick={() => sheet.current?.showModal()}
        >
          <DiscoveryIcon name="menu" />
          <span>Lainnya</span>
        </button>
      </nav>
      <dialog
        ref={sheet}
        id="admin-navigation-sheet"
        className="user-navigation-sheet"
        aria-labelledby="admin-navigation-sheet-title"
      >
        <div className="user-navigation-sheet-heading">
          <h2 id="admin-navigation-sheet-title">Menu Administrasi Lainnya</h2>
          <button
            type="button"
            className="ui-focus"
            aria-label="Tutup menu admin"
            onClick={() => sheet.current?.close()}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <ul>
          {adminMobileMoreRoutes.map(({ label, href, icon }) => (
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
      <aside className="user-sidebar" aria-label="Bilah samping administrator">
        <div className="user-side-brand">
          <DiscoveryBrand href={adminRoutes.dashboard.href} />
          <button
            className="ui-focus stitch-sidebar-toggle"
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={
              collapsed ? "Perluas bilah samping" : "Ringkas bilah samping"
            }
            aria-expanded={!collapsed}
            aria-controls="admin-sidebar-links"
          >
            <DiscoveryIcon name={collapsed ? "menu" : "menu_open"} />
          </button>
        </div>
        <nav aria-label="Navigasi admin desktop" id="admin-sidebar-links">
          {adminRouteGroups.map((group) => (
            <div className="user-side-group" key={group.title}>
              <p className="user-side-label stitch-sidebar-group">
                {group.title}
              </p>
              {group.routes.map(({ label, href, icon }) => (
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
            <DiscoveryBrand href={adminRoutes.dashboard.href} />
          </div>
          <div className="hidden items-center gap-2 lg:flex">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              <ShieldCheck size={14} aria-hidden="true" />
              Administrator WARISAN
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {email}
            </span>
          </div>
          <div className="stitch-user-controls">
            <details className="user-menu user-account">
              <summary
                className="ui-focus"
                aria-label="Menu akun administrator"
              >
                <span className="user-avatar" aria-hidden="true">
                  AD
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
        <AdminMobileNavigation pathname={pathname} />
      </div>
    </div>
  );
}
