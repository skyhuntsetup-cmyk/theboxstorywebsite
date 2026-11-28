import { NextResponse } from "next/server";
import { verifyPaymentSignature } from "../../../../lib/razorpay";
import { markOrderPaid, findOrderByRazorpayOrderId } from "../../../../lib/orderFulfillment";

// Same in-memory rate limit pattern as the other public endpoints.
const attempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 20;
const WINDOW_MS = 5 * 60 * 1000;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || now > entry.resetAt) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_ATTEMPTS;
}

// Step 2 of checkout: the browser lands here right after Razorpay's
// checkout widget calls its `handler` callback. This is the fast path for
// the user-facing success screen; app/api/webhooks/razorpay is the
// authoritative backstop in case the browser never gets here (closed tab,
// network drop after payment actually succeeded).
export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json({ success: false, error: "Too many requests, please try again shortly." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ success: false, error: "Missing payment reference." }, { status: 400 });
    }

    if (!verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
      return NextResponse.json({ success: false, error: "Payment verification failed." }, { status: 400 });
    }

    const paidOrder = await markOrderPaid(razorpay_order_id, razorpay_payment_id);
    if (paidOrder) {
      return NextResponse.json({ success: true, order: paidOrder });
    }

    // markOrderPaid returns null if the row wasn't in "pending" anymore —
    // either the webhook already paid it (fine, same outcome) or something
    // is actually wrong. Distinguish by re-reading the row.
    const existing = await findOrderByRazorpayOrderId(razorpay_order_id);
    if (existing?.status === "paid") {
      return NextResponse.json({ success: true, order: existing });
    }
    return NextResponse.json({ success: false, error: "Order not found or already in an unexpected state." }, { status: 409 });
  } catch (err) {
    console.error("Checkout verify error:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
