"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader, ChevronDown, TreePine } from "lucide-react";
import { CHRISTMAS_ORDER_STATUSES, type ChristmasOrderRow, type ChristmasOrderStatus } from "../../lib/christmasOrders";

const listContainer = { animate: { transition: { staggerChildren: 0.04 } } };
const listItem = { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 } };

const STATUS_LABELS: Record<ChristmasOrderStatus, string> = {
  awaiting_payment: "Awaiting Payment",
  payment_confirmed: "Payment Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const STATUS_COLORS: Record<ChristmasOrderStatus, string> = {
  awaiting_payment: "bg-amber-100 text-amber-800",
  payment_confirmed: "bg-blue-100 text-blue-800",
  processing: "bg-indigo-100 text-indigo-800",
  shipped: "bg-emerald-100 text-emerald-800",
  delivered: "bg-emerald-600 text-white",
  cancelled: "bg-red-100 text-red-700",
};

export default function ChristmasOrdersTab() {
  const [orders, setOrders] = useState<ChristmasOrderRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | ChristmasOrderStatus>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    const res = await fetch("/api/admin/christmas-orders");
    const data = await res.json();
    if (data.success) setOrders(data.orders);
  }, []);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      await fetchOrders();
      setIsLoading(false);
    };
    load();
  }, [fetchOrders]);

  const updateStatus = async (id: string, status: ChristmasOrderStatus) => {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/admin/christmas-orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!data.success) {
        alert("Failed to update status: " + data.error);
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === id ? data.order : o)));
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOrders = orders.filter((o) => filter === "all" || o.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <p className="text-xs text-teal-deep/60 flex items-center space-x-1.5">
          <TreePine className="w-3.5 h-3.5" />
          <span>Every order finalized from /christmas, trackable by the customer via order number + WhatsApp.</span>
        </p>
        <div className="flex flex-wrap gap-1 bg-teal-deep/5 p-1 rounded-xl">
          {(["all", ...CHRISTMAS_ORDER_STATUSES] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`text-[11px] font-bold uppercase px-3 py-1.5 rounded-lg transition-colors ${
                filter === f ? "bg-teal-deep text-white" : "text-teal-deep/60 hover:bg-teal-deep/5"
              }`}
            >
              {f === "all" ? "All" : STATUS_LABELS[f]}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="py-12 flex justify-center"><Loader className="w-5 h-5 animate-spin text-teal-deep/40" /></div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-12 text-center text-xs text-teal-deep/40">No orders yet.</div>
      ) : (
        <motion.div variants={listContainer} initial="initial" animate="animate" className="space-y-2">
          <AnimatePresence initial={false}>
            {filteredOrders.map((order) => {
              const isExpanded = expandedId === order.id;
              return (
                <motion.div key={order.id} layout variants={listItem} exit={{ opacity: 0 }} className="bg-white border border-teal-deep/10 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : order.id)}
                    className="w-full flex items-center justify-between p-4 text-left"
                  >
                    <div className="flex items-center space-x-3">
                      <span className={`text-[11px] font-bold uppercase px-2 py-1 rounded-full ${STATUS_COLORS[order.status]}`}>
                        {STATUS_LABELS[order.status]}
                      </span>
                      <div className="text-xs">
                        <span className="font-mono font-bold text-teal-deep">{order.order_number}</span>
                        <div className="text-[12px] text-teal-deep/40">{order.customer_name} · {order.customer_phone} · {new Date(order.created_at).toLocaleDateString("en-IN")}</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <span className="text-xs font-bold text-teal-deep">₹{order.total}</span>
                      <ChevronDown className={`w-4 h-4 text-teal-deep/40 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                    </div>
                  </button>
                  {isExpanded && (
                    <div className="px-4 pb-4 space-y-3 border-t border-teal-deep/5 pt-3">
                      {order.cart_items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between text-[12px]">
                          <span className="text-teal-deep/70">{item.name} × {item.quantity}</span>
                          <span className="text-teal-deep/50">₹{item.price * item.quantity}</span>
                        </div>
                      ))}
                      <div className="text-[12px] text-teal-deep/50 pt-1 border-t border-teal-deep/5 space-y-0.5">
                        <div className="flex justify-between"><span>Subtotal</span><span>₹{order.subtotal}</span></div>
                        {order.discount_rate > 0 && (
                          <div className="flex justify-between"><span>Discount ({Math.round(order.discount_rate * 100)}%)</span><span>-₹{order.discount_amount}</span></div>
                        )}
                        <div className="flex justify-between font-bold text-teal-deep"><span>Total</span><span>₹{order.total}</span></div>
                      </div>
                      <div className="flex items-center space-x-2 pt-2">
                        <label className="text-[11px] font-bold text-teal-deep/60 uppercase">Update Status</label>
                        <select
                          value={order.status}
                          disabled={updatingId === order.id}
                          onChange={(e) => updateStatus(order.id, e.target.value as ChristmasOrderStatus)}
                          className="text-xs bg-background border border-teal-deep/15 rounded-lg px-2 py-1.5 focus:outline-none disabled:opacity-50"
                        >
                          {CHRISTMAS_ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                          ))}
                        </select>
                        {updatingId === order.id && <Loader className="w-3.5 h-3.5 animate-spin text-teal-deep/40" />}
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
