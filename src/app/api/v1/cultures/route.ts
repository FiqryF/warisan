import { listQuery, queryObject } from "@/features/exploration/queries";
import { listCultures } from "@/features/exploration/server/catalogue";
import { publicCultureResponse } from "@/features/exploration/server/api";

export function GET(request: Request) {
  const params = listQuery.safeParse(
    queryObject(new URL(request.url).searchParams),
  );
  return params.success
    ? publicCultureResponse(() => listCultures(params.data))
    : publicCultureResponse(() => null, false);
}
