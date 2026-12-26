export interface CataloguePhotoItem {
  readonly slug: string;
  readonly title?: string;
  readonly name?: string;
  readonly category?: string;
  readonly photo?: string | null;
}

interface CataloguePhotoAsset {
  readonly key: string;
  readonly src: string;
  readonly family: string;
}

const CATALOGUE_PHOTO_POOL: readonly CataloguePhotoAsset[] = [
  {
    key: "home-batik",
    src: "/images/discovery/home-batik.webp",
    family: "home-batik",
  },
  {
    key: "home-canting",
    src: "/images/discovery/home-canting.webp",
    family: "home-canting",
  },
  {
    key: "batik",
    src: "/images/discovery/batik.webp",
    family: "batik",
  },
  {
    key: "home-udjo",
    src: "/images/discovery/home-udjo.webp",
    family: "home-udjo",
  },
  {
    key: "home-angklung",
    src: "/images/discovery/home-angklung.webp",
    family: "home-angklung",
  },
  {
    key: "angklung",
    src: "/images/discovery/angklung.webp",
    family: "angklung",
  },
  {
    key: "home-wayang",
    src: "/images/discovery/home-wayang.webp",
    family: "home-wayang",
  },
  {
    key: "home-jaipong",
    src: "/images/discovery/home-jaipong.webp",
    family: "home-jaipong",
  },
  {
    key: "home-saman",
    src: "/images/discovery/home-saman.webp",
    family: "home-saman",
  },
  {
    key: "home-bambu",
    src: "/images/discovery/home-bambu.webp",
    family: "home-bambu",
  },
  {
    key: "home-aksara",
    src: "/images/discovery/home-aksara.webp",
    family: "home-aksara",
  },
  {
    key: "home-gamelan",
    src: "/images/discovery/home-gamelan.webp",
    family: "home-gamelan",
  },
  {
    key: "home-borobudur",
    src: "/images/discovery/home-borobudur.webp",
    family: "borobudur",
  },
  {
    key: "home-naga",
    src: "/images/discovery/home-naga.webp",
    family: "naga",
  },
  {
    key: "rancabali",
    src: "/images/auth/rancabali.webp",
    family: "rancabali",
  },
];

const PHOTO_BY_KEY = new Map(
  CATALOGUE_PHOTO_POOL.map((asset) => [asset.key, asset]),
);

const EXACT_SLUG_KEYS = new Map<string, string>([
  ["angklung", "angklung"],
  ["batik-indonesia", "home-batik"],
  ["borobudur", "home-borobudur"],
  ["kampung-naga", "home-naga"],
  ["generasi-dalang-muda", "home-wayang"],
  ["harmoni-gamelan-nusantara", "home-gamelan"],
  ["jejak-canting-nusantara", "home-canting"],
  ["bermain-angklung-bersama", "home-udjo"],
  ["membatik-dengan-canting", "home-batik"],
  ["pengalaman-membatik-tulis", "home-batik"],
  ["pewaris-seni-batik-nusantara", "home-canting"],
  ["mengenal-seni-wayang-kulit", "home-wayang"],
  ["membuat-wayang-golek-mini", "home-wayang"],
  ["pengenalan-tari-saman", "home-saman"],
  ["belajar-tari-jaipong", "home-jaipong"],
  ["regenerasi-seni-tari-sunda", "home-saman"],
  ["kerajinan-anyaman-bambu", "home-bambu"],
  ["pelestarian-seni-kriya-bambu", "home-angklung"],
  ["pengenalan-aksara-sunda", "home-aksara"],
  ["generasi-penerus-angklung", "angklung"],
]);

interface TopicPhotoRule {
  readonly pattern: RegExp;
  readonly candidates: readonly string[];
}

