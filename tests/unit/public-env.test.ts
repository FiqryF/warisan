import { describe, expect, it } from "vitest";
import { parsePublicEnv } from "@/config/public-env";

describe("parsePublicEnv", () => {
  it("uses local defaults with no environment file or future credentials", () => {
    expect(parsePublicEnv({})).toEqual({
      NEXT_PUBLIC_APP_NAME: "WARISAN",
      NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    });
  });

  it("validates application overrides and excludes server credentials", () => {
    const env = parsePublicEnv({
      NEXT_PUBLIC_APP_NAME: " WARISAN Lokal ",
      NEXT_PUBLIC_APP_URL: "https://example.test/",
      SUPABASE_SERVICE_ROLE_KEY: "fixture-only",
    });

    expect(env).toEqual({
      NEXT_PUBLIC_APP_NAME: "WARISAN Lokal",
      NEXT_PUBLIC_APP_URL: "https://example.test/",
    });
  });

  it("reports invalid public variable names without their values", () => {
    expect(() =>
      parsePublicEnv({
        NEXT_PUBLIC_APP_NAME: "",
        NEXT_PUBLIC_APP_URL: "file:///example",
      }),
    ).toThrow(
      /^Invalid public environment variables: NEXT_PUBLIC_APP_NAME, NEXT_PUBLIC_APP_URL$/,
    );
  });
});
