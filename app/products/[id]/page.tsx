"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../../lib/supabase";
import { useGift } from "../../context/GiftContext";
import { PersonalizationModal } from "../../../components/PersonalizationModal";
import { ArrowLeft, Gift, Loader, ShoppingBag, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import type { CategoryRow, StoreRow, ProductWithCategories } from "../../../lib/types";

export default function ProductDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const { addToCart } = useGift();

  const [product, setProduct] = useState<ProductWithCategories | null>(null);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [stores, setStores] = useState<StoreRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isPersonalizing, setIsPersonalizing] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      setNotFound(false);
      setSelectedImage(null);
      try {
        const { data } = await supabase
          .from("products")
          .select("*, product_categories(category_id), product_stores(store_id)")
          .eq("id", id)
          .maybeSingle();

        if (!data) {
          setNotFound(true);
          return;
        }

        const { product_categories, product_stores, ...rest } = data as typeof data & {
          product_categories: { category_id: string }[];
          product_stores: { store_id: string }[];
        };
        const categoryIds = (product_categories || []).map((pc: { category_id: string }) => pc.category_id);
        const storeIds = (product_stores || []).map((ps: { store_id: string }) => ps.store_id);
        setProduct({ ...rest, categoryIds, storeIds });

        const [{ data: catData }, { data: storeData }] = await Promise.all([
          categoryIds.length > 0
            ? supabase.from("categories").select("*").in("id", categoryIds)
            : Promise.resolve({ data: [] }),
          storeIds.length > 0
            ? supabase.from("stores").select("*").in("id", storeIds)
            : Promise.resolve({ data: [] }),
        ]);
        setCategories(catData || []);
        setStores(storeData || []);
      } catch (err) {
        console.error("Failed to load product:", err);
        setNotFound(true);
      } finally {
        setIsLoading(false);
      }
    };
    if (id) load();
  }, [id]);

  const handleAddToBag = () => {
    if (!product) return;
    if (product.personalization_fields.length > 0) {
      setIsPersonalizing(true);
      return;
    }
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image || "",
      description: product.description || "",
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader className="w-6 h-6 text-slate-400 animate-spin" />
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4 text-center px-6">
        <Gift className="w-10 h-10 text-slate-300" />
        <p className="text-sm font-semibold text-slate-600">This product doesn&apos;t exist or isn&apos;t published.</p>
        <Link href="/collections" className="text-xs font-bold text-rani-pink hover:underline">
          Browse all collections →
        </Link>
      </div>
    );
  }

  const isOutOfStock = product.stock_quantity === 0;
  // A product can be reached from more than one store page — link back to
  // whichever one it actually belongs to, falling back to Collections if
  // it's somehow in none.
  const backHref = stores[0] ? `/store/${stores[0].slug}` : "/collections";
  const backLabel = stores[0] ? stores[0].name : "Collections";

  return (
    <div className="min-h-screen bg-background text-slate-800 py-8 px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <Link href={backHref} className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-500 hover:text-teal-deep transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{backLabel}</span>
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-10"
        >
          <div className="space-y-3">
            <div className="aspect-square bg-teal-deep/5 rounded-[32px] overflow-hidden border border-teal-deep/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selectedImage || product.image || "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=800&auto=format&fit=crop&q=80"}
                alt={product.name}
                style={{ objectPosition: (!selectedImage || selectedImage === product.image) ? (product.image_position || "50% 50%") : "50% 50%" }}
                className="w-full h-full object-cover"
              />
            </div>
            {product.images && product.images.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {[product.image, ...product.images].filter((url): url is string => Boolean(url)).map((url, idx) => {
                  const isActive = (selectedImage || product.image) === url;
                  return (
                    <button
                      key={`${url}-${idx}`}
                      onClick={() => setSelectedImage(url)}
                      className={`w-16 h-16 rounded-xl overflow-hidden border-2 flex-shrink-0 transition-all ${
                        isActive ? "border-rani-pink" : "border-teal-deep/10 hover:border-teal-deep/30"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`${product.name} photo ${idx + 1}`}
                        style={{ objectPosition: idx === 0 ? (product.image_position || "50% 50%") : "50% 50%" }}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {isOutOfStock && (
                  <span className="bg-slate-800 text-white text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wide">Sold Out</span>
                )}
                {product.badge && (
                  <span className="bg-saffron text-white text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wide">{product.badge}</span>
                )}
                {categories.map((cat) => (
                  <span key={cat.id} className="bg-teal-deep/5 text-teal-deep/70 text-[11px] font-bold px-2.5 py-1 rounded-full">{cat.name}</span>
                ))}
              </div>
              <h1 className="font-heading text-3xl sm:text-4xl font-black text-teal-deep leading-tight">{product.name}</h1>
              <p className="font-heading text-2xl font-extrabold text-teal-deep">₹{product.price}</p>
            </div>

            {product.description && (
              <p className="text-sm text-teal-deep/70 leading-relaxed whitespace-pre-line">{product.description}</p>
            )}

            {product.personalization_fields.length > 0 && (
              <span className="inline-flex items-center space-x-1.5 text-xs font-bold text-saffron">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Personalizable — you&apos;ll be asked for details at Add to Bag</span>
              </span>
            )}

            <button
              onClick={handleAddToBag}
              disabled={isOutOfStock}
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-8 py-4 bg-teal-deep hover:bg-rani-pink text-white rounded-full font-bold text-sm transition-colors disabled:opacity-40"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{isOutOfStock ? "Sold Out" : justAdded ? "Added to Bag ✓" : "Add to Bag"}</span>
            </button>
          </div>
        </motion.div>
      </div>

      {isPersonalizing && (
        <PersonalizationModal
          productName={product.name}
          productImage={product.image || undefined}
          fields={product.personalization_fields}
          onClose={() => setIsPersonalizing(false)}
          onConfirm={(answers, priceOverride) => {
            addToCart({
              id: product.id,
              name: product.name,
              price: priceOverride ?? product.price,
              image: product.image || "",
              description: product.description || "",
              personalization: answers,
            });
            setIsPersonalizing(false);
          }}
        />
      )}
    </div>
  );
}