const TOPIC_PHOTO_RULES: readonly TopicPhotoRule[] = [
  {
    pattern: /aksara|sastra|manuskrip|lontar|naskah/i,
    candidates: ["home-aksara", "home-borobudur", "home-naga"],
  },
  {
    pattern: /jaipong/i,
    candidates: ["home-jaipong", "home-saman"],
  },
  {
    pattern: /tari|saman|pendet|kecak|koreografi|gerak/i,
    candidates: ["home-saman", "home-jaipong"],
  },
  {
    pattern: /anyaman|kriya|bambu|rotan|kerajinan/i,
    candidates: ["home-bambu", "home-angklung", "batik"],
  },
  {
    pattern: /canting|batik\s*tulis/i,
    candidates: ["home-canting", "home-batik", "batik"],
  },
  {
    pattern: /batik|tenun|songket|wastra|kain/i,
    candidates: ["home-batik", "home-canting", "batik"],
  },
  {
    pattern: /udjo|bermain[\s-]+angklung/i,
    candidates: ["home-udjo", "angklung", "home-angklung"],
  },
  {
    pattern: /angklung/i,
    candidates: ["home-angklung", "angklung", "home-udjo"],
  },
  {
    pattern: /wayang|dalang|golek|topeng/i,
    candidates: ["home-wayang", "home-gamelan"],
  },
  {
    pattern: /gamelan|karawitan|musik|gending|calung/i,
    candidates: ["home-gamelan", "angklung", "home-udjo"],
  },
  {
    pattern: /candi|borobudur|prambanan|arsitektur/i,
    candidates: ["home-borobudur", "home-naga"],
  },
  {
    pattern: /kampung|naga|desa|adat/i,
    candidates: ["home-naga", "rancabali"],
  },
];

function photoFamilyFromSrc(src: string): string {
  const normalized = src.trim().toLowerCase();
  if (normalized.includes("/home-naga.") || normalized.includes("/kampung.")) {
    return "naga";
  }
  if (
    normalized.includes("/home-borobudur.") ||
    normalized.includes("/borobudur.")
  ) {
    return "borobudur";
  }
  for (const asset of CATALOGUE_PHOTO_POOL) {
    if (normalized === asset.src.toLowerCase()) return asset.family;
  }
  return normalized.split("?")[0] ?? normalized;
}

function isGenericNagaFallback(src: string): boolean {
  const normalized = src.trim().toLowerCase();
  return (
    normalized.includes("/discovery/kampung.") ||
    normalized.includes("/discovery/home-naga.")
  );
}

function buildSearchText(item: CataloguePhotoItem): string {
  return [item.slug, item.title ?? "", item.name ?? "", item.category ?? ""]
    .join(" ")
    .toLowerCase();
}

function isExplicitNagaTopic(text: string): boolean {
  return /kampung[\s-]+naga|desa[\s-]+adat|kampung\s*adat/i.test(text);
}

function buildCandidateBuckets(item: CataloguePhotoItem): {
  topicCandidates: readonly CataloguePhotoAsset[];
  poolCandidates: readonly CataloguePhotoAsset[];
} {
  const topicCandidates: CataloguePhotoAsset[] = [];
  const topicSeen = new Set<string>();
  const pushTopic = (key: string) => {
    const asset = PHOTO_BY_KEY.get(key);
    if (!asset || topicSeen.has(asset.family)) return;
    topicSeen.add(asset.family);
    topicCandidates.push(asset);
  };

  const exactKey = EXACT_SLUG_KEYS.get(item.slug.toLowerCase());
  if (exactKey) pushTopic(exactKey);

  const text = buildSearchText(item);
  for (const rule of TOPIC_PHOTO_RULES) {
    if (rule.pattern.test(text)) {
      for (const key of rule.candidates) {
        pushTopic(key);
      }
    }
  }

  const poolCandidates = CATALOGUE_PHOTO_POOL.filter(
    (asset) => !topicSeen.has(asset.family),
  );

  return { topicCandidates, poolCandidates };
}

/**
 * Resolves a single catalogue item's photo. Uses curated local photography
 * for known slugs or topic matches whenever the fallback is empty or is the
 * generic Kampung Naga placeholder attached to a non-Kampung-Naga topic.
 */
