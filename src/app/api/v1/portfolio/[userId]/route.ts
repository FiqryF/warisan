import { randomUUID } from "node:crypto";
import { uuidSchema } from "@/features/portfolio/schemas";
import {
  portfolioError,
  portfolioSuccess,
} from "@/features/portfolio/server/api";
import { readPublicPortfolioByUserId } from "@/features/portfolio/server/catalogue";

export async function GET(
  _request: Request,
  context: { params: Promise<{ userId: string }> },
) {
  const requestId = randomUUID();
  const { userId } = await context.params;
  if (!uuidSchema.safeParse(userId).success) {
    return portfolioError(
      "NOT_FOUND",
      "Portofolio publik tidak ditemukan.",
      404,
      false,
      requestId,
    );
  }

  const portfolio = await readPublicPortfolioByUserId(userId);
  if (!portfolio) {
    return portfolioError(
      "NOT_FOUND",
      "Portofolio ini bersifat privat atau tidak ditemukan.",
      404,
      false,
      requestId,
    );
  }

  return portfolioSuccess({ portfolio }, 200, false, requestId);
}
