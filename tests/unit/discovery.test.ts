import { describe, expect, it } from "vitest";
import { currentUserRoute, userRoutes } from "@/config/user-navigation";
import {
  filterCulturalLocations,
  type CulturalLocation,
} from "@/features/maps/preview-locations";

const previewLocations: readonly CulturalLocation[] = [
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

  it("derives the active mobile destination from authenticated paths", () => {
    expect(
      Object.values(userRoutes).map(
        ({ href }) => currentUserRoute(href)?.mobile,
      ),
    ).toEqual([
      "Beranda",
      "Jelajahi",
      "Belajar",
      "Jelajahi",
      "Belajar",
      "Belajar",
      "Aktivitas",
      "Profil",
      "Aktivitas",
      "Profil",
    ]);
    expect(currentUserRoute("/profil/portofolio")).toBe(userRoutes.portofolio);
    expect(currentUserRoute("/profil/portofolio/contoh")).toBe(
      userRoutes.portofolio,
    );
    expect(currentUserRoute("/admin")).toBeUndefined();
  });
});
