"use client";

import React, { useState, useEffect, useMemo } from "react";
import { jsPDF } from "jspdf";
import { supabase } from "../../lib/supabase";
import { useSiteContent } from "../../lib/siteContent";
import { ShoppingBag, Plus, Minus, Trash2, Gift, Loader, MessageCircle, X, ArrowRight } from "lucide-react";
import type { CategoryRow, ProductWithCategories, CatalogueCartItem } from "../../lib/types";

const LEAD_STORAGE_KEY = "tbs_catalogue_lead";

export default function CataloguePage() {
  const { getContent } = useSiteContent();
  const [step, setStep] = useState<"info" | "browse">("info");
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");

  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [products, setProducts] = useState<ProductWithCategories[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("All");
  const [isLoadingCatalogue, setIsLoadingCatalogue] = useState(true);

  const [cart, setCart] = useState<CatalogueCartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  // Restore a previously-started visit (same device/session) so a page
  // refresh doesn't lose the customer's name/WhatsApp entry. sessionStorage
  // is only reachable client-side, so this can only run post-mount.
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

  useEffect(() => {
    if (step !== "browse") return;
    const load = async () => {
      setIsLoadingCatalogue(true);
      try {
        const [{ data: catData }, { data: storeRow }] = await Promise.all([
          supabase.from("categories").select("*").eq("is_active", true).order("display_order"),
          supabase.from("stores").select("id").eq("slug", "shop").maybeSingle(),
        ]);
        if (catData) setCategories(catData);
        if (!storeRow) return;

        const { data: prodData } = await supabase
          .from("products")
          .select("*, product_categories(category_id), product_stores!inner(store_id)")
          .eq("product_stores.store_id", storeRow.id)
          .order("name");
        if (prodData) {
          setProducts(
            prodData.map((p) => {
              const { product_categories, product_stores, ...rest } = p as typeof p & {
                product_categories: { category_id: string }[];
                product_stores: { store_id: string }[];
              };
              return {
                ...rest,
                categoryIds: (product_categories || []).map((pc: { category_id: string }) => pc.category_id),
                storeIds: (product_stores || []).map((ps: { store_id: string }) => ps.store_id),
              };
            })
          );
        }
      } catch (err) {
        console.error("Failed to load catalogue:", err);
      } finally {
        setIsLoadingCatalogue(false);
      }
    };
    load();
  }, [step]);

  const handleStartBrowsing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !whatsapp.trim()) return;
    sessionStorage.setItem(LEAD_STORAGE_KEY, JSON.stringify({ name: name.trim(), whatsapp: whatsapp.trim() }));
    setStep("browse");
  };

  const filteredProducts = useMemo(() => {
    if (selectedCategoryId === "All") return products;
    return products.filter((p) => p.categoryIds.includes(selectedCategoryId));
  }, [products, selectedCategoryId]);

  const addToCart = (product: ProductWithCategories) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) => (i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { id: product.id, name: product.name, price: product.price, image: product.image || "", quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const removeFromCart = (id: string) => setCart((prev) => prev.filter((i) => i.id !== id));

  const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setIsCheckingOut(true);

    // Open the WhatsApp tab synchronously, right here in the click handler —
    // mobile Safari/Chrome only allow window.open() without blocking it as a
    // popup when it happens in direct response to the click, not after an
    // await. We redirect this already-open tab once the PDF is actually
    // ready, further down.
    const whatsappTab = window.open("", "_blank");

    try {
      // 1. Generate a branded order-summary PDF and download it.
      const doc = new jsPDF();
      const brandName = "The Box Story";
      let y = 20;

      doc.setFontSize(18);
      doc.text(brandName, 14, y);
      y += 8;
      doc.setFontSize(10);
      doc.setTextColor(120);
      doc.text("Gift Catalogue Order Summary", 14, y);
      y += 10;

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
        doc.text(item.name.slice(0, 55), 14, y);
        doc.text(String(item.quantity), 130, y);
        doc.text(`Rs ${item.price}`, 150, y);
        doc.text(`Rs ${item.price * item.quantity}`, 175, y);
        y += 7;
      });

      y += 4;
      doc.line(14, y, 196, y);
      y += 8;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text(`Total: Rs ${subtotal}`, 150, y);

      const fileName = `TheBoxStory-Order-${Date.now()}.pdf`;
      doc.save(fileName);

      // 2. Save the lead + cart snapshot so the business has a record even
      // if the customer doesn't complete the WhatsApp step.
      fetch("/api/catalogue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, whatsapp, cart_items: cart, subtotal }),
      }).catch(() => { /* non-blocking */ });

      // Give the browser a moment to actually finish writing the PDF
      // download before yanking the user away to WhatsApp — doc.save()
      // kicks the download off but returns immediately.
      await new Promise((resolve) => setTimeout(resolve, 1200));

      // 3. Open WhatsApp with a pre-filled order summary. WhatsApp's web
      // deep link can't auto-attach a file, so the message asks the
      // customer to attach the PDF that just downloaded.
      const businessNumber = getContent("catalogue.whatsappNumber", "917838783488");
      const lines = cart.map((i) => `• ${i.name} x${i.quantity} — ₹${i.price * i.quantity}`).join("\n");
      const message =
        `Hi The Box Story! I'd like to order:\n\n${lines}\n\nTotal: ₹${subtotal}\n\n` +
        `My name: ${name}\nMy WhatsApp: ${whatsapp}\n\n` +
        `(I've just downloaded my order PDF — attaching it here.)`;
      const waUrl = `https://wa.me/${businessNumber}?text=${encodeURIComponent(message)}`;
      if (whatsappTab) {
        whatsappTab.location.href = waUrl;
      } else {
        window.open(waUrl, "_blank");
      }
    } catch (err) {
      whatsappTab?.close();
      throw err;
    } finally {
      setIsCheckingOut(false);
    }
  };

  if (step === "info") {
    return (
      <div className="min-h-[85vh] flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-[32px] p-8 shadow-sm space-y-6 text-center">
          <div className="w-14 h-14 bg-teal-deep/5 rounded-2xl flex items-center justify-center mx-auto text-teal-deep">
            <Gift className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="font-heading text-2xl font-black text-teal-deep">Browse Our Gift Catalogue</h1>
            <p className="text-xs text-slate-500">Tell us who&apos;s shopping, then explore and build your order — we&apos;ll pick it up over WhatsApp.</p>
          </div>
          <form onSubmit={handleStartBrowsing} className="space-y-4 text-left">
            <div className="space-y-1">
              <label className="text-[12px] font-bold text-teal-deep/60 uppercase tracking-wider">Your Name</label>
              <input
                type="text" required value={name} onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                className="w-full bg-background border border-teal-deep/15 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-teal-deep/40"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[12px] font-bold text-teal-deep/60 uppercase tracking-wider">WhatsApp Number</label>
              <input
                type="tel" required value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full bg-background border border-teal-deep/15 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-teal-deep/40"
              />
            </div>
            <button type="submit" className="w-full py-3.5 bg-teal-deep hover:bg-teal-deep/90 text-white rounded-xl font-bold text-sm transition-colors flex items-center justify-center space-x-2">
              <span>Enter Catalogue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-slate-800 py-8 px-6 pb-32">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-black text-teal-deep">Hi {name.split(" ")[0]}, welcome!</h1>
            <p className="text-xs text-slate-500">Add anything you like to your list, then share it with us on WhatsApp.</p>
          </div>
          <button
            onClick={() => setIsCartOpen(true)}
            className="flex items-center space-x-2 bg-white border border-teal-deep/15 px-4 py-2.5 rounded-full text-xs font-bold text-teal-deep hover:border-teal-deep/40 transition-colors self-start"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{cart.reduce((n, i) => n + i.quantity, 0)} items · ₹{subtotal}</span>
          </button>
        </div>

        {/* Category filters */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedCategoryId("All")}
            className={`text-[13px] font-bold px-4 py-2 rounded-full border transition-all ${
              selectedCategoryId === "All" ? "bg-teal-deep text-white border-teal-deep" : "bg-white text-teal-deep/70 border-teal-deep/15 hover:border-teal-deep/40"
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategoryId(cat.id)}
              className={`text-[13px] font-bold px-4 py-2 rounded-full border transition-all ${
                selectedCategoryId === cat.id ? "bg-teal-deep text-white border-teal-deep" : "bg-white text-teal-deep/70 border-teal-deep/15 hover:border-teal-deep/40"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Product grid */}
        {isLoadingCatalogue ? (
          <div className="py-14 flex justify-center">
            <Loader className="w-6 h-6 text-slate-400 animate-spin" />
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-14 text-center space-y-3">
            <Gift className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-600">Nothing here yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => {
              const inCart = cart.find((i) => i.id === product.id);
              const isOutOfStock = product.stock_quantity === 0;
              return (
                <div key={product.id} className="bg-white rounded-3xl overflow-hidden border border-teal-deep/5 shadow-sm flex flex-col">
                  <div className="aspect-[4/5] bg-teal-deep/5 overflow-hidden relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={product.image || "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=500&auto=format&fit=crop&q=80"}
                      alt={product.name}
                      style={{ objectPosition: product.image_position || "50% 50%" }}
                      className="w-full h-full object-cover"
                    />
                    {isOutOfStock && (
                      <span className="absolute top-3 left-3 bg-slate-800 text-white text-[12px] font-bold px-2.5 py-1 rounded-full">
                        Sold Out
                      </span>
                    )}
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <h3 className="font-heading text-sm font-bold text-teal-deep line-clamp-1">{product.name}</h3>
                      <p className="text-xs text-teal-deep/50 line-clamp-2 min-h-[32px]">{product.description}</p>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-heading text-base font-extrabold text-teal-deep">₹{product.price}</span>
                      {isOutOfStock ? (
                        <span className="text-[12px] font-bold text-slate-400 uppercase tracking-wider">Unavailable</span>
                      ) : inCart ? (
                        <div className="flex items-center space-x-2 bg-teal-deep/5 rounded-full px-1">
                          <button onClick={() => updateQuantity(product.id, -1)} className="p-1.5 text-teal-deep hover:text-rani-pink"><Minus className="w-3.5 h-3.5" /></button>
                          <span className="text-xs font-bold w-4 text-center">{inCart.quantity}</span>
                          <button onClick={() => updateQuantity(product.id, 1)} className="p-1.5 text-teal-deep hover:text-rani-pink"><Plus className="w-3.5 h-3.5" /></button>
                        </div>
                      ) : (
                        <button
                          onClick={() => addToCart(product)}
                          className="text-[13px] font-bold px-3 py-2 bg-teal-deep hover:bg-rani-pink text-white rounded-full transition-colors"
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
        )}
      </div>

      {/* Cart drawer */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-teal-deep/30 backdrop-blur-sm" onClick={() => setIsCartOpen(false)} />
          <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-teal-deep/5">
              <h3 className="font-heading text-lg font-bold text-teal-deep">Your List</h3>
              <button onClick={() => setIsCartOpen(false)} className="p-1.5 rounded-full hover:bg-teal-deep/5"><X className="w-5 h-5 text-teal-deep" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {cart.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">Your list is empty — add a few gifts to get started.</p>
              ) : (
                cart.map((item) => (
                  <div key={item.id} className="flex items-center space-x-3">
                    <div className="w-14 h-14 rounded-xl overflow-hidden bg-teal-deep/5 flex-shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.image || "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=100&auto=format&fit=crop&q=80"} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-teal-deep truncate">{item.name}</p>
                      <p className="text-[13px] text-teal-deep/50">₹{item.price} x {item.quantity}</p>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <button onClick={() => updateQuantity(item.id, -1)} className="p-1 text-teal-deep/60 hover:text-teal-deep"><Minus className="w-3.5 h-3.5" /></button>
                      <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, 1)} className="p-1 text-teal-deep/60 hover:text-teal-deep"><Plus className="w-3.5 h-3.5" /></button>
                      <button onClick={() => removeFromCart(item.id)} className="p-1 text-teal-deep/40 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="p-6 border-t border-teal-deep/5 space-y-3">
              <div className="flex justify-between text-sm font-bold text-teal-deep">
                <span>Total</span>
                <span>₹{subtotal}</span>
              </div>
              <button
                onClick={handleCheckout}
                disabled={cart.length === 0 || isCheckingOut}
                className="w-full py-3.5 bg-[#25D366] hover:bg-[#1fb855] text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                {isCheckingOut ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    <span>Preparing your PDF...</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="w-4 h-4" />
                    <span>Get PDF & Share on WhatsApp</span>
                  </>
                )}
              </button>
              <button
                onClick={() => setIsCartOpen(false)}
                disabled={isCheckingOut}
                className="w-full py-3 border-2 border-teal-deep text-teal-deep rounded-xl font-bold text-sm transition-colors disabled:opacity-50 hover:bg-teal-deep/5"
              >
                Continue Shopping
              </button>
              <p className="text-[12px] text-teal-deep/40 text-center">Downloads your order as a PDF, then opens WhatsApp — attach the PDF there to send it to us.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
