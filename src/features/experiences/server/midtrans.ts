import "server-only";
import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { WORKSHOP_HOLD_MINUTES } from "../engine";

export const MIDTRANS_SANDBOX_SNAP_URL =
  "https://app.sandbox.midtrans.com/snap/v1/transactions";
export const MIDTRANS_SANDBOX_API_BASE = "https://api.sandbox.midtrans.com/v2";
export const MIDTRANS_SANDBOX_SNAP_SCRIPT_URL =
  "https://app.sandbox.midtrans.com/snap/snap.js";

const TICKET_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export interface MidtransServerConfig {
  isProduction: false;
  merchantId: string | null;
  serverKey: string;
  signatureSecretKey: string;
  clientKey: string;
  notificationUrl: string | null;
}

export type MidtransConfigResult =
  | {
      ready: true;
      config: MidtransServerConfig;
      webhookOverrideConfigured: boolean;
    }
  | {
      ready: false;
      reason:
        | "PRODUCTION_BLOCKED"
        | "MISSING_CREDENTIALS"
        | "INVALID_NOTIFICATION_URL";
      missing: string[];
      message: string;
    };

export function parseMidtransServerConfig(
  env: Record<string, string | undefined> = process.env,
): MidtransConfigResult {
  const isProdRaw = (env.MIDTRANS_IS_PRODUCTION ?? "false")
    .trim()
    .toLowerCase();
  if (isProdRaw !== "false") {
    return {
      ready: false,
      reason: "PRODUCTION_BLOCKED",
      missing: [],
      message:
        "Pembayaran live Midtrans Production dinonaktifkan pada lingkungan Development. Gunakan MIDTRANS_IS_PRODUCTION=false.",
    };
  }

  const serverKey = env.MIDTRANS_SERVER_KEY?.trim() ?? "";
  const signatureSecretKey = env.MIDTRANS_SIGNATURE_SECRET_KEY?.trim() ?? "";
  const clientKey = env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY?.trim() ?? "";
  const merchantId = env.MIDTRANS_MERCHANT_ID?.trim() || null;
  const notificationUrlRaw = env.MIDTRANS_NOTIFICATION_URL?.trim() || null;

  const missing: string[] = [];
  if (!serverKey) missing.push("MIDTRANS_SERVER_KEY");
  if (!signatureSecretKey) missing.push("MIDTRANS_SIGNATURE_SECRET_KEY");
  if (!clientKey) missing.push("NEXT_PUBLIC_MIDTRANS_CLIENT_KEY");

  if (missing.length > 0) {
    return {
      ready: false,
      reason: "MISSING_CREDENTIALS",
      missing,
      message:
        "Konfigurasi Midtrans Sandbox belum lengkap di server. Hubungi pengelola sistem.",
    };
  }

  let notificationUrl: string | null = null;
  if (notificationUrlRaw) {
    try {
      const parsed = new URL(notificationUrlRaw);
      const isHttps = parsed.protocol === "https:";
      const isLocal =
        parsed.hostname === "localhost" ||
        parsed.hostname === "127.0.0.1" ||
        parsed.hostname === "0.0.0.0";
      if (!isHttps || isLocal) {
        return {
          ready: false,
          reason: "INVALID_NOTIFICATION_URL",
          missing: [],
          message:
            "MIDTRANS_NOTIFICATION_URL harus berupa URL HTTPS publik yang dapat dijangkau oleh Midtrans Sandbox.",
        };
      }
      notificationUrl = parsed.toString();
    } catch {
      return {
        ready: false,
        reason: "INVALID_NOTIFICATION_URL",
        missing: [],
        message: "Format MIDTRANS_NOTIFICATION_URL tidak valid.",
      };
    }
  }

  return {
    ready: true,
    config: {
      isProduction: false,
      merchantId,
      serverKey,
      signatureSecretKey,
      clientKey,
      notificationUrl,
    },
    webhookOverrideConfigured: Boolean(notificationUrl),
  };
}

export function getPublicMidtransClientConfig(
  env: Record<string, string | undefined> = process.env,
) {
  const isProdRaw = (env.MIDTRANS_IS_PRODUCTION ?? "false")
    .trim()
    .toLowerCase();
  const serverConfig = parseMidtransServerConfig(env);
  return {
    sandbox_only: isProdRaw === "false",
    snap_script_url: MIDTRANS_SANDBOX_SNAP_SCRIPT_URL,
    client_key: serverConfig.ready ? serverConfig.config.clientKey : null,
    can_start_payment:
      serverConfig.ready && serverConfig.webhookOverrideConfigured,
  };
}

