import { priorityLabels } from "./queries";
import type { CultureFeatures } from "./server/catalogue";
import type { CulturalLocation } from "@/features/maps/preview-locations";

export function archivePhoto(path?: string | null) {
  return (
    path?.match(/^\/images\/(?:discovery|auth)\/[a-z0-9-]+\.webp$/)?.[0] ?? ""
  );
}

export function regionName(location?: {
  province: string;
  city: string | null;
}) {
  return location
    ? [location.city, location.province].filter(Boolean).join(", ")
    : "Indonesia";
}

export function safeSource(value: string | null) {
  const url = value && URL.parse(value);
  return url &&
    ["http:", "https:"].includes(url.protocol) &&
    !url.username &&
    !url.password
    ? url.href
    : null;
}

export function mapLocations(
  data: CultureFeatures,
  base: string,
): CulturalLocation[] {
  return data.features.map(({ properties, geometry }) => ({
    id: properties.id,
    name: properties.name,
    region: regionName(properties),
    province: properties.province,
    locationLabel:
      properties.location_type === "representative"
        ? properties.location_name
        : undefined,
    coordinates: [geometry.coordinates[1], geometry.coordinates[0]],
    category: properties.category.slug,
    categoryLabel: properties.category.name,
    description: properties.description,
    photo: archivePhoto(properties.media[0]?.storage_path),
    photoTone: properties.slug === "borobudur" ? "#323f53" : "#414a31",
    source: "",
    detailHref: base + "/" + properties.slug,
    priorityLabel: priorityLabels[properties.priority],
    priorityScope: properties.priority_scope ?? undefined,
    priorityHref: properties.assessment_id
      ? base + "/" + properties.slug + "#penilaian-" + properties.assessment_id
      : undefined,
    priority: properties.priority,
  }));
}
