import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createPortfolioItemSchema } from "@/features/portfolio/schemas";
import {
  enforcePortfolioMutationOrigin,
  portfolioError,
  portfolioSuccess,
  readPortfolioJsonBody,
  requirePortfolioAccount,
} from "@/features/portfolio/server/api";
import { createPortfolioItemForUser } from "@/features/portfolio/server/catalogue";

export async function POST(request: Request) {
  const requestId = randomUUID();
  const originError = enforcePortfolioMutationOrigin(request, requestId);
  if (originError) return originError;

  const auth = await requirePortfolioAccount(requestId);
  if ("error" in auth) return auth.error;

  const parsedBody = await readPortfolioJsonBody(request, requestId);
  if ("error" in parsedBody) return parsedBody.error;

  const input = createPortfolioItemSchema.safeParse(parsedBody.body);
  if (!input.success) {
    return portfolioError(
      "VALIDATION_ERROR",
      "Data karya budaya tidak valid atau mengandung kolom yang tidak diizinkan.",
      400,
      true,
      requestId,
    );
  }

  const result = await createPortfolioItemForUser(
    auth.client,
    auth.account.profile.id,
    input.data,
  );
  if (!result.ok) {
    return portfolioError(
      result.code,
      result.message,
      result.status,
      true,
      requestId,
    );
  }

  revalidatePath("/profil/portofolio");
  revalidatePath(`/portofolio/${auth.account.profile.id}`);

  return portfolioSuccess({ item: result.data }, 201, true, requestId);
}
