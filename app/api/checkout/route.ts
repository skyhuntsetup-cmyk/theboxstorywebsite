import { NextResponse } from "next/server";
import { supabase } from "../../../lib/supabase";
import { createRazorpayOrder, getPublicKeyId } from "../../../lib/razorpay";

// Same in-memory rate limit pattern as /api/catalogue, /api/contact, etc.
const attempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 15;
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

// Step 1 of checkout: records the order as "pending" and opens a Razorpay
// order against it. The order only flips to "paid" once the payment is
// verified — see /api/checkout/verify (browser redirect path) and
// /api/webhooks/razorpay (server-to-server path), both of which land on
// lib/orderFulfillment's markOrderPaid. Recording the order here (rather
// than only after payment) means an abandoned/failed payment still leaves a
// "pending" row in the admin panel instead of vanishing silently.
export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json({ error: "Too many requests, please try again shortly." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const {
      deliveryMode,
      subtotal,
      customerName,
      customerPhone,
      customerEmail,
      shippingAddress,
      magicalLinkDetails,
      items,
    } = body;

    if (!subtotal || Number(subtotal) <= 0) {
      return NextResponse.json({ error: "A valid order amount is required." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("orders")
      .insert([
        {
          delivery_mode: deliveryMode,
          subtotal,
          customer_name: customerName || null,
          customer_phone: customerPhone || null,
          customer_email: customerEmail || null,
          shipping_address: shippingAddress || null,
          magical_link_details: magicalLinkDetails || null,
          items,
          status: "pending",
        },
      ])
      .select()
      .single();

    if (error) {
      console.error("Supabase insert error:", error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    let razorpayOrder;
    try {
      razorpayOrder = await createRazorpayOrder(Number(subtotal), data.id);
    } catch (rzpErr) {
      console.error("Razorpay order creation failed:", rzpErr);
      // Leave the pending order row in place (visible in admin as an
      // abandoned attempt) and surface the error to the customer.
      return NextResponse.json(
        { error: rzpErr instanceof Error ? rzpErr.message : "Could not start payment." },
        { status: 502 }
      );
    }

    await supabase.from("orders").update({ razorpay_order_id: razorpayOrder.id }).eq("id", data.id);

    return NextResponse.json({
      success: true,
      dbOrderId: data.id,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId: getPublicKeyId(),
    });
  } catch (err) {
    console.error("API error:", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
