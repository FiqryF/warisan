export const culturalCategories = {
  architecture: "Arsitektur",
  community: "Kampung adat",
} as const;

export type CulturalCategory = keyof typeof culturalCategories;

export type CulturalLocation = Readonly<{
  id: string;
  name: string;
  region: string;
  province?: string;
  locationLabel?: string;
  coordinates: readonly [latitude: number, longitude: number];
  category: string;
  categoryLabel?: string;
  description: string;
  photo: string;
  photoTone?: string;
  source: string;
  detailHref?: string;
  priorityLabel?: string;
  priorityScope?: string;
  priorityHref?: string;
  priority?: "unassessed" | "low" | "medium" | "high";
}>;

export function filterCulturalLocations(
  locations: readonly CulturalLocation[],
  category: string,
  query = "",
  province = "all",
) {
  const terms = query
    .trim()
    .toLocaleLowerCase("id")
    .split(/\s+/)
    .filter(Boolean);
  if (category === "all" && province === "all" && !terms.length)
    return locations;
  return locations.filter((location) => {
    if (category !== "all" && location.category !== category) return false;
    if (province !== "all" && location.province !== province) return false;
    const label = [
      location.name,
      location.region,
      location.locationLabel,
      location.categoryLabel ??
        (Object.hasOwn(culturalCategories, location.category)
          ? culturalCategories[location.category as CulturalCategory]
          : location.category),
    ]
      .join(" ")
      .toLocaleLowerCase("id");
    return terms.every((term) => label.includes(term));
  });
}
