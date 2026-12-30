"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import { jsPDF } from "jspdf";
import { motion } from "framer-motion";
import {
  ShoppingBag, Plus, Minus, Trash2, Gift, Loader, MessageCircle, X, ArrowRight,
  TreePine, Volume2, VolumeX, Camera, Sparkles, Eye, CheckCircle2, FileText, PackageSearch, Copy, Check,
} from "lucide-react";
import {
  CHRISTMAS_PRODUCTS, CHRISTMAS_CATEGORIES, type ChristmasProduct,
} from "../../data/christmas-catalogue";

const LEAD_STORAGE_KEY = "tbs_christmas_lead";
const WHATSAPP_NUMBER = "917838783488";

// Festive tiered discount — applied automatically based on cart subtotal,
// no code needed. Ascending so getNextTier can just find the first
// threshold not yet met.
const DISCOUNT_TIERS: { threshold: number; rate: number }[] = [
  { threshold: 1000, rate: 0.05 },
  { threshold: 2000, rate: 0.10 },
  { threshold: 3000, rate: 0.15 },
];

function getDiscountRate(amount: number): number {
  let rate = 0;
  for (const tier of DISCOUNT_TIERS) {
    if (amount >= tier.threshold) rate = tier.rate;
  }
  return rate;
}

function getNextTier(amount: number): { threshold: number; rate: number } | null {
  return DISCOUNT_TIERS.find((t) => amount < t.threshold) || null;
}

// Christmas red/green — deliberately not the site's teal/rani-pink palette;
// this page is a one-season reskin, kept local rather than touching
// globals.css.
const XMAS_RED = "#B3192A";
const XMAS_RED_DARK = "#7A1120";
const XMAS_GREEN = "#0F5C3D";

// Christmas 2026 has passed — the catalogue stays up for browsing, but new
// orders are closed. Flip this back to true next season to restore the
// name/WhatsApp gate, cart, and WhatsApp checkout handoff.
const ORDERS_OPEN = false;

interface CartLine {
  key: string; // productId, or productId::variantLabel for variant SKUs
  name: string;
  price: number;
  image: string;
  quantity: number;
  needsPersonalization: boolean;
}

interface Snowflake {
  id: number;
  left: number;
  delay: number;
  duration: number;
  size: number;
  opacity: number;
}

