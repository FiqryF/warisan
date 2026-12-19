import type { ComponentProps } from "react";
import type { DiscoveryIcon } from "@/components/shared/discovery-ui";

export type PartnerIconName = ComponentProps<typeof DiscoveryIcon>["name"];

export interface PartnerRouteItem {
  readonly label: string;
  readonly href: string;
  readonly icon: PartnerIconName;
  readonly mobileGroup:
    "Beranda" | "Program" | "Workshop" | "Peserta" | "Lainnya";
}

export const partnerRoutes = {
  ringkasan: {
    label: "Ringkasan",
    href: "/mitra",
    icon: "home",
    mobileGroup: "Beranda",
  },
  profil: {
    label: "Profil Mitra",
    href: "/mitra/profil",
    icon: "person",
    mobileGroup: "Lainnya",
  },
  kontenBudaya: {
    label: "Konten Budaya",
    href: "/mitra/konten-budaya",
    icon: "explore",
    mobileGroup: "Lainnya",
  },
  pembelajaran: {
    label: "Materi Pembelajaran",
    href: "/mitra/pembelajaran",
    icon: "menu_book",
    mobileGroup: "Lainnya",
  },
  regenerasi: {
    label: "Program Regenerasi",
    href: "/mitra/regenerasi",
    icon: "handshake",
    mobileGroup: "Program",
  },
  workshop: {
    label: "Workshop",
    href: "/mitra/workshop",
    icon: "calendar_today",
    mobileGroup: "Workshop",
  },
  peserta: {
    label: "Peserta",
    href: "/mitra/peserta",
    icon: "person",
    mobileGroup: "Peserta",
  },
  evaluasi: {
    label: "Evaluasi Kompetensi",
    href: "/mitra/evaluasi",
    icon: "workspace_premium",
    mobileGroup: "Lainnya",
  },
  transaksi: {
    label: "Transaksi & Penghasilan",
    href: "/mitra/transaksi",
    icon: "bookmark",
    mobileGroup: "Lainnya",
  },
  statistik: {
    label: "Statistik & Dampak",
    href: "/mitra/statistik",
    icon: "auto_awesome",
    mobileGroup: "Lainnya",
  },
  notifikasi: {
    label: "Notifikasi",
    href: "/mitra/notifikasi",
    icon: "notifications",
    mobileGroup: "Lainnya",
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

export const partnerMobileMoreRoutes: readonly PartnerRouteItem[] = [
  partnerRoutes.profil,
  partnerRoutes.kontenBudaya,
  partnerRoutes.pembelajaran,
  partnerRoutes.evaluasi,
  partnerRoutes.transaksi,
  partnerRoutes.statistik,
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
