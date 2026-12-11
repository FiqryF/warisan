import { describe, expect, it } from "vitest";
import {
  currentMobileDestination,
  featureNavigation,
} from "@/config/discovery-navigation";
import {
  filterCulturalLocations,
  previewLocations,
} from "@/features/maps/preview-locations";

describe("local cultural discovery", () => {
  it("filters by cultural category, with an explicit empty result", () => {
    expect(filterCulturalLocations(previewLocations, "all")).toHaveLength(2);
    expect(
      filterCulturalLocations(previewLocations, "architecture").map(
        ({ id }) => id,
      ),
    ).toEqual(["borobudur"]);
    expect(filterCulturalLocations([], "community")).toEqual([]);
    expect(
      filterCulturalLocations(
        previewLocations,
        "architecture",
        "  MAGELANG candi  ",
      ).map(({ id }) => id),
    ).toEqual(["borobudur"]);
    expect(
      filterCulturalLocations(previewLocations, "community", "Magelang"),
    ).toEqual([]);
  });

  it("assigns all authenticated feature sections to an active mobile destination", () => {
    expect(
      featureNavigation.map(({ id }) =>
        currentMobileDestination("/beranda", id),
      ),
    ).toEqual(["Jelajahi", "Belajar", "Jelajahi", "Belajar", "Belajar"]);
    expect(currentMobileDestination("/beranda", "")).toBe("Beranda");
    expect(currentMobileDestination("/beranda", "aktivitas")).toBe("Aktivitas");
    expect(currentMobileDestination("/profil", "")).toBe("Profil");
    expect(currentMobileDestination("/admin", "")).toBeUndefined();
  });
});
