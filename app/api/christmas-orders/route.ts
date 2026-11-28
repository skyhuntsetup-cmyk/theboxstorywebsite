import { NextRequest, NextResponse } from "next/server";
import { createChristmasOrder } from "../../../lib/christmasOrders";
import { syncCustomer } from "../../../lib/customerSync";

// Same in-memory rate limit pattern as /api/catalogue and the other public
// lead/order endpoints.
const attempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 10;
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

// Finalizes a Christmas catalogue order — gives it a trackable order
// number (/christmas/track looks orders up by this + phone) before the
// customer is handed off to WhatsApp to arrange payment.
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json({ success: false, error: "Too many requests, please try again shortly." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const { customerName, customerPhone, cartItems, subtotal, discountRate, discountAmount, total } = body;

    if (!customerName || !customerPhone || !Array.isArray(cartItems) || cartItems.length === 0) {
      return NextResponse.json({ success: false, error: "Name, WhatsApp number, and a non-empty cart are required." }, { status: 400 });
    }
    if (!total || Number(total) <= 0) {
      return NextResponse.json({ success: false, error: "A valid order total is required." }, { status: 400 });
    }

    const order = await createChristmasOrder({
      customerName,
      customerPhone,
      cartItems,
      subtotal: Number(subtotal) || 0,
      discountRate: Number(discountRate) || 0,
      discountAmount: Number(discountAmount) || 0,
      total: Number(total),
    });

    await syncCustomer({ phone: customerPhone, name: customerName });

    return NextResponse.json({ success: true, orderNumber: order.order_number, order });
  } catch (err) {
    console.error("Christmas order creation error:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
