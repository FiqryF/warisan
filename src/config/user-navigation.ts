export const userRoutes = {
  beranda: {
    href: "/beranda",
    label: "Beranda",
    icon: "home",
    mobile: "Beranda",
  },
  arsip: {
    href: "/arsip-budaya",
    label: "Arsip Budaya",
    icon: "explore",
    mobile: "Jelajahi",
  },
  regenerasi: {
    href: "/regenerasi",
    label: "Program Regenerasi",
    icon: "diversity_3",
    mobile: "Belajar",
  },
  workshop: {
    href: "/workshop",
    label: "Katalog Workshop",
    icon: "event",
    mobile: "Jelajahi",
  },
  belajar: {
    href: "/belajar-bahasa",
    label: "Pembelajaran Bahasa Daerah",
    icon: "translate",
    mobile: "Belajar",
  },
  asisten: {
    href: "/asisten-budaya",
    label: "Asisten Budaya AI",
    icon: "forum",
    mobile: "Belajar",
  },
  aktivitas: {
    href: "/aktivitas",
    label: "Aktivitas Saya",
    icon: "calendar_today",
    mobile: "Aktivitas",
  },
  portofolio: {
    href: "/profil/portofolio",
    label: "Portofolio",
    icon: "workspace_premium",
    mobile: "Profil",
  },
  tersimpan: {
    href: "/tersimpan",
    label: "Tersimpan",
    icon: "bookmark",
    mobile: "Aktivitas",
  },
  profil: {
    href: "/profil",
    label: "Profil",
    icon: "person",
    mobile: "Profil",
  },
} as const;

export const userPrimaryRoutes = [
  userRoutes.beranda,
  userRoutes.arsip,
  userRoutes.regenerasi,
  userRoutes.workshop,
  userRoutes.belajar,
  userRoutes.asisten,
] as const;
export const userPersonalRoutes = [
  userRoutes.aktivitas,
  userRoutes.portofolio,
  userRoutes.tersimpan,
  userRoutes.profil,
] as const;

export function currentUserRoute(pathname: string) {
  const routes = Object.values(userRoutes);
  return (
    routes.find(({ href }) => href === pathname) ??
    routes.find(({ href }) => pathname.startsWith(href + "/"))
  );
}
