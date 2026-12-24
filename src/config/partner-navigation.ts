import {
  Award,
  Bell,
  BookOpen,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  Compass,
  Handshake,
  LayoutDashboard,
  UserRound,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
export interface PartnerRouteItem {
  readonly label: string;
  readonly href: string;
  readonly icon: LucideIcon;
}

export const partnerRoutes = {
  ringkasan: {
    label: "Ringkasan",
    href: "/mitra",
    icon: LayoutDashboard,
  },
  profil: {
    label: "Profil Mitra",
    href: "/mitra/profil",
    icon: UserRound,
  },
  kontenBudaya: {
    label: "Konten Budaya",
    href: "/mitra/konten-budaya",
    icon: Compass,
  },
  pembelajaran: {
    label: "Materi Pembelajaran",
    href: "/mitra/pembelajaran",
    icon: BookOpen,
  },
  regenerasi: {
    label: "Program Regenerasi",
    href: "/mitra/regenerasi",
    icon: Handshake,
  },
  workshop: {
    label: "Workshop",
    href: "/mitra/workshop",
    icon: CalendarDays,
  },
  peserta: {
    label: "Peserta",
    href: "/mitra/peserta",
    icon: UsersRound,
  },
  evaluasi: {
    label: "Evaluasi Kompetensi",
    href: "/mitra/evaluasi",
    icon: Award,
  },
  transaksi: {
    label: "Transaksi & Penghasilan",
    href: "/mitra/transaksi",
    icon: Wallet,
  },
  statistik: {
    label: "Statistik & Dampak",
    href: "/mitra/statistik",
    icon: ChartNoAxesColumnIncreasing,
  },
  notifikasi: {
    label: "Notifikasi",
    href: "/mitra/notifikasi",
    icon: Bell,
  },
} as const satisfies Record<string, PartnerRouteItem>;

export const partnerPrimaryRoutes: readonly PartnerRouteItem[] = [
  partnerRoutes.ringkasan,
  partnerRoutes.kontenBudaya,
  partnerRoutes.pembelajaran,
  partnerRoutes.regenerasi,
  partnerRoutes.workshop,
  partnerRoutes.peserta,
  partnerRoutes.evaluasi,
];

export const partnerAccountRoutes: readonly PartnerRouteItem[] = [
  partnerRoutes.transaksi,
  partnerRoutes.statistik,
  partnerRoutes.profil,
  partnerRoutes.notifikasi,
];

export function currentPartnerRoute(
  pathname: string,
): PartnerRouteItem | undefined {
  const all = [...partnerPrimaryRoutes, ...partnerAccountRoutes];
  if (pathname === "/mitra") return partnerRoutes.ringkasan;
  return all.find(
    (route) =>
      route.href !== "/mitra" &&
      (pathname === route.href || pathname.startsWith(`${route.href}/`)),
  );
}
