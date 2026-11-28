import { getSupabaseAdmin } from "./supabaseAdmin";
import { normalizePhone } from "./customerSync";

export type ChristmasOrderStatus =
  | "awaiting_payment"
  | "payment_confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export const CHRISTMAS_ORDER_STATUSES: ChristmasOrderStatus[] = [
  "awaiting_payment", "payment_confirmed", "processing", "shipped", "delivered", "cancelled",
];

export interface ChristmasOrderItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

export interface ChristmasOrderRow {
  id: string;
  order_number: string;
  created_at: string;
  updated_at: string;
  customer_name: string;
  customer_phone: string;
  cart_items: ChristmasOrderItem[];
  subtotal: number;
  discount_rate: number;
  discount_amount: number;
  total: number;
  status: ChristmasOrderStatus;
  notes: string | null;
}

// No 0/O/1/I — avoids confusion when an order number is read aloud over a
// call or typed back in by hand.
const SUFFIX_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomSuffix(length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) out += SUFFIX_CHARS[Math.floor(Math.random() * SUFFIX_CHARS.length)];
  return out;
}

function generateOrderNumber(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `XMAS-${yy}${mm}${dd}-${randomSuffix(4)}`;
}

interface CreateOrderInput {
  customerName: string;
  customerPhone: string;
  cartItems: ChristmasOrderItem[];
  subtotal: number;
  discountRate: number;
  discountAmount: number;
  total: number;
}

/** Creates a christmas_orders row with a freshly generated order number.
 * The UNIQUE constraint on order_number is the real guarantee; this just
 * retries with a new random suffix on the astronomically rare collision so
 * that doesn't surface as a 500 to the customer. */
export async function createChristmasOrder(input: CreateOrderInput): Promise<ChristmasOrderRow> {
  const supabase = getSupabaseAdmin();
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await supabase
      .from("christmas_orders")
      .insert([{
        order_number: generateOrderNumber(),
        customer_name: input.customerName,
        customer_phone: input.customerPhone,
        cart_items: input.cartItems,
        subtotal: input.subtotal,
        discount_rate: input.discountRate,
        discount_amount: input.discountAmount,
        total: input.total,
      }])
      .select()
      .single();
    if (!error) return data as ChristmasOrderRow;
    lastError = error;
    if ((error as { code?: string }).code !== "23505") break; // not a unique_violation — no point retrying
  }
  throw lastError instanceof Error ? lastError : new Error("Could not create order — please try again.");
}

/** Phone-gated lookup for the public tracking page. Both sides are run
 * through the same last-10-digits normalization lib/customerSync.ts uses,
 * so +91/spacing differences don't cause false negatives — but an invalid
 * phone on either side is never treated as a match. */
export async function findChristmasOrder(orderNumber: string, phone: string): Promise<ChristmasOrderRow | null> {
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("christmas_orders")
    .select("*")
    .eq("order_number", orderNumber.trim().toUpperCase())
    .maybeSingle();
  if (!data) return null;

  const storedPhone = normalizePhone(data.customer_phone);
  const givenPhone = normalizePhone(phone);
  if (!storedPhone || !givenPhone || storedPhone !== givenPhone) return null;

  return data as ChristmasOrderRow;
}
