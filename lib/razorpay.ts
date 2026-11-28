// Thin wrapper around Razorpay's REST API — no SDK dependency, same
// fetch-based style as lib/aisensy.ts. Two things happen here: creating an
// order before showing the checkout widget, and verifying the payment
// signature Razorpay hands back afterwards (plus the separate webhook
// signature, which is the more trustworthy confirmation — see
// app/api/webhooks/razorpay/route.ts).
import crypto from "crypto";

const RAZORPAY_API = "https://api.razorpay.com/v1";

function basicAuthHeader(): string {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new Error("Razorpay is not configured — set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.");
  }
  return "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
}

/** The key id is public by design (it's what the checkout widget uses
 * client-side) — safe to hand back in an API response, no NEXT_PUBLIC_ var
 * needed. */
export function getPublicKeyId(): string {
  const keyId = process.env.RAZORPAY_KEY_ID;
  if (!keyId) throw new Error("RAZORPAY_KEY_ID is not set.");
  return keyId;
}

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
}

/** Creates a Razorpay order for `amountRupees`. Razorpay wants paise. */
export async function createRazorpayOrder(amountRupees: number, receipt: string): Promise<RazorpayOrder> {
  const amountPaise = Math.round(amountRupees * 100);
  if (amountPaise < 100) {
    throw new Error("Order amount must be at least ₹1.");
  }
  const res = await fetch(`${RAZORPAY_API}/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: basicAuthHeader() },
    body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt, payment_capture: 1 }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.description || "Failed to create Razorpay order.");
  }
  return { id: data.id, amount: data.amount, currency: data.currency };
}

/** Verifies the (order_id, payment_id, signature) triple the checkout
 * widget's `handler` callback hands back. Per Razorpay's docs this is
 * HMAC-SHA256 of "order_id|payment_id" using the key secret. */
export function verifyPaymentSignature(razorpayOrderId: string, razorpayPaymentId: string, signature: string): boolean {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) return false;
  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");
  return timingSafeEqualHex(expected, signature);
}

/** Verifies a Razorpay webhook request body against the
 * X-Razorpay-Signature header, using the separate webhook secret configured
 * in the Razorpay dashboard (Settings → Webhooks) — NOT the API key secret. */
export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) return false;
  const expected = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
  return timingSafeEqualHex(expected, signature);
}

function timingSafeEqualHex(expectedHex: string, actualHex: string): boolean {
  if (!actualHex) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const actual = Buffer.from(actualHex, "hex");
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}
