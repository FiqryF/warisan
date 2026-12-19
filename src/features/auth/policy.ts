import { z } from "zod";
import {
  maximumPasswordBytes,
  maximumPasswordCharacters,
  minimumPasswordCharacters,
  passwordRequirements,
} from "./password-policy";

export const POLICY_VERSION = "development-v1";
export const ROLES = ["user", "partner", "admin"] as const;
export type ApplicationRole = (typeof ROLES)[number];
export const destinations = {
  user: "/beranda",
  partner: "/mitra",
  admin: "/admin",
} satisfies Record<ApplicationRole, string>;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Masukkan alamat email yang valid.").max(254));
const password = z.string().min(1).max(256);
const newPassword = z.string().refine((value) => {
  const length = Array.from(value).length;
  return (
    length >= minimumPasswordCharacters &&
    length <= maximumPasswordCharacters &&
    new TextEncoder().encode(value).length <= maximumPasswordBytes
  );
}, passwordRequirements);

export const loginInput = z.strictObject({
  email,
  password,
  captcha_token: z.string().min(1).max(4096).optional(),
});
export const emailInput = z.strictObject({
  email,
  captcha_token: z.string().min(1).max(4096).optional(),
});
export const signupInput = z
  .strictObject({
    full_name: z.string().trim().min(2).max(150),
    email,
    password: newPassword,
    password_confirmation: z.string().max(256),
    consent: z.literal(true),
    age_18_confirmed: z.literal(true),
    captcha_token: z.string().min(1).max(4096).optional(),
  })
  .refine((value) => value.password === value.password_confirmation, {
    path: ["password_confirmation"],
    message: "Konfirmasi kata sandi tidak cocok.",
  });
export const resetInput = z
  .strictObject({
    password: newPassword,
    password_confirmation: z.string().max(256),
  })
  .refine((value) => value.password === value.password_confirmation, {
    path: ["password_confirmation"],
    message: "Konfirmasi kata sandi tidak cocok.",
  });
export const profileInput = z
  .strictObject({
    full_name: z.string().trim().min(2).max(150).optional(),
    bio: z.string().trim().max(1000).nullable().optional(),
    avatar_path: z
      .string()
      .max(300)
      .regex(/^[a-f0-9-]{36}\/[a-z0-9_-]+\.(?:webp|png|jpe?g)$/i)
      .nullable()
      .optional(),
    portfolio_visibility: z.enum(["private", "public"]).optional(),
    privacy_settings: z
      .strictObject({
        show_portfolio: z.boolean().optional(),
        domicile: z.string().trim().max(120).nullable().optional(),
        cultural_interests: z
          .array(z.string().trim().min(1).max(60))
          .max(10)
          .optional(),
        email_notifications: z.boolean().optional(),
      })
      .optional(),
  })
  .refine(
    (value) => Object.keys(value).length > 0,
    "Pilih data profil yang ingin diperbarui.",
  );
export const accountProfile = z.object({
  id: z.uuid(),
  role: z.enum(ROLES),
  account_status: z.enum(["active", "suspended", "deactivated"]),
  partner_verified: z.boolean(),
  full_name: z.string(),
  avatar_path: z.string().nullable(),
  bio: z.string().nullable(),
  portfolio_visibility: z.enum(["private", "public"]),
  privacy_settings: z.unknown(),
});
export const linkInput = z.strictObject({
  token_hash: z.string().regex(/^[A-Za-z0-9_-]{32,256}$/),
  type: z.enum(["email", "recovery", "invite"]),
});
export const googleConsentInput = z.strictObject({
  age_18_confirmed: z.literal(true),
  accept_terms: z.literal(true),
  accept_privacy: z.literal(true),
});
export const oauthContext = z.object({
  oauth_policy_version: z.literal(1),
  state: z.enum(["consent_required", "password_required"]).optional(),
});
export const googleFlowMode = z.enum(["login", "register"]);
export type GoogleFlowMode = z.infer<typeof googleFlowMode>;
export function canAccess(role: ApplicationRole, required?: ApplicationRole) {
  return required === undefined || required === role;
}
export function allowedOrigin(origin: string | null, trusted: string) {
  return origin === trusted;
}
