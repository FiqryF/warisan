import { describe, expect, it } from "vitest";
import {
  allowedOrigin,
  canAccess,
  destinations,
  linkInput,
  loginInput,
  profileInput,
  resetInput,
  signupInput,
} from "@/features/auth/policy";

const password = "AmanUntukUji89!";
const signup = {
  full_name: "Pengguna Uji",
  email: " TEST@example.com ",
  password,
  password_confirmation: password,
  consent: true,
  age_18_confirmed: true,
};

describe("authentication policy", () => {
  it("normalizes an email before validation", () => {
    expect(signupInput.parse(signup).email).toBe("test@example.com");
    expect(loginInput.safeParse({ email: "text", password }).success).toBe(
      false,
    );
  });

  it.each([
    { role: "admin" },
    { account_status: "active" },
    { id: crypto.randomUUID() },
    { consent: false },
    { age_18_confirmed: false },
    { password_confirmation: "other" },
  ])("rejects unapproved registration data %j", (fields) => {
    expect(signupInput.safeParse({ ...signup, ...fields }).success).toBe(false);
  });

  it.each(["a".repeat(5), "a".repeat(65), "🧭".repeat(19)])(
    "rejects a password outside character or byte limits",
    (value) => {
      expect(
        resetInput.safeParse({ password: value, password_confirmation: value })
          .success,
      ).toBe(false);
      expect(
        signupInput.safeParse({
          ...signup,
          password: value,
          password_confirmation: value,
        }).success,
      ).toBe(false);
    },
  );

  it("accepts six characters for signup and password reset", () => {
    const credentials = { password: "Satu!6", password_confirmation: "Satu!6" };
    expect(signupInput.safeParse({ ...signup, ...credentials }).success).toBe(
      true,
    );
    expect(resetInput.safeParse(credentials).success).toBe(true);
  });

  it("validates confirmation and preserves password characters", () => {
    const value = "🧭".repeat(18);
    expect(
      resetInput.parse({ password: value, password_confirmation: value })
        .password,
    ).toBe(value);
    expect(
      resetInput.safeParse({ password, password_confirmation: value }).success,
    ).toBe(false);
  });

  it("excludes profile fields used for authorization", () => {
    expect(profileInput.safeParse({ bio: "Catatan" }).success).toBe(true);
    expect(
      profileInput.safeParse({ bio: "Catatan", role: "admin" }).success,
    ).toBe(false);
    expect(
      profileInput.safeParse({ privacy_settings: { role: "admin" } }).success,
    ).toBe(false);
  });

  it("uses an exact origin, supported email flow, and fixed role destinations", () => {
    const host = "https://warisan.example";
    expect(allowedOrigin(host, host)).toBe(true);
    expect(allowedOrigin(host + ".other.example", host)).toBe(false);
    expect(allowedOrigin(null, host)).toBe(false);
    const link = { type: "email", token_hash: "x".repeat(44) };
    expect(linkInput.safeParse(link).success).toBe(true);
    expect(
      linkInput.safeParse({ ...link, next: "//other.example" }).success,
    ).toBe(false);
    expect(canAccess("partner", "admin")).toBe(false);
    expect(destinations).toEqual({
      user: "/beranda",
      partner: "/mitra",
      admin: "/admin",
    });
  });
});
