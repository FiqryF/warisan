export const culturalCategories = {
  architecture: "Arsitektur",
  community: "Kampung adat",
} as const;

export type CulturalCategory = keyof typeof culturalCategories;

export type CulturalLocation = Readonly<{
  id: string;
  name: string;
  region: string;
  coordinates: readonly [latitude: number, longitude: number];
  category: CulturalCategory;
  description: string;
  photo: string;
  photoTone?: string;
  source: string;
}>;

export const previewLocations: readonly CulturalLocation[] = [
  {
    id: "kampung-naga",
    name: "Kampung Naga",
    region: "Tasikmalaya, Jawa Barat",
    coordinates: [-7.36096, 107.99231],
    category: "community",
    description:
      "Permukiman Sunda di lembah Sungai Ciwulan dengan rumah-rumah tradisional dan tata ruang yang diwariskan lintas generasi.",
    photo: "/images/discovery/kampung.webp",
    photoTone: "#414a31",
    source: "https://commons.wikimedia.org/wiki/Category:Kampung_Naga",
  },
  {
    id: "borobudur",
    name: "Candi Borobudur",
    region: "Magelang, Jawa Tengah",
    coordinates: [-7.60778, 110.20386],
    category: "architecture",
    description:
      "Susuri kisah yang dipahat di relief dan kenali bentuk stupa pada candi Buddha di Lembah Kedu.",
    photo: "/images/auth/borobudur.webp",
    photoTone: "#323f53",
    source: "https://whc.unesco.org/en/list/592/",
  },
];

export function filterCulturalLocations(
  locations: readonly CulturalLocation[],
  category: CulturalCategory | "all",
  query = "",
) {
  const terms = query
    .trim()
    .toLocaleLowerCase("id")
    .split(/\s+/)
    .filter(Boolean);
  if (category === "all" && !terms.length) return locations;
  return locations.filter((location) => {
    if (category !== "all" && location.category !== category) return false;
    const label = [
      location.name,
      location.region,
      culturalCategories[location.category],
    ]
      .join(" ")
      .toLocaleLowerCase("id");
    return terms.every((term) => label.includes(term));
  });
}
