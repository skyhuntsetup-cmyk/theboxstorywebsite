import { NextRequest, NextResponse } from "next/server";
import { findChristmasOrder } from "../../../../lib/christmasOrders";

// Same in-memory rate limit pattern as the other public endpoints — a bit
// tighter here since this is a lookup, not a one-shot submission.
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

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json({ success: false, error: "Too many requests, please try again shortly." }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const orderNumber = searchParams.get("order_number");
  const phone = searchParams.get("phone");

  if (!orderNumber || !phone) {
    return NextResponse.json({ success: false, error: "Order number and WhatsApp number are both required." }, { status: 400 });
  }

  try {
    const order = await findChristmasOrder(orderNumber, phone);
    if (!order) {
      return NextResponse.json({ success: false, error: "No matching order — double-check the order number and the WhatsApp number used to place it." }, { status: 404 });
    }
    return NextResponse.json({ success: true, order });
  } catch (err) {
    console.error("Christmas order tracking error:", err);
    return NextResponse.json({ success: false, error: "Something went wrong looking that up." }, { status: 500 });
  }
}
