"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Clock,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  X,
} from "lucide-react";
import { AuthForm } from "@/features/auth/components/form";
import { DiscoveryBrand } from "@/components/shared/discovery-ui";
import {
  adminRouteGroups,
  adminRoutes,
  currentAdminRoute,
} from "@/config/admin-navigation";
import type { AdminHeaderAlerts } from "@/features/admin-dashboard/server/overview";
import type { NotificationItem } from "@/features/notifications/schemas";
import { cn } from "@/lib/utils/cn";

const EMPTY_ALERTS: AdminHeaderAlerts = {
  pending_partners: 0,
  pending_cultures: 0,
  pending_courses: 0,
  pending_programs: 0,
  pending_reviews: 0,
  transactions_needs_review: 0,
  total_alerts: 0,
};

function alertCountForHref(href: string, alerts: AdminHeaderAlerts): number {
  switch (href) {
    case adminRoutes.mitra.href:
      return alerts.pending_partners;
    case adminRoutes.budaya.href:
      return alerts.pending_cultures;
    case adminRoutes.pembelajaran.href:
      return alerts.pending_courses;
    case adminRoutes.kegiatan.href:
      return alerts.pending_programs;
    case adminRoutes.ulasan.href:
      return alerts.pending_reviews;
    case adminRoutes.transaksi.href:
      return alerts.transactions_needs_review;
    default:
      return 0;
  }
}

