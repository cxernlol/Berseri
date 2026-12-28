import "server-only";
import { createHash, timingSafeEqual } from "crypto";

export const MIDTRANS_PAYMENT_EXPIRY_MINUTES = 120;

export function formatMidtransTimestamp(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day} ${value.hour}:${value.minute}:${value.second} +0700`;
}

export function parseMidtransExpiryTime(value?: string | null): string | null {
  if (!value) return null;
  const timestamp = value.trim().replace(" ", "T");
  const withTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp) ? timestamp : `${timestamp}+07:00`;
  const parsed = new Date(withTimezone);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export const MIDTRANS_ENABLED_PAYMENTS: Record<string, string[]> = {
  transfer_bank: ["bca_va", "bni_va", "bri_va", "permata_va", "echannel", "other_va"],
  qris: ["gopay", "other_qris"],
  kartu_kredit: ["credit_card"],
};

export function getMidtransConfig() {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim() || "";
  const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
  const snapApiUrl = isProd
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";
  const coreApiUrl = isProd
    ? "https://api.midtrans.com/v2"
    : "https://api.sandbox.midtrans.com/v2";
  return { serverKey, snapApiUrl, coreApiUrl };
}

export function midtransAuthHeader(serverKey: string) {
  return `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`;
}

export function verifyMidtransSignature(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  signatureKey: string,
  serverKey: string
): boolean {
  const expected = createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signatureKey.toLowerCase(), "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function isMidtransPaid(transactionStatus?: string, fraudStatus?: string) {
  return (
    transactionStatus === "settlement" ||
    (transactionStatus === "capture" && (!fraudStatus || fraudStatus === "accept"))
  );
}
