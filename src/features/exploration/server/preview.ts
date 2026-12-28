import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { cultureFeatures } from "./catalogue";
import { mapLocations } from "../presentation";

export const readPublicCultureFeatures = unstable_cache(
  () => cultureFeatures({ layer: "culture" }),
  [
    "public-culture-map-v1",
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "supabase-unconfigured",
  ],
  { revalidate: 300, tags: ["public-culture-map"] },
);

export const readCulturePreview = cache(async (base: string) => {
  try {
    const data = await readPublicCultureFeatures();
    return {
      locations: mapLocations(data, base).sort(
        (a, b) =>
          Number(b.detailHref?.endsWith("/kampung-naga")) -
          Number(a.detailHref?.endsWith("/kampung-naga")),
      ),
      unavailable: false,
    };
  } catch {
    return { locations: [], unavailable: true };
  }
});
