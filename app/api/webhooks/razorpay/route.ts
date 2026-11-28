import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "../../../../lib/razorpay";
import { markOrderPaid } from "../../../../lib/orderFulfillment";

// Server-to-server backstop for payment confirmation — configure this URL
// in the Razorpay dashboard under Settings → Webhooks, subscribed to the
// "payment.captured" event, with a webhook secret set in
// RAZORPAY_WEBHOOK_SECRET (this is a separate secret from the API
// key/secret pair). This exists because /api/checkout/verify only runs if
// the customer's browser is still around after paying — if they close the
// tab mid-redirect, this is the only thing that still marks the order paid.
//
// No rate limiting here deliberately: this is only ever called by
// Razorpay's servers, gated by the signature check below, not by end users.
export async function POST(request: Request) {
  const signature = request.headers.get("x-razorpay-signature") || "";
  const rawBody = await request.text();

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  try {
    const payload = JSON.parse(rawBody);
    if (payload.event === "payment.captured") {
      const payment = payload.payload?.payment?.entity;
      if (payment?.order_id && payment?.id) {
        await markOrderPaid(payment.order_id, payment.id);
      }
    }
    // Other events (order.paid, payment.failed, refund.*, ...) are ignored
    // for now — acknowledge them so Razorpay doesn't keep retrying.
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Razorpay webhook error:", err);
    return NextResponse.json({ error: "Malformed webhook payload." }, { status: 400 });
  }
}
