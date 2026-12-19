import type { ComponentProps } from "react";
import type { DiscoveryIcon } from "@/components/shared/discovery-ui";

export type AdminIconName = ComponentProps<typeof DiscoveryIcon>["name"];

export interface AdminRouteItem {
  readonly label: string;
  readonly href: string;
  readonly icon: AdminIconName;
  readonly mobileGroup: "Beranda" | "Pengguna" | "Moderasi" | "AI" | "Lainnya";
}

export const adminRoutes = {
  dashboard: {
    label: "Ringkasan",
    href: "/admin",
    icon: "home",
    mobileGroup: "Beranda",
  },
  pengguna: {
    label: "Pengguna",
    href: "/admin/pengguna",
    icon: "person",
    mobileGroup: "Pengguna",
  },
  mitra: {
    label: "Mitra & Verifikasi",
    href: "/admin/mitra",
    icon: "handshake",
    mobileGroup: "Pengguna",
  },
  budaya: {
    label: "Arsip Budaya",
    href: "/admin/budaya",
    icon: "explore",
    mobileGroup: "Moderasi",
  },
  pembelajaran: {
    label: "Materi Pembelajaran",
    href: "/admin/pembelajaran",
    icon: "menu_book",
    mobileGroup: "Moderasi",
  },
  kegiatan: {
    label: "Program & Workshop",
    href: "/admin/kegiatan",
    icon: "calendar_today",
    mobileGroup: "Moderasi",
  },
  ulasan: {
    label: "Ulasan & Laporan",
    href: "/admin/ulasan",
    icon: "bookmark",
    mobileGroup: "Moderasi",
  },
  kompetensi: {
    label: "Evaluasi & Kompetensi",
    href: "/admin/kompetensi",
    icon: "workspace_premium",
    mobileGroup: "Lainnya",
  },
  transaksi: {
    label: "Transaksi",
    href: "/admin/transaksi",
    icon: "calendar_today",
    mobileGroup: "Lainnya",
  },
  knowledgeBase: {
    label: "Knowledge Base AI",
    href: "/admin/knowledge-base",
    icon: "auto_awesome",
    mobileGroup: "AI",
  },
  aiMonitoring: {
    label: "AI Monitoring",
    href: "/admin/ai-monitoring",
    icon: "auto_awesome",
    mobileGroup: "AI",
  },
  statistik: {
    label: "Statistik Platform",
    href: "/admin/statistik",
    icon: "explore",
    mobileGroup: "Lainnya",
  },
  auditLogs: {
    label: "Audit Logs",
    href: "/admin/audit-logs",
    icon: "notifications",
    mobileGroup: "Lainnya",
  },
  pengaturan: {
    label: "Pengaturan",
    href: "/admin/pengaturan",
    icon: "menu",
    mobileGroup: "Lainnya",
  },
} as const satisfies Record<string, AdminRouteItem>;

export const adminRouteGroups: readonly {
  readonly title: string;
  readonly routes: readonly AdminRouteItem[];
}[] = [
  {
    title: "Ringkasan",
    routes: [adminRoutes.dashboard],
  },
  {
    title: "Manajemen Pengguna",
    routes: [adminRoutes.pengguna, adminRoutes.mitra],
  },
  {
    title: "Manajemen Konten",
    routes: [
      adminRoutes.budaya,
      adminRoutes.pembelajaran,
      adminRoutes.kegiatan,
      adminRoutes.ulasan,
    ],
  },
  {
    title: "Operasional",
    routes: [adminRoutes.kompetensi, adminRoutes.transaksi],
  },
  {
    title: "AI & Pengetahuan",
    routes: [adminRoutes.knowledgeBase, adminRoutes.aiMonitoring],
  },
  {
    title: "Administrasi",
    routes: [
      adminRoutes.statistik,
      adminRoutes.auditLogs,
      adminRoutes.pengaturan,
    ],
  },
];

export const adminMobileMoreRoutes: readonly AdminRouteItem[] = [
  adminRoutes.mitra,
  adminRoutes.pembelajaran,
  adminRoutes.kegiatan,
  adminRoutes.ulasan,
  adminRoutes.kompetensi,
  adminRoutes.transaksi,
  adminRoutes.aiMonitoring,
  adminRoutes.statistik,
  adminRoutes.auditLogs,
  adminRoutes.pengaturan,
];

export function currentAdminRoute(
  pathname: string,
): AdminRouteItem | undefined {
  if (pathname === "/admin") return adminRoutes.dashboard;
  const all = adminRouteGroups.flatMap((g) => g.routes);
  return all.find(
    (route) =>
      route.href !== "/admin" &&
      (pathname === route.href || pathname.startsWith(`${route.href}/`)),
  );
}
