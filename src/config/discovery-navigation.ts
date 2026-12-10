export const featureNavigation = [
  { id: "arsip", label: "Arsip Budaya", short: "Arsip", phase: "7.6" },
  {
    id: "regenerasi",
    label: "Program Regenerasi",
    short: "Regenerasi",
    phase: "7.8",
  },
  {
    id: "workshop",
    label: "Katalog Workshop",
    short: "Workshop",
    phase: "7.9",
  },
  {
    id: "belajar",
    label: "Pembelajaran Bahasa Daerah",
    short: "Bahasa daerah",
    phase: "7.7",
  },
  {
    id: "asisten",
    label: "Asisten Budaya AI",
    short: "Asisten AI",
    phase: "7.11",
  },
] as const;

export const userMobileDestinations = [
  { label: "Beranda", href: "/beranda", sections: [] },
  {
    label: "Jelajahi",
    href: "/beranda#arsip",
    sections: ["arsip", "pilihan", "workshop"],
  },
  {
    label: "Belajar",
    href: "/beranda#belajar",
    sections: ["belajar", "regenerasi", "asisten"],
  },
  { label: "Aktivitas", href: "/beranda#aktivitas", sections: ["aktivitas"] },
  { label: "Profil", href: "/profil", sections: [] },
] as const;

export function currentMobileDestination(pathname: string, section: string) {
  if (pathname === "/profil") return "Profil";
  if (pathname !== "/beranda") return undefined;
  return (
    userMobileDestinations.find(({ sections }) =>
      sections.some((id) => id === section),
    )?.label ?? "Beranda"
  );
}
