import { cultureSlug } from "@/features/exploration/queries";
import { cultureDetail } from "@/features/exploration/server/catalogue";
import { publicCultureResponse } from "@/features/exploration/server/api";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/v1/cultures/[slug]">,
) {
  const slug = cultureSlug.safeParse((await context.params).slug);
  return slug.success
    ? publicCultureResponse(() => cultureDetail(slug.data))
    : publicCultureResponse(() => null);
}
