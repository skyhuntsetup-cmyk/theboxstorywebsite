import { getSupabaseAdmin } from "./supabaseAdmin";
import { syncCustomer } from "./customerSync";
import { notifyCustomer, notifyAdmin } from "./aisensy";
import type { Order } from "./types";

/** Marks a pending order paid and fires the customer/admin WhatsApp
 * notifications — called from both app/api/checkout/verify (the browser
 * redirect path) and app/api/webhooks/razorpay (the server-to-server path),
 * which can race each other. The UPDATE's `.eq("status", "pending")` makes
 * the transition atomic and idempotent: only whichever caller gets there
 * first actually flips the row and sends notifications; the other sees zero
 * rows affected and knows someone else already handled it.
 *
 * Returns the updated order if THIS call performed the transition, or null
 * if the order was already paid (or doesn't exist) — callers should treat
 * null as "nothing to do," not necessarily an error. */
export async function markOrderPaid(razorpayOrderId: string, razorpayPaymentId: string): Promise<Order | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("orders")
    .update({ status: "paid", razorpay_payment_id: razorpayPaymentId })
    .eq("razorpay_order_id", razorpayOrderId)
    .eq("status", "pending")
    .select()
    .maybeSingle();

  if (error) {
    console.error("markOrderPaid update failed:", error);
    return null;
  }
  if (!data) return null; // already paid by the other path, or unknown order — no-op

  const order = data as Order;
  await syncCustomer({ phone: order.customer_phone, name: order.customer_name, email: order.customer_email });
  if (order.customer_phone && order.customer_name) {
    const detail = `Your order worth ₹${order.subtotal} has been recorded (Order ID: ${order.id.slice(0, 8)}).`;
    await Promise.all([
      notifyCustomer({ name: order.customer_name, phone: order.customer_phone, detail }),
      notifyAdmin({ eventType: "Order", name: order.customer_name, phone: order.customer_phone, detail: `₹${order.subtotal} · ${order.delivery_mode} delivery` }),
    ]);
  }
  return order;
}

/** Looks up an order by its Razorpay order id, regardless of status — used
 * when markOrderPaid returns null so the caller can tell "already paid"
 * (fine) apart from "no such order" (not fine). */
export async function findOrderByRazorpayOrderId(razorpayOrderId: string): Promise<Order | null> {
  const supabase = getSupabaseAdmin();
  const { data } = await supabase.from("orders").select("*").eq("razorpay_order_id", razorpayOrderId).maybeSingle();
  return (data as Order) || null;
}