export function userCataloguePhoto(
  slug: string,
  fallback = "",
  titleHint = "",
): string {
  const cleanFallback = fallback.trim();
  const text = buildSearchText({ slug, title: titleHint });
  const exactKey = EXACT_SLUG_KEYS.get(slug.toLowerCase());

  if (exactKey) {
    const exactAsset = PHOTO_BY_KEY.get(exactKey);
    if (exactAsset) return exactAsset.src;
  }

  const shouldReplaceFallback =
    !cleanFallback ||
    (isGenericNagaFallback(cleanFallback) && !isExplicitNagaTopic(text));

  if (!shouldReplaceFallback) {
    return cleanFallback;
  }

  for (const rule of TOPIC_PHOTO_RULES) {
    if (rule.pattern.test(text)) {
      const matched = PHOTO_BY_KEY.get(rule.candidates[0] ?? "");
      if (matched) return matched.src;
    }
  }

  return cleanFallback;
}

/**
 * Assigns a visually distinct photo to every item in a list.
 * Hard constraint: never duplicate a photo family within the same list.
 * Soft preference: avoid repeating families already used in `crossSectionUsedFamilies`
 * while preserving topic accuracy when two sections share the same cultural theme.
 */
export function assignUniqueCataloguePhotos<T extends CataloguePhotoItem>(
  items: readonly T[],
  crossSectionUsedFamilies?: Set<string>,
): Array<T & { resolvedPhoto: string }> {
  const sectionUsed = new Set<string>();
  const crossUsed = crossSectionUsedFamilies ?? new Set<string>();

  const commit = (src: string, family: string) => {
    sectionUsed.add(family);
    crossUsed.add(family);
    return src;
  };

  return items.map((item) => {
    const cleanFallback = (item.photo ?? "").trim();
    const text = buildSearchText(item);
    const keepFallbackFirst =
      Boolean(cleanFallback) &&
      (!isGenericNagaFallback(cleanFallback) || isExplicitNagaTopic(text));
    const fallbackFamily = keepFallbackFirst
      ? photoFamilyFromSrc(cleanFallback)
      : "";
    const isCustomFallback =
      keepFallbackFirst && !cleanFallback.startsWith("/images/discovery/");

    const { topicCandidates, poolCandidates } = buildCandidateBuckets(item);

    // 1. Custom/external URL (e.g., Supabase Storage) not yet used anywhere.
    if (
      isCustomFallback &&
      !sectionUsed.has(fallbackFamily) &&
      !crossUsed.has(fallbackFamily)
    ) {
      return { ...item, resolvedPhoto: commit(cleanFallback, fallbackFamily) };
    }

    // 2. Topic-matched photo unused both in this section and across sections.
    for (const candidate of topicCandidates) {
      if (
        !sectionUsed.has(candidate.family) &&
        !crossUsed.has(candidate.family)
      ) {
        return {
          ...item,
          resolvedPhoto: commit(candidate.src, candidate.family),
        };
      }
    }

    // 3. Non-generic local fallback unused both in this section and across sections.
    if (
      keepFallbackFirst &&
      !sectionUsed.has(fallbackFamily) &&
      !crossUsed.has(fallbackFamily)
    ) {
      return { ...item, resolvedPhoto: commit(cleanFallback, fallbackFamily) };
    }

    // 4. Topic-matched photo unused within this section (preserves theme fidelity over cross-section variety).
    for (const candidate of topicCandidates) {
      if (!sectionUsed.has(candidate.family)) {
        return {
          ...item,
          resolvedPhoto: commit(candidate.src, candidate.family),
        };
      }
    }

    // 5. Fallback pool photo unused both in this section and across sections.
    for (const candidate of poolCandidates) {
      if (
        !sectionUsed.has(candidate.family) &&
        !crossUsed.has(candidate.family)
      ) {
        return {
          ...item,
          resolvedPhoto: commit(candidate.src, candidate.family),
        };
      }
    }

    // 6. Any pool photo unused within this section.
    for (const candidate of poolCandidates) {
      if (!sectionUsed.has(candidate.family)) {
        return {
          ...item,
          resolvedPhoto: commit(candidate.src, candidate.family),
        };
      }
    }

    const fallbackChoice =
      cleanFallback ||
      topicCandidates[0]?.src ||
      "/images/discovery/home-naga.webp";
    return { ...item, resolvedPhoto: fallbackChoice };
  });
}
