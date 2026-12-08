import { describe, expect, it } from "vitest";
import { parsePublicEnv, parseSupabasePublicEnv } from "@/config/public-env";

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

  it("accepts a localhost URL explicitly configured for development", () => {
    expect(
      parsePublicEnv({ NEXT_PUBLIC_APP_URL: "http://localhost:3000" })
        .NEXT_PUBLIC_APP_URL,
    ).toBe("http://localhost:3000");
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

describe("parseSupabasePublicEnv", () => {
  it("requires a project origin with HTTPS and a publishable key", () => {
    const NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    expect(
      parseSupabasePublicEnv({
        NEXT_PUBLIC_SUPABASE_URL,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
      }),
    ).toEqual({ url: NEXT_PUBLIC_SUPABASE_URL, key: "sb_publishable_fixture" });
    expect(() =>
      parseSupabasePublicEnv({
        NEXT_PUBLIC_SUPABASE_URL: "example.supabase.co",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
      }),
    ).toThrow(/^NEXT_PUBLIC_SUPABASE_URL/);
    expect(() =>
      parseSupabasePublicEnv({
        NEXT_PUBLIC_SUPABASE_URL,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_secret_fixture",
      }),
    ).toThrow(/^NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
  });
});
