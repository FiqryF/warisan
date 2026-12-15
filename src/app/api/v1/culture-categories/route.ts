import { cultureCategories } from "@/features/exploration/server/catalogue";
import { publicCultureResponse } from "@/features/exploration/server/api";

export function GET(request: Request) {
  return publicCultureResponse(
    cultureCategories,
    !new URL(request.url).searchParams.size,
  );
}
