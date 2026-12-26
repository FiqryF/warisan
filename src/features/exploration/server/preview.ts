import "server-only";
import { cache } from "react";
import { cultureFeatures } from "./catalogue";
import { mapLocations } from "../presentation";

const readPublicMap = cache(() => cultureFeatures({ layer: "culture" }));

export const readCulturePreview = cache(async (base: string) => {
  try {
    const data = await readPublicMap();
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
