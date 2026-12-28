import { mapQuery, queryObject } from "@/features/exploration/queries";
import { cultureFeatures } from "@/features/exploration/server/catalogue";
import { readPublicCultureFeatures } from "@/features/exploration/server/preview";
import { publicCultureResponse } from "@/features/exploration/server/api";

export function GET(request: Request) {
  const params = mapQuery.safeParse(
    queryObject(new URL(request.url).searchParams),
  );
  if (!params.success) return publicCultureResponse(() => null, false);
  const { layer, bbox, search, category, province, city, priority } =
    params.data;
  const isUnfilteredCultureMap =
    layer === "culture" &&
    !bbox &&
    !search &&
    !category &&
    !province &&
    !city &&
    !priority;
  return publicCultureResponse(
    () =>
      isUnfilteredCultureMap
        ? readPublicCultureFeatures()
        : cultureFeatures(params.data),
    true,
    true,
  );
}
