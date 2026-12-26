import { describe, expect, it } from "vitest";
import {
  assignUniqueCataloguePhotos,
  userCataloguePhoto,
} from "@/features/discovery/user-catalogue-photos";

describe("user-catalogue-photos", () => {
  const samplePrograms = [
    {
      slug: "generasi-penerus-angklung",
      title: "Generasi Penerus Angklung",
      category: "Musik Tradisional",
      photo: "/images/discovery/home-angklung.webp",
    },
    {
      slug: "pelestarian-seni-kriya-bambu",
      title: "Pelestarian Seni Kriya Bambu",
      category: "Kriya & Anyaman",
      photo: "/images/discovery/kampung.webp",
    },
    {
      slug: "pewaris-seni-batik-nusantara",
      title: "Pewaris Seni Batik Nusantara",
      category: "Wastra & Kriya",
      photo: "/images/discovery/home-canting.webp",
    },
    {
      slug: "regenerasi-seni-tari-sunda",
      title: "Regenerasi Seni Tari Sunda",
      category: "Seni Tari",
      photo: "/images/discovery/kampung.webp",
    },
  ];

  const sampleWorkshops = [
    {
      slug: "membatik-dengan-canting",
      title: "Membatik dengan Canting",
      category: "Wastra & Kriya",
      photo: "/images/discovery/home-batik.webp",
    },
    {
      slug: "bermain-angklung-bersama",
      title: "Bermain Angklung Bersama",
      category: "Musik Tradisional",
      photo: "/images/discovery/home-udjo.webp",
    },
    {
      slug: "membuat-wayang-golek-mini",
      title: "Membuat Wayang Golek Mini",
      category: "Seni Pertunjukan",
      photo: "/images/discovery/home-wayang.webp",
    },
    {
      slug: "belajar-tari-jaipong",
      title: "Belajar Tari Jaipong",
      category: "Seni Tari",
      photo: "/images/discovery/kampung.webp",
    },
    {
      slug: "kerajinan-anyaman-bambu",
      title: "Kerajinan Anyaman Bambu",
      category: "Kriya & Anyaman",
      photo: "/images/discovery/kampung.webp",
    },
    {
      slug: "pengenalan-aksara-sunda",
      title: "Pengenalan Aksara Sunda",
      category: "Bahasa & Sastra",
      photo: "/images/discovery/kampung.webp",
    },
  ];

  it("assigns distinct topic-matched photos for all workshops with generic Kampung Naga fallbacks", () => {
    const resolved = assignUniqueCataloguePhotos(sampleWorkshops);
    const photos = resolved.map((item) => item.resolvedPhoto);

    expect(new Set(photos).size).toBe(sampleWorkshops.length);
    expect(
      resolved.find((i) => i.slug === "belajar-tari-jaipong")?.resolvedPhoto,
    ).toBe("/images/discovery/home-jaipong.webp");
    expect(
      resolved.find((i) => i.slug === "kerajinan-anyaman-bambu")?.resolvedPhoto,
    ).toBe("/images/discovery/home-bambu.webp");
    expect(
      resolved.find((i) => i.slug === "pengenalan-aksara-sunda")?.resolvedPhoto,
    ).toBe("/images/discovery/home-aksara.webp");
  });

  it("assigns 10 unique and topic-accurate photos across user regeneration programs and workshops", () => {
    const used = new Set<string>();
    const programs = assignUniqueCataloguePhotos(samplePrograms, used);
    const workshops = assignUniqueCataloguePhotos(sampleWorkshops, used);

    const allPhotos = [
      ...programs.map((p) => p.resolvedPhoto),
      ...workshops.map((w) => w.resolvedPhoto),
    ];

    expect(programs.length).toBe(4);
    expect(workshops.length).toBe(6);
    expect(new Set(allPhotos).size).toBe(allPhotos.length);
    expect(
      programs.find((i) => i.slug === "generasi-penerus-angklung")
        ?.resolvedPhoto,
    ).toBe("/images/discovery/angklung.webp");
    expect(
      programs.find((i) => i.slug === "pelestarian-seni-kriya-bambu")
        ?.resolvedPhoto,
    ).toBe("/images/discovery/home-angklung.webp");
    expect(
      workshops.find((i) => i.slug === "kerajinan-anyaman-bambu")
        ?.resolvedPhoto,
    ).toBe("/images/discovery/home-bambu.webp");
    expect(
      workshops.find((i) => i.slug === "belajar-tari-jaipong")?.resolvedPhoto,
    ).toBe("/images/discovery/home-jaipong.webp");
    expect(
      workshops.find((i) => i.slug === "pengenalan-aksara-sunda")
        ?.resolvedPhoto,
    ).toBe("/images/discovery/home-aksara.webp");
  });

  it("uses the secondary topic-matched photo across sections to avoid cross-section duplicates", () => {
    const used = new Set<string>();
    const programs = assignUniqueCataloguePhotos(
      [
        {
          slug: "generasi-dalang-muda",
          title: "Generasi Dalang Muda",
          category: "Seni Pertunjukan",
          photo: "/images/discovery/home-wayang.webp",
        },
      ],
      used,
    );
    const workshops = assignUniqueCataloguePhotos(
      [
        {
          slug: "mengenal-seni-wayang-kulit",
          title: "Mengenal Seni Wayang Kulit",
          category: "Seni Pertunjukan",
          photo: "/images/discovery/home-wayang.webp",
        },
      ],
      used,
    );

    expect(programs[0]?.resolvedPhoto).toBe(
      "/images/discovery/home-wayang.webp",
    );
    expect(workshops[0]?.resolvedPhoto).toBe(
      "/images/discovery/home-gamelan.webp",
    );
  });

  it("preserves Kampung Naga photo for Kampung Naga and replaces it for unrelated topics", () => {
    expect(
      userCataloguePhoto(
        "kampung-naga",
        "/images/discovery/kampung.webp",
        "Kampung Naga",
      ),
    ).toBe("/images/discovery/home-naga.webp");

    expect(
      userCataloguePhoto(
        "workshop-aksara-kuno",
        "/images/discovery/kampung.webp",
        "Workshop Aksara Sunda Kuno",
      ),
    ).toBe("/images/discovery/home-aksara.webp");
  });

  it("keeps unique custom storage URLs when provided", () => {
    const customUrl =
      "https://example.supabase.co/storage/v1/object/public/media/custom-craft.webp";
    const resolved = assignUniqueCataloguePhotos([
      {
        slug: "acara-khusus-daerah",
        title: "Acara Khusus Daerah",
        category: "Tradisi Lisan",
        photo: customUrl,
      },
    ]);

    expect(resolved[0]?.resolvedPhoto).toBe(customUrl);
  });
});