export function computeMidtransWebhookSignature(
  params: {
    order_id: string;
    status_code: string;
    gross_amount: string;
  },
  signatureSecretKey: string,
): string {
  const payload = `${params.order_id}${params.status_code}${params.gross_amount}${signatureSecretKey}`;
  return createHash("sha512").update(payload, "utf8").digest("hex");
}

export function verifyMidtransWebhookSignature(
  params: {
    order_id: string;
    status_code: string;
    gross_amount: string;
    signature_key: string;
  },
  signatureSecretKey: string,
): boolean {
  if (!signatureSecretKey || !/^[a-fA-F0-9]{128}$/.test(params.signature_key)) {
    return false;
  }
  const expectedHex = computeMidtransWebhookSignature(
    params,
    signatureSecretKey,
  );
  const expectedBuf = Buffer.from(expectedHex, "hex");
  const receivedBuf = Buffer.from(params.signature_key.toLowerCase(), "hex");
  if (expectedBuf.length !== receivedBuf.length) return false;
  return timingSafeEqual(expectedBuf, receivedBuf);
}

export function generateTicketCode(): string {
  const bytes = randomBytes(8);
  const chars: string[] = [];
  for (const byte of bytes) {
    chars.push(TICKET_ALPHABET[byte % TICKET_ALPHABET.length]);
  }
  return `WRS-${chars.slice(0, 4).join("")}-${chars.slice(4, 8).join("")}`;
}

function readTicketSigningSecret(): string {
  const secret =
    process.env.AUTH_FLOW_SECRET?.trim() ||
    process.env.MIDTRANS_SIGNATURE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim();
  if (!secret || secret.length < 16) {
    throw new Error(
      "Server signing secret is required to derive workshop QR tokens.",
    );
  }
  return secret;
}

export function deriveOpaqueQrToken(
  bookingId: string,
  ticketCode: string,
  secretOverride?: string,
): string {
  const secret = secretOverride ?? readTicketSigningSecret();
  const digest = createHmac("sha256", secret)
    .update(`warisan-ticket-v1:${bookingId}:${ticketCode}`, "utf8")
    .digest("base64url");
  return `WRSQR1.${digest}`;
}

export function hashOpaqueQrToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function generateOrderAttemptSuffix(): string {
  return randomBytes(4).toString("hex");
}

export interface SnapCreateInput {
  orderId: string;
  grossAmount: number;
  sessionId: string;
  workshopTitle: string;
  customerName: string;
  customerEmail: string;
  finishUrl: string;
}

export interface SnapCreateResponse {
  token: string;
  redirect_url: string;
}

export interface MidtransStatusResponse {
  order_id: string;
  transaction_id: string | null;
  transaction_status: string;
  fraud_status: string | null;
  status_code: string;
  payment_type: string | null;
  gross_amount: string;
  currency: string;
  raw: Record<string, unknown>;
}

export interface MidtransHttpTransport {
  createSnapTransaction: (
    input: SnapCreateInput,
    config: MidtransServerConfig,
  ) => Promise<SnapCreateResponse>;
  fetchTransactionStatus: (
    orderId: string,
    config: MidtransServerConfig,
  ) => Promise<MidtransStatusResponse | null>;
  cancelOrExpireTransaction: (
    orderId: string,
    config: MidtransServerConfig,
  ) => Promise<{ cancelled: boolean; providerStatus: string | null }>;
}

function basicAuthHeader(serverKey: string): string {
  const credentials = `${serverKey}:`;
  return `Basic ${Buffer.from(credentials, "utf8").toString("base64")}`;
}

function sanitizeItemTitle(title: string): string {
  const cleaned = title.replaceAll(/\s+/g, " ").trim();
  if (cleaned.length <= 50) return cleaned;
  return `${cleaned.slice(0, 47)}...`;
}

export function redactMidtransPayload(
  raw: Record<string, unknown>,
): Record<string, unknown> {
  const allowedKeys = [
    "order_id",
    "transaction_id",
    "transaction_status",
    "fraud_status",
    "status_code",
    "status_message",
    "payment_type",
    "gross_amount",
    "currency",
    "transaction_time",
    "settlement_time",
    "expiry_time",
    "acquirer",
    "issuer",
    "store",
  ] as const;
  const output: Record<string, unknown> = {};
  for (const key of allowedKeys) {
    if (key in raw && raw[key] !== undefined) {
      output[key] = raw[key];
    }
  }
  if (Array.isArray(raw.va_numbers)) {
    output.va_banks = raw.va_numbers
      .filter(
        (item): item is Record<string, unknown> =>
          typeof item === "object" && item !== null,
      )
      .map((item) => (typeof item.bank === "string" ? item.bank : "unknown"));
  }
  return output;
}

