import { authApi } from "@/features/auth/server/api";

export function GET(request: Request) {
  return authApi(request, "profile");
}

export function PATCH(request: Request) {
  return authApi(request, "update");
}
