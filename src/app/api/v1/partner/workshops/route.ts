import { randomUUID } from "node:crypto";
import {
  requireWorkshopAccount,
  workshopSuccess,
} from "@/features/experiences/server/api";
import { listPartnerWorkshopSessions } from "@/features/experiences/server/catalogue";

export async function GET() {
  const requestId = randomUUID();
  const auth = await requireWorkshopAccount(requestId, "partner");
  if ("error" in auth) return auth.error;

  const sessions = await listPartnerWorkshopSessions(auth.account.profile.id);
  return workshopSuccess({ sessions }, 200, true, requestId);
}
