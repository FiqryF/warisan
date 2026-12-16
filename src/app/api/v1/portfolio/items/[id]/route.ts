import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import {
  updatePortfolioItemSchema,
  uuidSchema,
} from "@/features/portfolio/schemas";
import {
  enforcePortfolioMutationOrigin,
  portfolioError,
  portfolioSuccess,
  readPortfolioJsonBody,
  requirePortfolioAccount,
} from "@/features/portfolio/server/api";
import {
  deletePortfolioItemForUser,
  readOwnedPortfolioItemById,
  updatePortfolioItemForUser,
} from "@/features/portfolio/server/catalogue";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = randomUUID();
  const auth = await requirePortfolioAccount(requestId);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return portfolioError(
      "VALIDATION_ERROR",
      "ID karya budaya tidak valid.",
      400,
      true,
      requestId,
    );
  }

  const item = await readOwnedPortfolioItemById(
    auth.client,
    auth.account.profile.id,
    id,
  );
  if (!item) {
    return portfolioError(
      "NOT_FOUND",
      "Karya budaya tidak ditemukan atau bukan milik akun Anda.",
      404,
      true,
      requestId,
    );
  }

  return portfolioSuccess({ item }, 200, true, requestId);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = randomUUID();
  const originError = enforcePortfolioMutationOrigin(request, requestId);
  if (originError) return originError;

  const auth = await requirePortfolioAccount(requestId);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return portfolioError(
      "VALIDATION_ERROR",
      "ID karya budaya tidak valid.",
      400,
      true,
      requestId,
    );
  }

  const parsedBody = await readPortfolioJsonBody(request, requestId);
  if ("error" in parsedBody) return parsedBody.error;

  const input = updatePortfolioItemSchema.safeParse(parsedBody.body);
  if (!input.success) {
    return portfolioError(
      "VALIDATION_ERROR",
      "Perubahan data karya budaya tidak valid atau mengandung kolom yang tidak diizinkan.",
      400,
      true,
      requestId,
    );
  }

  const result = await updatePortfolioItemForUser(
    auth.client,
    auth.account.profile.id,
    id,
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

  return portfolioSuccess({ item: result.data }, 200, true, requestId);
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = randomUUID();
  const originError = enforcePortfolioMutationOrigin(request, requestId);
  if (originError) return originError;

  const auth = await requirePortfolioAccount(requestId);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return portfolioError(
      "VALIDATION_ERROR",
      "ID karya budaya tidak valid.",
      400,
      true,
      requestId,
    );
  }

  const result = await deletePortfolioItemForUser(
    auth.client,
    auth.account.profile.id,
    id,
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

  return portfolioSuccess(result.data, 200, true, requestId);
}
