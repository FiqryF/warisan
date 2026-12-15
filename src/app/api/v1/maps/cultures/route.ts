import { mapQuery, queryObject } from "@/features/exploration/queries";
import { cultureFeatures } from "@/features/exploration/server/catalogue";
import { publicCultureResponse } from "@/features/exploration/server/api";

export function GET(request: Request) {
  const params = mapQuery.safeParse(
    queryObject(new URL(request.url).searchParams),
  );
  return params.success
    ? publicCultureResponse(() => cultureFeatures(params.data), true, true)
    : publicCultureResponse(() => null, false);
}
