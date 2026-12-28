import type { NextConfig } from "next";
import { parsePublicEnv, readSupabaseUrl } from "./src/config/public-env";

const publicEnv = parsePublicEnv(process.env);
let supabaseOrigin = "";
try {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    supabaseOrigin = new URL(
      readSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
    ).origin;
  }
} catch {
  supabaseOrigin = "";
}
const appUrl = new URL(publicEnv.NEXT_PUBLIC_APP_URL);
const isHttpsApp = appUrl.protocol === "https:";

const isDev = process.env.NODE_ENV !== "production";
const usesDevHttpsOrigin = isDev && isHttpsApp;

const cspDirectives = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://app.sandbox.midtrans.com`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https://tile.openstreetmap.org ${supabaseOrigin}`.trim(),
  "font-src 'self' data:",
  `connect-src 'self' https://tile.openstreetmap.org https://app.sandbox.midtrans.com https://api.sandbox.midtrans.com ${supabaseOrigin}`.trim(),
  "frame-src 'self' https://app.sandbox.midtrans.com",
  "worker-src 'self' blob:",
];

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(), geolocation=(self), payment=()",
  },
  { key: "Content-Security-Policy", value: cspDirectives.join("; ") },
  ...(isHttpsApp
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=31536000; includeSubDomains",
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  ...(usesDevHttpsOrigin && { allowedDevOrigins: [appUrl.hostname] }),
  experimental: {
    agentUpgrade: false,
    ...(usesDevHttpsOrigin && {
      serverActions: { allowedOrigins: [appUrl.host] },
    }),
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
