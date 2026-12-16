import { randomUUID } from "node:crypto";
import {
  portfolioError,
  portfolioSuccess,
  requirePortfolioAccount,
} from "@/features/portfolio/server/api";
import { readPersonalPortfolio } from "@/features/portfolio/server/catalogue";

export async function GET() {
  const requestId = randomUUID();
  const auth = await requirePortfolioAccount(requestId);
  if ("error" in auth) return auth.error;

  const result = await readPersonalPortfolio(
    auth.client,
    auth.account.profile.id,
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

  return portfolioSuccess({ portfolio: result.data }, 200, true, requestId);
}
