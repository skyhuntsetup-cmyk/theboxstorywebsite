"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  PackageSearch, Loader, ArrowLeft, Check,
} from "lucide-react";
import type { ChristmasOrderRow, ChristmasOrderStatus } from "../../../lib/christmasOrders";

const XMAS_RED = "#B3192A";
const XMAS_GREEN = "#0F5C3D";

// Linear progression a normal order moves through — "cancelled" is a
// separate terminal state shown distinctly, not a step on this line.
const STATUS_STEPS: { key: ChristmasOrderStatus; label: string }[] = [
  { key: "awaiting_payment", label: "Awaiting Payment" },
  { key: "payment_confirmed", label: "Payment Confirmed" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];

function StatusStepper({ status }: { status: ChristmasOrderStatus }) {
  if (status === "cancelled") {
    return (
      <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-4 text-center">
        <span className="text-sm font-bold text-red-700">This order was cancelled.</span>
      </div>
    );
  }
  const currentIndex = STATUS_STEPS.findIndex((s) => s.key === status);
  return (
    <div className="space-y-0">
      {STATUS_STEPS.map((step, idx) => {
        const isDone = idx <= currentIndex;
        const isLast = idx === STATUS_STEPS.length - 1;
        return (
          <div key={step.key} className="flex items-start">
            <div className="flex flex-col items-center mr-3">
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-white"
                style={{ backgroundColor: isDone ? XMAS_GREEN : "#e2e8f0" }}
              >
                {isDone ? <Check className="w-4 h-4" /> : <span className="w-2 h-2 rounded-full bg-white" />}
              </div>
              {!isLast && <div className="w-0.5 flex-1 min-h-[24px]" style={{ backgroundColor: idx < currentIndex ? XMAS_GREEN : "#e2e8f0" }} />}
            </div>
            <div className="pb-6">
              <span className={`text-sm ${isDone ? "font-bold" : "text-slate-400"}`} style={isDone ? { color: XMAS_GREEN } : undefined}>
                {step.label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TrackOrderForm() {
  const searchParams = useSearchParams();
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<ChristmasOrderRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const lookup = useCallback(async (num: string, ph: string) => {
    if (!num.trim() || !ph.trim()) return;
    setIsLoading(true);
    setError(null);
    setOrder(null);
    try {
      const res = await fetch(`/api/christmas-orders/track?order_number=${encodeURIComponent(num.trim())}&phone=${encodeURIComponent(ph.trim())}`);
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "No matching order found.");
        return;
      }
      setOrder(data.order);
    } catch {
      setError("Something went wrong — please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const qOrder = searchParams.get("order");
    const qPhone = searchParams.get("phone");
    if (qOrder && qPhone) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrating from URL query, only possible post-mount
      setOrderNumber(qOrder);
      setPhone(qPhone);
      lookup(qOrder, qPhone);
    }
  }, [searchParams, lookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lookup(orderNumber, phone);
  };

  return (
    <div className="min-h-screen bg-[#FFF8EE] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md space-y-6">
        <Link href="/christmas" className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-500 hover:text-slate-700">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Christmas Catalogue</span>
        </Link>

        <div className="bg-white border-2 rounded-[32px] p-8 shadow-sm space-y-6" style={{ borderColor: `${XMAS_GREEN}22` }}>
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto text-white" style={{ backgroundColor: XMAS_GREEN }}>
              <PackageSearch className="w-7 h-7" />
            </div>
            <h1 className="font-heading text-2xl font-black" style={{ color: XMAS_GREEN }}>Track Your Order</h1>
            <p className="text-xs text-slate-500">Enter your order number and the WhatsApp number you placed it with.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            <div className="space-y-1">
              <label className="text-[12px] font-bold text-slate-600 uppercase tracking-wider">Order Number</label>
              <input
                type="text" required value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="XMAS-261128-7F3K"
                className="w-full bg-[#FFF8EE] border border-slate-200 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-[#0F5C3D]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[12px] font-bold text-slate-600 uppercase tracking-wider">WhatsApp Number</label>
              <input
                type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full bg-[#FFF8EE] border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#0F5C3D]"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 text-white rounded-xl font-bold text-sm transition-colors flex items-center justify-center space-x-2 hover:opacity-90 disabled:opacity-60"
              style={{ backgroundColor: XMAS_GREEN }}
            >
              {isLoading ? <Loader className="w-4 h-4 animate-spin" /> : <span>Track Order</span>}
            </button>
          </form>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700 text-center">{error}</div>
          )}

          {order && (
            <div className="space-y-5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-bold" style={{ color: XMAS_GREEN }}>{order.order_number}</span>
                <span className="text-xs text-slate-400">{new Date(order.created_at).toLocaleDateString("en-IN")}</span>
              </div>

              <StatusStepper status={order.status} />

              <div className="space-y-2">
                {order.cart_items.map((item) => (
                  <div key={item.id} className="flex justify-between text-xs">
                    <span className="text-slate-600">{item.name} × {item.quantity}</span>
                    <span className="text-slate-500">₹{item.price * item.quantity}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 pt-2 border-t border-slate-100 text-xs">
                <div className="flex justify-between text-slate-500"><span>Subtotal</span><span>₹{order.subtotal}</span></div>
                {order.discount_rate > 0 && (
                  <div className="flex justify-between font-bold" style={{ color: XMAS_RED }}>
                    <span>Discount ({Math.round(order.discount_rate * 100)}%)</span>
                    <span>-₹{order.discount_amount}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-slate-800 pt-1"><span>Total</span><span>₹{order.total}</span></div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#FFF8EE] flex items-center justify-center">
        <Loader className="w-6 h-6 animate-spin" style={{ color: XMAS_GREEN }} />
      </div>
    }>
      <TrackOrderForm />
    </Suspense>
  );
}
