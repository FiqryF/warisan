import { authApi } from "@/features/auth/server/api";

export function POST(request: Request) {
  return authApi(request, "register");
}
