import { randomUUID } from "node:crypto";
import { portfolioUploadUrlSchema } from "@/features/portfolio/schemas";
import {
  enforcePortfolioMutationOrigin,
  portfolioError,
  portfolioSuccess,
  readPortfolioJsonBody,
  requirePortfolioAccount,
} from "@/features/portfolio/server/api";
import { createPortfolioUploadUrlForUser } from "@/features/portfolio/server/catalogue";

export async function POST(request: Request) {
  const requestId = randomUUID();
  const originError = enforcePortfolioMutationOrigin(request, requestId);
  if (originError) return originError;

  const auth = await requirePortfolioAccount(requestId);
  if ("error" in auth) return auth.error;

  const parsedBody = await readPortfolioJsonBody(request, requestId);
  if ("error" in parsedBody) return parsedBody.error;

  const input = portfolioUploadUrlSchema.safeParse(parsedBody.body);
  if (!input.success) {
    return portfolioError(
      "VALIDATION_ERROR",
      "Unggahan media hanya mendukung JPG, PNG, WebP, atau PDF maksimal 10 MB.",
      400,
      true,
      requestId,
    );
  }

  const result = await createPortfolioUploadUrlForUser(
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

  return portfolioSuccess(result.data, 200, true, requestId);
}
