import { beforeEach, expect, it, vi } from "vitest";
import { authApi } from "@/features/auth/server/api";

const upstream = vi.hoisted(() => ({
  signUp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  reserveAttempt: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createRequestSupabaseClient: async () => ({ auth: upstream }),
}));
vi.mock("@/features/auth/server/throttle", () => ({
  reserveAttempt: upstream.reserveAttempt,
}));

const origin = "http://localhost:3000";
const email = "fixture@example.com";
const password = "SyntheticPassword91!";
const input = {
  email,
  password,
  password_confirmation: password,
  full_name: "Akun uji",
  consent: true,
  age_18_confirmed: true,
};

function request(path: string, data: unknown) {
  return new Request(origin + "/api/v1/auth/" + path, {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(data),
  });
}
beforeEach(() => {
  vi.resetAllMocks();
  upstream.reserveAttempt.mockResolvedValue(true);
});

it("initiates email confirmation and obscures duplicate registration at the Auth boundary", async () => {
  upstream.signUp
    .mockResolvedValueOnce({ data: { session: null }, error: null })
    .mockResolvedValueOnce({
      data: { session: null },
      error: { code: "user_already_exists", status: 422 },
    });
  const first = await authApi(request("register", input), "register");
  const duplicate = await authApi(request("register", input), "register");
  expect(first.status).toBe(201);
  expect(duplicate.status).toBe(201);
  expect(upstream.signUp).toHaveBeenCalledWith({
    email,
    password,
    options: {
      captchaToken: undefined,
      emailRedirectTo: origin + "/auth/callback",
      data: {
        full_name: "Akun uji",
        signup_policy: "development-v1",
        signup_consent: true,
        age_18_confirmed: true,
      },
    },
  });
  const result = await first.json();
  expect(result.request_id).toEqual(first.headers.get("x-request-id"));
  expect((await duplicate.json()).data).toEqual(result.data);
});

it("returns identical recovery response for existing and unknown email", async () => {
  upstream.resetPasswordForEmail
    .mockResolvedValueOnce({ error: null })
    .mockResolvedValueOnce({ error: { code: "user_not_found", status: 404 } });
  const first = await authApi(request("forgot-password", { email }), "forgot");
  const unknown = await authApi(
    request("forgot-password", { email: "unknown@example.com" }),
    "forgot",
  );
  expect(first.status).toBe(200);
  expect(unknown.status).toBe(200);
  expect((await first.json()).data).toEqual((await unknown.json()).data);
  expect(upstream.resetPasswordForEmail).toHaveBeenCalledWith(email, {
    redirectTo: origin + "/auth/callback",
    captchaToken: undefined,
  });
});

it("does not call the provider after application limits are reached", async () => {
  upstream.reserveAttempt.mockResolvedValue(false);
  const response = await authApi(
    request("forgot-password", { email }),
    "forgot",
  );
  expect(response.status).toBe(429);
  expect(response.headers.get("retry-after")).toBe("300");
  expect(upstream.resetPasswordForEmail).not.toHaveBeenCalled();
});