// Lightweight CSS-only snowfall — no asset, and fully absent for anyone with
// prefers-reduced-motion set (see the @media gate in the <style> block below
// rather than a JS check, so there's no hydration flash either way).
// Math.random() is impure, so the flake layout is rolled in an effect
// (post-mount, exempt from React's render-purity rule) rather than during
// render — it also sidesteps any server/client markup mismatch, since the
// page starts with zero flakes on both sides and only fills in client-side.
function Snowfall() {
  const [flakes, setFlakes] = useState<Snowflake[]>([]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time client-only randomization, deliberately post-mount
    setFlakes(
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 10,
        duration: 8 + Math.random() * 10,
        size: 6 + Math.random() * 10,
        opacity: 0.35 + Math.random() * 0.5,
      }))
    );
  }, []);
  return (
    <div className="xmas-snowfall pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          className="xmas-snowflake absolute top-[-5%] rounded-full bg-white"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDelay: `${f.delay}s`,
            animationDuration: `${f.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

interface FinalizedOrder {
  orderNumber: string;
  total: number;
  pdfUrl: string | null;
}

export default function ChristmasCataloguePage() {
  const [step, setStep] = useState<"info" | "browse" | "confirmed">(ORDERS_OPEN ? "info" : "browse");
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedVariant, setSelectedVariant] = useState<Record<string, string>>({});
  const [cart, setCart] = useState<CartLine[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string } | null>(null);
  const [finalizedOrder, setFinalizedOrder] = useState<FinalizedOrder | null>(null);
  const [orderNumberCopied, setOrderNumberCopied] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [musicAvailable, setMusicAvailable] = useState(true);

  useEffect(() => {
    const saved = sessionStorage.getItem(LEAD_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.name && parsed.whatsapp) {
          // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrating from sessionStorage, only possible post-mount
          setName(parsed.name);
          setWhatsapp(parsed.whatsapp);
          setStep("browse");
        }
      } catch {
        // ignore corrupt storage
      }
    }
  }, []);

  // Close the image lightbox on Escape, same pattern as the cart drawer.
  useEffect(() => {
    if (!lightboxImage) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxImage(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxImage]);

  const toggleMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isMusicPlaying) {
      audio.pause();
      setIsMusicPlaying(false);
    } else {
      audio.volume = 0.35;
      audio.play().then(() => setIsMusicPlaying(true)).catch(() => setMusicAvailable(false));
    }
  }, [isMusicPlaying]);

  const handleStartBrowsing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !whatsapp.trim()) return;
    sessionStorage.setItem(LEAD_STORAGE_KEY, JSON.stringify({ name: name.trim(), whatsapp: whatsapp.trim() }));
    setStep("browse");
  };

  const filteredProducts = useMemo(() => {
    if (selectedCategory === "All") return CHRISTMAS_PRODUCTS;
    return CHRISTMAS_PRODUCTS.filter((p) => p.category === selectedCategory);
  }, [selectedCategory]);

  const activePrice = (product: ChristmasProduct): { price: number; variantLabel?: string } => {
    if (product.variants) {
      const label = selectedVariant[product.id] || product.variants[0].label;
      const variant = product.variants.find((v) => v.label === label) || product.variants[0];
      return { price: variant.price, variantLabel: variant.label };
    }
    return { price: product.price ?? 0 };
  };

  const addToCart = (product: ChristmasProduct) => {
    const { price, variantLabel } = activePrice(product);
    const key = variantLabel ? `${product.id}::${variantLabel}` : product.id;
    const displayName = variantLabel ? `${product.name} (${variantLabel})` : product.name;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, {
        key, name: displayName, price, image: product.image, quantity: 1,
        needsPersonalization: !!product.needsPersonalization,
      }];
    });
    setIsCartOpen(true);
  };

  const updateQuantity = (key: string, delta: number) => {
    setCart((prev) => prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + delta } : i)).filter((i) => i.quantity > 0));
  };

  const removeFromCart = (key: string) => setCart((prev) => prev.filter((i) => i.key !== key));

  const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const discountRate = getDiscountRate(subtotal);
  const discountAmount = Math.round(subtotal * discountRate);
  const total = subtotal - discountAmount;
  const nextTier = getNextTier(subtotal);
  const hasPersonalizedItems = cart.some((i) => i.needsPersonalization);

  // Builds the order PDF client-side and returns a blob: URL to it — never
  // throws; a PDF hiccup shouldn't stop the order from being finalized or
  // sent on WhatsApp, since the message itself already has the full
  // breakdown. The PDF becomes an on-demand "View Order PDF" link on the
  // confirmation screen rather than something we try to auto-download or
  // auto-open — a plain link click is never blocked by a popup blocker,
  // which repeated forced-download attempts on mobile sometimes were.
  const buildOrderPdf = (orderNumber: string): string | null => {
    try {
      const doc = new jsPDF();
      let y = 20;

      doc.setFontSize(18);
      doc.setTextColor(179, 25, 42);
      doc.text("The Box Story — Christmas Catalogue 2026", 14, y);
      y += 8;
      doc.setFontSize(10);
      doc.setTextColor(120);
      doc.text("Order Summary", 14, y);
      y += 7;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(15, 92, 61);
      doc.text(`Order #${orderNumber}`, 14, y);
      doc.setFont("helvetica", "normal");
      y += 9;

      doc.setTextColor(0);
      doc.setFontSize(11);
      doc.text(`Customer: ${name}`, 14, y); y += 6;
      doc.text(`WhatsApp: ${whatsapp}`, 14, y); y += 6;
      doc.text(`Date: ${new Date().toLocaleDateString("en-IN")}`, 14, y); y += 10;

      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text("Item", 14, y);
      doc.text("Qty", 130, y);
      doc.text("Price", 150, y);
      doc.text("Subtotal", 175, y);
      doc.setFont("helvetica", "normal");
      y += 4;
      doc.line(14, y, 196, y);
      y += 6;

      cart.forEach((item) => {
        if (y > 275) { doc.addPage(); y = 20; }
        doc.text(item.name.slice(0, 55), 14, y);
        doc.text(String(item.quantity), 130, y);
        doc.text(`Rs ${item.price}`, 150, y);
        doc.text(`Rs ${item.price * item.quantity}`, 175, y);
        y += 7;
      });

      y += 4;
      doc.line(14, y, 196, y);
      y += 8;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(80);
      doc.text(`Subtotal: Rs ${subtotal}`, 100, y);
      y += 6;
      if (discountRate > 0) {
        doc.setTextColor(179, 25, 42);
        doc.text(`Festive Discount (${Math.round(discountRate * 100)}% off): -Rs ${discountAmount}`, 100, y);
        y += 6;
      }
      doc.setTextColor(0);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text(`Total: Rs ${total}`, 100, y);

      if (hasPersonalizedItems) {
        y += 10;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(120);
        doc.text("Note: some items need a photo and/or name for personalization —", 14, y);
        y += 5;
        doc.text("our team will message you on WhatsApp to collect these.", 14, y);
      }

      // jsPDF's type definitions claim "bloburl" returns a URL object, but
      // it actually returns a plain blob: string at runtime in this
      // version (verified directly) — the cast works around the stale type.
      return doc.output("bloburl") as unknown as string;
    } catch (err) {
      console.error("PDF generation failed (non-blocking):", err);
      return null;
    }
  };

  const handleFinalizeOrder = async () => {
    if (cart.length === 0) return;
    setIsCheckingOut(true);

    // Open the WhatsApp tab synchronously, right here in the click handler —
    // mobile Safari/Chrome only allow window.open() without blocking it as a
    // popup when it happens in direct response to the click, not after an
    // await. We redirect this already-open tab once the order's actually
    // been created, further down.
    const whatsappTab = window.open("", "_blank");

    try {
      // 1. Finalize the order server-side — this is what gives it a
      // trackable order number and makes it show up in /admin's Christmas
      // Orders tab, independent of whether the WhatsApp handoff below ever
      // completes.
      const orderRes = await fetch("/api/christmas-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name,
          customerPhone: whatsapp,
          cartItems: cart.map((i) => ({ id: i.key, name: i.name, price: i.price, image: i.image, quantity: i.quantity })),
          subtotal, discountRate, discountAmount, total,
        }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData.success) {
        throw new Error(orderData.error || "Could not finalize the order — please try again.");
      }
      const orderNumber: string = orderData.orderNumber;

      // 2. Order PDF, on-demand — see buildOrderPdf's comment.
      const pdfUrl = buildOrderPdf(orderNumber);

      // 3. Also feed the existing lead/notification pipeline (admin Leads
      // tab + AiSensy WhatsApp alerts) — unchanged, non-blocking.
      fetch("/api/catalogue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, whatsapp, subtotal: total, source: "christmas",
          cart_items: cart.map((i) => ({ id: i.key, name: i.name, price: i.price, image: i.image, quantity: i.quantity })),
        }),
      }).catch(() => { /* non-blocking */ });

      // 4. Hand off to WhatsApp — framed as an already-placed order, asking
      // how to pay, with the order number so support can find it instantly.
      const lines = cart.map((i) => `• ${i.name} x${i.quantity} — ₹${i.price * i.quantity}`).join("\n");
      const personalizationNote = hasPersonalizedItems
        ? "\n\n(Some items need a photo/name for personalization — I'll share that here.)"
        : "";
      const priceBreakdown = discountRate > 0
        ? `Subtotal: ₹${subtotal}\nFestive Discount (${Math.round(discountRate * 100)}% off): -₹${discountAmount}\nTotal: ₹${total}`
        : `Total: ₹${total}`;
      const message =
        `🎄 Hi The Box Story! I have placed the following order (Order #${orderNumber}):\n\n${lines}\n\n${priceBreakdown}\n\n` +
        `My name: ${name}\nMy WhatsApp: ${whatsapp}${personalizationNote}\n\n` +
        `How do I make the payment?`;
      const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
      if (whatsappTab) {
        whatsappTab.location.href = waUrl;
      } else {
        // Popup was blocked despite the synchronous open (some browsers
        // still refuse an empty-URL window.open) — fall back to a direct
        // open.
        window.open(waUrl, "_blank");
      }

      // 5. Done — show the on-page confirmation and clear the cart; this
      // order is finalized, not just a tentative list anymore.
      setFinalizedOrder({ orderNumber, total, pdfUrl });
      setCart([]);
      setIsCartOpen(false);
      setStep("confirmed");
    } catch (err) {
      whatsappTab?.close();
      alert(err instanceof Error ? err.message : "Something went wrong finalizing your order — please try again.");
    } finally {
      setIsCheckingOut(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(180deg, #FFF8EE 0%, #FFFDF9 320px)" }}>
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .xmas-snowflake { animation: xmas-fall linear infinite; }
          @keyframes xmas-fall {
            0% { transform: translateY(0) translateX(0); }
            50% { transform: translateY(50vh) translateX(12px); }
            100% { transform: translateY(105vh) translateX(-8px); }
          }
        }
      `}</style>

      <audio ref={audioRef} src="/audio/christmas-bgm.mp3" loop onError={() => setMusicAvailable(false)} />

      {musicAvailable && (
        <button
          onClick={toggleMusic}
          className="fixed bottom-6 right-6 z-[60] w-12 h-12 rounded-full shadow-lg flex items-center justify-center text-white transition-transform hover:scale-105"
          style={{ backgroundColor: XMAS_RED }}
          aria-label={isMusicPlaying ? "Pause Christmas music" : "Play Christmas music"}
        >
          {isMusicPlaying ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
        </button>
      )}

      {step === "info" ? (
        <div className="relative min-h-[85vh] flex items-center justify-center px-6 py-12 overflow-hidden">
          <Snowfall />
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative w-full max-w-md bg-white border-2 rounded-[32px] p-8 shadow-xl space-y-6 text-center"
            style={{ borderColor: `${XMAS_RED}22` }}
          >
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto text-white"
              style={{ backgroundColor: XMAS_RED }}
            >
              <TreePine className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <span className="text-[11px] uppercase font-black tracking-widest px-3 py-1 rounded-full" style={{ color: XMAS_RED, backgroundColor: `${XMAS_RED}11` }}>
                Christmas Catalogue 2026
              </span>
              <h1 className="font-heading text-3xl font-black" style={{ color: XMAS_GREEN }}>
                🎄 Build Your Christmas Order
              </h1>
              <p className="text-xs text-slate-500">Browse hampers, stocking stuffers, mugs and personalized keepsakes — add what you like, then we&apos;ll pick it up on WhatsApp.</p>
            </div>
            <form onSubmit={handleStartBrowsing} className="space-y-4 text-left">
              <div className="space-y-1">
                <label className="text-[12px] font-bold text-slate-600 uppercase tracking-wider">Your Name</label>
                <input
                  type="text" required value={name} onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="w-full bg-[#FFF8EE] border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B3192A]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[12px] font-bold text-slate-600 uppercase tracking-wider">WhatsApp Number</label>
                <input
                  type="tel" required value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full bg-[#FFF8EE] border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#B3192A]"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3.5 text-white rounded-xl font-bold text-sm transition-colors flex items-center justify-center space-x-2 hover:opacity-90"
                style={{ backgroundColor: XMAS_GREEN }}
              >
                <span>Enter the Catalogue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        </div>
      ) : step === "confirmed" && finalizedOrder ? (
        <div className="relative min-h-[85vh] flex items-center justify-center px-6 py-12 overflow-hidden">
          <Snowfall />
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative w-full max-w-md bg-white border-2 rounded-[32px] p-8 shadow-xl space-y-5 text-center"
            style={{ borderColor: `${XMAS_GREEN}33` }}
          >
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto text-white" style={{ backgroundColor: XMAS_GREEN }}>
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h1 className="font-heading text-2xl font-black" style={{ color: XMAS_GREEN }}>🎉 Order Finalized!</h1>
              <p className="text-xs text-slate-500">We&apos;ve sent your order to our team on WhatsApp — reply there to arrange payment.</p>
            </div>

            <div className="bg-[#FFF8EE] border-2 rounded-2xl p-4 space-y-1" style={{ borderColor: `${XMAS_GREEN}22` }}>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Your Order Number</span>
              <div className="flex items-center justify-center space-x-2">
                <span className="font-mono text-lg font-black" style={{ color: XMAS_GREEN }}>{finalizedOrder.orderNumber}</span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(finalizedOrder.orderNumber).then(() => {
                      setOrderNumberCopied(true);
                      setTimeout(() => setOrderNumberCopied(false), 2000);
                    }).catch(() => { /* clipboard unavailable — not critical */ });
                  }}
                  className="p-1 text-slate-400 hover:text-slate-600"
                  aria-label="Copy order number"
                >
                  {orderNumberCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-slate-500">Total: ₹{finalizedOrder.total}</p>
            </div>

            <div className="space-y-2.5">
              {finalizedOrder.pdfUrl && (
                <a
                  href={finalizedOrder.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 border-2 rounded-xl font-bold text-sm transition-colors flex items-center justify-center space-x-2"
                  style={{ borderColor: XMAS_GREEN, color: XMAS_GREEN }}
                >
                  <FileText className="w-4 h-4" />
                  <span>View Order PDF</span>
                </a>
              )}
              <a
                href={`/christmas/track?order=${encodeURIComponent(finalizedOrder.orderNumber)}&phone=${encodeURIComponent(whatsapp)}`}
                className="w-full py-3 border-2 rounded-xl font-bold text-sm transition-colors flex items-center justify-center space-x-2"
                style={{ borderColor: XMAS_GREEN, color: XMAS_GREEN }}
              >
                <PackageSearch className="w-4 h-4" />
                <span>Track This Order</span>
              </a>
              <button
                onClick={() => setStep("browse")}
                className="w-full py-3.5 text-white rounded-xl font-bold text-sm transition-colors hover:opacity-90"
                style={{ backgroundColor: XMAS_RED }}
              >
                Continue Shopping
              </button>
            </div>
          </motion.div>
        </div>
      ) : (
        <div className="relative pb-32">
          {/* Hero */}
          <div className="relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${XMAS_RED} 0%, ${XMAS_RED_DARK} 100%)` }}>
            <Snowfall />
            <div className="relative max-w-6xl mx-auto px-6 py-10 sm:py-14 text-center text-white space-y-3">
              <span className="inline-flex items-center space-x-1.5 text-[11px] uppercase font-black tracking-widest bg-white/15 px-3 py-1.5 rounded-full">
                <Sparkles className="w-3 h-3" />
                <span>The Box Story · Christmas 2026</span>
              </span>
              <h1 className="font-heading text-3xl sm:text-5xl font-black">
                {ORDERS_OPEN ? `Hi ${name.split(" ")[0]}, Merry Shopping! 🎅` : "Christmas Catalogue 2026 🎄"}
              </h1>
              <p className="text-xs sm:text-sm text-white/80 max-w-xl mx-auto">
                {ORDERS_OPEN
                  ? "Hampers, stocking stuffers, custom mugs and personalized frames & ornaments — add anything you like, then share your order with us on WhatsApp."
                  : "Hampers, stocking stuffers, custom mugs and personalized frames & ornaments — browsable here for reference, this season's orders are closed."}
              </p>
              <Link href="/christmas/track" className="inline-block text-[12px] font-bold text-white/70 hover:text-white underline underline-offset-2">
                Already placed an order? Track it here →
              </Link>
            </div>
          </div>

          <div className="max-w-6xl mx-auto px-6 pt-6 space-y-6">
            {ORDERS_OPEN ? (
              <>
                {/* Festive Savings banner — tiers displayed up front, applied
                    automatically at checkout, no code needed. */}
                <div className="rounded-3xl p-5 border-2 space-y-2.5" style={{ borderColor: `${XMAS_GREEN}33`, backgroundColor: `${XMAS_GREEN}0A` }}>
                  <div className="flex items-center space-x-2 text-sm font-bold" style={{ color: XMAS_GREEN }}>
                    <Gift className="w-4 h-4" />
                    <span>Festive Savings — applied automatically at checkout</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {DISCOUNT_TIERS.map((tier) => {
                      const unlocked = subtotal >= tier.threshold;
                      return (
                        <span
                          key={tier.threshold}
                          className="text-[12px] font-bold px-3 py-1.5 rounded-full border-2"
                          style={unlocked ? { backgroundColor: XMAS_GREEN, borderColor: XMAS_GREEN, color: "white" } : { borderColor: "#e2e8f0", color: "#475569" }}
                        >
                          {Math.round(tier.rate * 100)}% off ₹{tier.threshold.toLocaleString("en-IN")}+
                        </span>
                      );
                    })}
                  </div>
                  {cart.length > 0 && nextTier && (
                    <p className="text-[12px] font-semibold" style={{ color: XMAS_GREEN }}>
                      Add ₹{nextTier.threshold - subtotal} more to unlock {Math.round(nextTier.rate * 100)}% off!
                    </p>
                  )}
                </div>

                {/* Cart summary bar */}
                <div className="flex justify-end">
                  <button
                    onClick={() => setIsCartOpen(true)}
                    className="flex items-center space-x-2 bg-white border-2 px-4 py-2.5 rounded-full text-xs font-bold shadow-sm transition-colors"
                    style={{ borderColor: XMAS_RED, color: XMAS_RED }}
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{cart.reduce((n, i) => n + i.quantity, 0)} items · ₹{total}</span>
                    {discountRate > 0 && <span className="text-[11px] font-black" style={{ color: XMAS_GREEN }}>({Math.round(discountRate * 100)}% off)</span>}
                  </button>
                </div>
              </>
            ) : (
              <div className="rounded-2xl bg-slate-50 border border-slate-200 px-6 py-4 text-center">
                <span className="font-bold text-sm" style={{ color: XMAS_GREEN }}>Not Accepting Orders</span>
                <span className="block text-xs text-slate-500 mt-1">This Christmas catalogue&apos;s season has passed — browsable here for reference only.</span>
              </div>
            )}

            {/* Category filters */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedCategory("All")}
                className="text-[13px] font-bold px-4 py-2 rounded-full border-2 transition-all"
                style={
                  selectedCategory === "All"
                    ? { backgroundColor: XMAS_GREEN, borderColor: XMAS_GREEN, color: "white" }
                    : { borderColor: "#e2e8f0", color: "#475569" }
                }
              >
                All
              </button>
              {CHRISTMAS_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className="text-[13px] font-bold px-4 py-2 rounded-full border-2 transition-all"
                  style={
                    selectedCategory === cat
                      ? { backgroundColor: XMAS_GREEN, borderColor: XMAS_GREEN, color: "white" }
                      : { borderColor: "#e2e8f0", color: "#475569" }
                  }
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Product grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {filteredProducts.map((product) => {
                const { price, variantLabel } = activePrice(product);
                const key = variantLabel ? `${product.id}::${variantLabel}` : product.id;
                const inCart = cart.find((i) => i.key === key);
                return (
                  <div key={product.id} className="bg-white rounded-3xl overflow-hidden border border-slate-100 shadow-sm flex flex-col">
                    <div className="aspect-[4/5] bg-slate-50 overflow-hidden relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                      {product.badge && (
                        <span className="absolute top-3 left-3 text-white text-[11px] font-bold px-2.5 py-1 rounded-full" style={{ backgroundColor: XMAS_RED }}>
                          {product.badge}
                        </span>
                      )}
                      {product.needsPersonalization && (
                        <span className="absolute top-3 right-3 bg-white/90 text-[11px] font-bold px-2 py-1 rounded-full flex items-center space-x-1" style={{ color: XMAS_GREEN }}>
                          <Camera className="w-3 h-3" />
                        </span>
                      )}
                      <button
                        onClick={() => setLightboxImage({ src: product.image, alt: product.name })}
                        className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-white/90 shadow-sm flex items-center justify-center hover:bg-white transition-colors"
                        style={{ color: XMAS_GREEN }}
                        aria-label={`View full photo of ${product.name}`}
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <h3 className="font-heading text-sm font-bold text-slate-800 line-clamp-2">{product.name}</h3>
                        <p className="text-xs text-slate-500 line-clamp-2 min-h-[32px]">{product.description}</p>
                      </div>

                      {product.variants && (
                        <div className="flex flex-wrap gap-1.5">
                          {product.variants.map((v) => (
                            <button
                              key={v.label}
                              onClick={() => setSelectedVariant((prev) => ({ ...prev, [product.id]: v.label }))}
                              className="text-[11px] font-bold px-2.5 py-1 rounded-full border transition-colors"
                              style={
                                (selectedVariant[product.id] || product.variants![0].label) === v.label
                                  ? { backgroundColor: XMAS_GREEN, borderColor: XMAS_GREEN, color: "white" }
                                  : { borderColor: "#e2e8f0", color: "#64748b" }
                              }
                            >
                              {v.label}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <span className="font-heading text-base font-extrabold" style={{ color: XMAS_GREEN }}>₹{price}</span>
                        {!ORDERS_OPEN ? (
                          <span className="text-[11px] font-bold px-3 py-2 rounded-full bg-slate-100 text-slate-400">Not Available</span>
                        ) : inCart ? (
                          <div className="flex items-center space-x-2 bg-slate-50 rounded-full px-1">
                            <button onClick={() => updateQuantity(key, -1)} className="p-1.5 hover:opacity-70" style={{ color: XMAS_RED }}><Minus className="w-3.5 h-3.5" /></button>
                            <span className="text-xs font-bold w-4 text-center">{inCart.quantity}</span>
                            <button onClick={() => updateQuantity(key, 1)} className="p-1.5 hover:opacity-70" style={{ color: XMAS_RED }}><Plus className="w-3.5 h-3.5" /></button>
                          </div>
                        ) : (
                          <button
                            onClick={() => addToCart(product)}
                            className="text-[13px] font-bold px-3 py-2 text-white rounded-full transition-colors hover:opacity-90"
                            style={{ backgroundColor: XMAS_RED }}
                          >
                            Add
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Cart drawer */}
      {ORDERS_OPEN && isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setIsCartOpen(false)} />
          <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <h3 className="font-heading text-lg font-bold flex items-center space-x-2" style={{ color: XMAS_GREEN }}>
                <Gift className="w-5 h-5" />
                <span>Your Christmas List</span>
              </h3>
              <button onClick={() => setIsCartOpen(false)} className="p-1.5 rounded-full hover:bg-slate-100"><X className="w-5 h-5 text-slate-600" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {cart.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">Your list is empty — add a few gifts to get started. 🎁</p>
              ) : (
                cart.map((item) => (
                  <div key={item.key} className="flex items-center space-x-3">
                    <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-50 flex-shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">{item.name}</p>
                      <p className="text-[13px] text-slate-500">₹{item.price} x {item.quantity}</p>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <button onClick={() => updateQuantity(item.key, -1)} className="p-1 text-slate-400 hover:text-slate-700"><Minus className="w-3.5 h-3.5" /></button>
                      <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.key, 1)} className="p-1 text-slate-400 hover:text-slate-700"><Plus className="w-3.5 h-3.5" /></button>
                      <button onClick={() => removeFromCart(item.key)} className="p-1 text-slate-300 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))
              )}
              {hasPersonalizedItems && (
                <div className="flex items-start space-x-2 text-[12px] p-3 rounded-xl" style={{ backgroundColor: `${XMAS_GREEN}0D`, color: XMAS_GREEN }}>
                  <Camera className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                  <span>Some items here are personalized — our team will WhatsApp you to collect the photo/name needed.</span>
                </div>
              )}
            </div>
            <div className="p-6 border-t border-slate-100 space-y-3">
              {nextTier && cart.length > 0 && (
                <p className="text-[12px] font-semibold text-center" style={{ color: XMAS_GREEN }}>
                  🎁 Add ₹{nextTier.threshold - subtotal} more to unlock {Math.round(nextTier.rate * 100)}% off!
                </p>
              )}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Subtotal</span>
                  <span>₹{subtotal}</span>
                </div>
                {discountRate > 0 && (
                  <div className="flex justify-between text-xs font-bold" style={{ color: XMAS_RED }}>
                    <span>Festive Discount ({Math.round(discountRate * 100)}% off)</span>
                    <span>-₹{discountAmount}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-slate-800 pt-1.5 border-t border-slate-100">
                  <span>Total</span>
                  <span>₹{total}</span>
                </div>
              </div>
              <button
                onClick={handleFinalizeOrder}
                disabled={cart.length === 0 || isCheckingOut}
                className="w-full py-3.5 bg-[#25D366] hover:bg-[#1fb855] text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                {isCheckingOut ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    <span>Finalizing your order...</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="w-4 h-4" />
                    <span>Finalize Order &amp; Send on WhatsApp</span>
                  </>
                )}
              </button>
              <button
                onClick={() => setIsCartOpen(false)}
                disabled={isCheckingOut}
                className="w-full py-3 border-2 rounded-xl font-bold text-sm transition-colors disabled:opacity-50"
                style={{ borderColor: XMAS_GREEN, color: XMAS_GREEN }}
              >
                Continue Shopping
              </button>
              <p className="text-[12px] text-slate-400 text-center">Gives your order a tracking number and sends it to us on WhatsApp — reply there to arrange payment.</p>
            </div>
          </div>
        </div>
      )}

      {/* Image lightbox — opens the full photo over the page, closes on the
          X, the backdrop, or Escape. */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-6 bg-black/80"
          onClick={() => setLightboxImage(null)}
        >
          <button
            onClick={() => setLightboxImage(null)}
            className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxImage.src}
            alt={lightboxImage.alt}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-full object-contain rounded-xl"
          />
        </div>
      )}
    </div>
  );
}