function AdminLinks({
  activeHref,
  alerts,
  compact = false,
  onNavigate,
}: Readonly<{
  activeHref?: string;
  alerts: AdminHeaderAlerts;
  compact?: boolean;
  onNavigate?: () => void;
}>) {
  return adminRouteGroups.map((group) => (
    <div className="user-side-group" key={group.title}>
      {group.routes[0]?.href !== adminRoutes.dashboard.href && (
        <p className="user-side-label stitch-sidebar-group">{group.title}</p>
      )}
      {group.routes.map(({ label, href, icon: Icon }) => {
        const badgeCount = alertCountForHref(href, alerts);
        return (
          <Link
            key={href}
            href={href}
            className="ui-focus stitch-side-link"
            title={compact ? label : undefined}
            aria-current={activeHref === href ? "page" : undefined}
            onClick={onNavigate}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Icon
                size={16}
                strokeWidth={1.75}
                className="shrink-0"
                aria-hidden="true"
              />
              <span className="user-side-label truncate">{label}</span>
            </span>
            {badgeCount > 0 && (
              <span className="admin-nav-count shrink-0" aria-hidden="true">
                {badgeCount > 99 ? "99+" : badgeCount}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  ));
}

function AdminNotificationsMenu({
  alerts,
}: Readonly<{ alerts: AdminHeaderAlerts }>) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loaded, setLoaded] = useState(false);

  async function fetchNotifications() {
    try {
      const res = await fetch("/api/v1/notifications?page_size=5", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = (await res.json()) as {
        success?: boolean;
        data?: { items: NotificationItem[]; unread_count: number };
      };
      if (json.success && json.data) {
        setItems(json.data.items);
        setUnreadCount(json.data.unread_count);
      }
    } catch {
      // Ignore transient network errors in topbar bell
    } finally {
      setLoaded(true);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/v1/notifications?page_size=5", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          json: {
            success?: boolean;
            data?: { items: NotificationItem[]; unread_count: number };
          } | null,
        ) => {
          if (!active) return;
          if (json?.success && json.data) {
            setItems(json.data.items);
            setUnreadCount(json.data.unread_count);
          }
        },
      )
      .catch(() => {
        // Ignore transient errors
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleMarkRead(id: string) {
    const res = await fetch(`/api/v1/notifications/${id}/read`, {
      method: "PATCH",
    }).catch(() => null);
    if (!res?.ok) return;
    setItems((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, read_at: new Date().toISOString() } : n,
      ),
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  }

  const queueItems = [
    {
      label: "Pengajuan mitra menunggu",
      count: alerts.pending_partners,
      href: adminRoutes.mitra.href,
    },
    {
      label: "Arsip budaya menunggu moderasi",
      count: alerts.pending_cultures,
      href: adminRoutes.budaya.href,
    },
    {
      label: "Kursus bahasa menunggu moderasi",
      count: alerts.pending_courses,
      href: adminRoutes.pembelajaran.href,
    },
    {
      label: "Program & workshop menunggu",
      count: alerts.pending_programs,
      href: adminRoutes.kegiatan.href,
    },
    {
      label: "Ulasan menunggu peninjauan",
      count: alerts.pending_reviews,
      href: adminRoutes.ulasan.href,
    },
    {
      label: "Transaksi perlu pemeriksaan",
      count: alerts.transactions_needs_review,
      href: adminRoutes.transaksi.href,
    },
  ].filter((q) => q.count > 0);

  const totalBadge = alerts.total_alerts + unreadCount;

  return (
    <details
      className="user-menu admin-notifications"
      onToggle={(e) => {
        if ((e.currentTarget as HTMLDetailsElement).open) {
          void fetchNotifications();
        }
      }}
    >
      <summary
        className="ui-focus"
        aria-label={
          totalBadge > 0
            ? `Notifikasi admin (${totalBadge} perhatian)`
            : "Notifikasi admin"
        }
      >
        <Bell size={18} strokeWidth={1.8} aria-hidden="true" />
        {totalBadge > 0 && (
          <span className="admin-bell-badge" aria-hidden="true">
            {totalBadge > 99 ? "99+" : totalBadge}
          </span>
        )}
      </summary>
      <div className="user-dropdown grid gap-3">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <span className="text-xs font-bold text-primary">
            Notifikasi &amp; Antrean Admin
          </span>
          <Link
            href={adminRoutes.auditLogs.href}
            onClick={(e) =>
              e.currentTarget.closest("details")?.removeAttribute("open")
            }
            className="ui-focus text-xs font-semibold text-primary underline underline-offset-2"
          >
            Audit Logs
          </Link>
        </div>

        <section className="grid gap-1.5" aria-label="Perhatian operasional">
          <p className="stitch-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            Perhatian Operasional
          </p>
          {queueItems.length === 0 ? (
            <p className="rounded-md bg-surface-sage px-2.5 py-2 text-xs text-primary">
              Semua antrean moderasi dan verifikasi terkendali.
            </p>
          ) : (
            <ul className="grid gap-1">
              {queueItems.map((q) => (
                <li key={q.href}>
                  <Link
                    href={q.href}
                    className="ui-focus admin-dropdown-item"
                    onClick={(e) =>
                      e.currentTarget
                        .closest("details")
                        ?.removeAttribute("open")
                    }
                  >
                    <span className="min-w-0 truncate">{q.label}</span>
                    <span className="admin-badge admin-badge-gold shrink-0">
                      {q.count}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          className="grid gap-1.5 border-t border-border pt-2.5"
          aria-label="Notifikasi akun"
        >
          <p className="stitch-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            Notifikasi Akun
          </p>
          {!loaded ? (
            <p className="text-xs text-muted-foreground">Memuat...</p>
          ) : items.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Belum ada notifikasi akun terbaru.
            </p>
          ) : (
            <ul className="grid gap-1">
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href ?? adminRoutes.dashboard.href}
                    onClick={(e) => {
                      if (!item.read_at) void handleMarkRead(item.id);
                      e.currentTarget
                        .closest("details")
                        ?.removeAttribute("open");
                    }}
                    className={cn(
                      "ui-focus block rounded-md px-2.5 py-2 text-xs transition-colors",
                      item.read_at
                        ? "text-muted-foreground hover:bg-surface-warm"
                        : "bg-surface-sage text-foreground hover:bg-secondary",
                    )}
                  >
                    <p className="font-semibold text-primary">{item.title}</p>
                    <p className="line-clamp-2 text-[11px] text-muted-foreground">
                      {item.message}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </details>
  );
}

function AdminSidebarAccount({
  name,
  initials,
  collapsed,
  onNavigate,
}: Readonly<{
  name: string;
  initials: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}>) {
  const displayName = name || "Administrator";
  return (
    <Link
      href={adminRoutes.pengaturan.href}
      className="ui-focus admin-sidebar-account"
      title={collapsed ? `${displayName} — Administrator` : undefined}
      onClick={onNavigate}
    >
      <span className="admin-sidebar-avatar" aria-hidden="true">
        {initials}
      </span>
      <span className="admin-sidebar-account-text grid min-w-0 gap-0.5">
        <span className="truncate text-[13px] font-semibold leading-tight text-[#faf8f3]">
          {displayName}
        </span>
        <span className="truncate text-[11px] leading-tight text-[#94aea2]">
          Administrator · Sesi 2 jam
        </span>
      </span>
    </Link>
  );
}

function AdminMobileNavigation({
  activeHref,
  alerts,
  name,
  initials,
}: Readonly<{
  activeHref?: string;
  alerts: AdminHeaderAlerts;
  name: string;
  initials: string;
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
        type="button"
        className="ui-focus admin-icon-button"
        aria-label="Buka navigasi admin"
        aria-haspopup="dialog"
        aria-controls="admin-navigation-sheet"
        onClick={() => sheet.current?.showModal()}
      >
        <Menu size={20} aria-hidden="true" />
      </button>
      <dialog
        ref={sheet}
        id="admin-navigation-sheet"
        className="admin-navigation-sheet"
        aria-labelledby="admin-navigation-sheet-title"
        onClick={(e) => {
          if (e.target === sheet.current) sheet.current?.close();
        }}
      >
        <div className="admin-sheet-heading">
          <div id="admin-navigation-sheet-title" className="min-w-0">
            <DiscoveryBrand
              href={adminRoutes.dashboard.href}
              inverse
              ariaLabel="WARISAN Admin"
            />
          </div>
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
            alerts={alerts}
            onNavigate={() => sheet.current?.close()}
          />
        </nav>
        <AdminSidebarAccount
          name={name}
          initials={initials}
          onNavigate={() => sheet.current?.close()}
        />
      </dialog>
    </div>
  );
}

export function AdminDashboardLayout({
  name,
  email,
  alerts = EMPTY_ALERTS,
  children,
}: Readonly<{
  name: string;
  email: string;
  alerts?: AdminHeaderAlerts;
  children: ReactNode;
}>) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const active = currentAdminRoute(pathname);
  const activeGroup = active
    ? adminRouteGroups.find((g) => g.routes.some((r) => r.href === active.href))
    : undefined;
  const showGroupInBreadcrumb =
    activeGroup &&
    active &&
    activeGroup.title !== active.label &&
    activeGroup.title !== "Administrasi";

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
              <PanelLeftOpen size={17} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={17} aria-hidden="true" />
            )}
          </button>
        </div>
        <nav aria-label="Navigasi admin desktop" id="admin-sidebar-links">
          <AdminLinks
            activeHref={active?.href}
            alerts={alerts}
            compact={collapsed}
          />
        </nav>
        <AdminSidebarAccount
          name={name}
          initials={initials}
          collapsed={collapsed}
        />
      </aside>
      <div className="user-stage">
        <header className="user-topbar" data-solid="true">
          <div className="flex min-w-0 items-center gap-2 lg:hidden">
            <AdminMobileNavigation
              activeHref={active?.href}
              alerts={alerts}
              name={name}
              initials={initials}
            />
            <DiscoveryBrand href={adminRoutes.dashboard.href} />
          </div>
          <nav
            aria-label="Lokasi halaman admin"
            className="admin-breadcrumb hidden lg:flex"
          >
            <Link href={adminRoutes.dashboard.href} className="ui-focus">
              Administrasi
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
              {active?.label ?? "Admin"}
            </span>
          </nav>
          <div className="stitch-user-controls">
            <AdminNotificationsMenu alerts={alerts} />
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
                <ChevronDown size={15} aria-hidden="true" />
              </summary>
              <div className="user-dropdown grid gap-3">
                <div className="grid gap-1 border-b border-border pb-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="break-words text-sm font-bold text-primary">
                      {name || "Administrator"}
                    </p>
                    <span className="admin-badge admin-badge-success">
                      Administrator
                    </span>
                  </div>
                  <p className="break-all text-xs text-muted-foreground">
                    {email}
                  </p>
                </div>
                <div className="grid gap-1">
                  <Link
                    href={adminRoutes.pengaturan.href}
                    className="ui-focus admin-dropdown-item"
                    onClick={(e) =>
                      e.currentTarget
                        .closest("details")
                        ?.removeAttribute("open")
                    }
                  >
                    <span className="flex items-center gap-2">
                      <Settings size={15} aria-hidden="true" />
                      Pengaturan Platform
                    </span>
                  </Link>
                  <p className="flex items-center gap-2 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                    <Clock size={13} className="shrink-0" aria-hidden="true" />
                    Sesi keluar otomatis setelah 2 jam tidak aktif
                  </p>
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
