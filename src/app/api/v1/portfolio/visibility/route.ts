import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { updatePortfolioVisibilitySchema } from "@/features/portfolio/schemas";
import {
  enforcePortfolioMutationOrigin,
  portfolioError,
  portfolioSuccess,
  readPortfolioJsonBody,
  requirePortfolioAccount,
} from "@/features/portfolio/server/api";
import { updatePortfolioVisibilityForUser } from "@/features/portfolio/server/catalogue";

export async function PATCH(request: Request) {
  const requestId = randomUUID();
  const originError = enforcePortfolioMutationOrigin(request, requestId);
  if (originError) return originError;

  const auth = await requirePortfolioAccount(requestId);
  if ("error" in auth) return auth.error;

  const parsedBody = await readPortfolioJsonBody(request, requestId);
  if ("error" in parsedBody) return parsedBody.error;

  const input = updatePortfolioVisibilitySchema.safeParse(parsedBody.body);
  if (!input.success) {
    return portfolioError(
      "VALIDATION_ERROR",
      "Pengaturan visibilitas portofolio tidak valid.",
      400,
      true,
      requestId,
    );
  }

  const result = await updatePortfolioVisibilityForUser(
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

  revalidatePath(`/portofolio/${auth.account.profile.id}`);
  revalidatePath("/profil/portofolio");

  return portfolioSuccess({ visibility: result.data }, 200, true, requestId);
}