const defaultMidtransTransport: MidtransHttpTransport = {
  async createSnapTransaction(input, config) {
    const headers: Record<string, string> = {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: basicAuthHeader(config.serverKey),
    };
    if (config.notificationUrl) {
      headers["X-Override-Notification"] = config.notificationUrl;
    }

    const body = {
      transaction_details: {
        order_id: input.orderId,
        gross_amount: input.grossAmount,
      },
      item_details: [
        {
          id: input.sessionId.slice(0, 50),
          price: input.grossAmount,
          quantity: 1,
          name: sanitizeItemTitle(input.workshopTitle),
        },
      ],
      customer_details: {
        first_name: input.customerName.slice(0, 50),
        email: input.customerEmail,
      },
      expiry: {
        duration: WORKSHOP_HOLD_MINUTES,
        unit: "minute",
      },
      callbacks: {
        finish: input.finishUrl,
      },
    };

    const response = await fetch(MIDTRANS_SANDBOX_SNAP_URL, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });

    const data = (await response.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (
      !response.ok ||
      !data ||
      typeof data.token !== "string" ||
      typeof data.redirect_url !== "string"
    ) {
      const errorMessages = Array.isArray(data?.error_messages)
        ? data.error_messages.filter((m): m is string => typeof m === "string")
        : [];
      const suffix = errorMessages.length > 0 ? `: ${errorMessages[0]}` : "";
      throw new Error(
        `Midtrans Snap Sandbox gagal membuat sesi pembayaran (HTTP ${response.status})${suffix}`,
      );
    }

    return {
      token: data.token,
      redirect_url: data.redirect_url,
    };
  },

  async fetchTransactionStatus(orderId, config) {
    const response = await fetch(
      `${MIDTRANS_SANDBOX_API_BASE}/${encodeURIComponent(orderId)}/status`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: basicAuthHeader(config.serverKey),
        },
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      },
    );

    const data = (await response.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (response.status === 404 || data?.status_code === "404") {
      return null;
    }

    if (
      !response.ok ||
      !data ||
      typeof data.order_id !== "string" ||
      typeof data.transaction_status !== "string"
    ) {
      throw new Error(
        `Gagal memeriksa status transaksi Midtrans Sandbox (HTTP ${response.status}).`,
      );
    }

    return {
      order_id: data.order_id,
      transaction_id:
        typeof data.transaction_id === "string" ? data.transaction_id : null,
      transaction_status: data.transaction_status,
      fraud_status:
        typeof data.fraud_status === "string" ? data.fraud_status : null,
      status_code:
        typeof data.status_code === "string"
          ? data.status_code
          : String(response.status),
      payment_type:
        typeof data.payment_type === "string" ? data.payment_type : null,
      gross_amount:
        typeof data.gross_amount === "string" ? data.gross_amount : "0",
      currency:
        typeof data.currency === "string" ? data.currency.toUpperCase() : "IDR",
      raw: data,
    };
  },

  async cancelOrExpireTransaction(orderId, config) {
    const auth = basicAuthHeader(config.serverKey);
    const attempt = async (action: "cancel" | "expire") => {
      const response = await fetch(
        `${MIDTRANS_SANDBOX_API_BASE}/${encodeURIComponent(orderId)}/${action}`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            Authorization: auth,
          },
          cache: "no-store",
          signal: AbortSignal.timeout(10_000),
        },
      );
      const data = (await response.json().catch(() => null)) as Record<
        string,
        unknown
      > | null;
      const status =
        typeof data?.transaction_status === "string"
          ? data.transaction_status
          : null;
      return { ok: response.ok, status };
    };

    const cancelRes = await attempt("cancel");
    if (cancelRes.ok) {
      return { cancelled: true, providerStatus: cancelRes.status ?? "cancel" };
    }
    const expireRes = await attempt("expire");
    if (expireRes.ok) {
      return { cancelled: true, providerStatus: expireRes.status ?? "expire" };
    }
    return { cancelled: false, providerStatus: null };
  },
};

let activeTransport: MidtransHttpTransport = defaultMidtransTransport;

export function setMidtransTransportForTests(
  transport: MidtransHttpTransport | null,
) {
  activeTransport = transport ?? defaultMidtransTransport;
}

export function getMidtransTransport(): MidtransHttpTransport {
  return activeTransport;
}
