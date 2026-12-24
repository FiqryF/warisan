import {
  Award,
  BookOpen,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  ClipboardList,
  Compass,
  Database,
  Handshake,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Activity,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export interface AdminRouteItem {
  readonly label: string;
  readonly href: string;
  readonly icon: LucideIcon;
}

export const adminRoutes = {
  dashboard: {
    label: "Ringkasan",
    href: "/admin",
    icon: LayoutDashboard,
  },
  pengguna: {
    label: "Pengguna",
    href: "/admin/pengguna",
    icon: UsersRound,
  },
  mitra: {
    label: "Mitra & Verifikasi",
    href: "/admin/mitra",
    icon: Handshake,
  },
  budaya: {
    label: "Arsip Budaya",
    href: "/admin/budaya",
    icon: Compass,
  },
  pembelajaran: {
    label: "Materi Pembelajaran",
    href: "/admin/pembelajaran",
    icon: BookOpen,
  },
  kegiatan: {
    label: "Program & Workshop",
    href: "/admin/kegiatan",
    icon: CalendarDays,
  },
  ulasan: {
    label: "Ulasan & Laporan",
    href: "/admin/ulasan",
    icon: MessageSquare,
  },
  kompetensi: {
    label: "Evaluasi & Kompetensi",
    href: "/admin/kompetensi",
    icon: Award,
  },
  transaksi: {
    label: "Transaksi",
    href: "/admin/transaksi",
    icon: Wallet,
  },
  knowledgeBase: {
    label: "Knowledge Base AI",
    href: "/admin/knowledge-base",
    icon: Database,
  },
  aiMonitoring: {
    label: "AI Monitoring",
    href: "/admin/ai-monitoring",
    icon: Activity,
  },
  statistik: {
    label: "Statistik Platform",
    href: "/admin/statistik",
    icon: ChartNoAxesColumnIncreasing,
  },
  auditLogs: {
    label: "Audit Logs",
    href: "/admin/audit-logs",
    icon: ClipboardList,
  },
  pengaturan: {
    label: "Pengaturan",
    href: "/admin/pengaturan",
    icon: Settings,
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
