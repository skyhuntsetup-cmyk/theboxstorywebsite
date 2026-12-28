"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { ProductCard } from "../../components/ProductCard";
import { ArrowLeft, ChevronDown, Loader, PackageSearch } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { CategoryRow, ProductWithCategories } from "../../lib/types";

const UNCATEGORIZED_ID = "__uncategorized__";

export default function AllProductsPage() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [products, setProducts] = useState<ProductWithCategories[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [openSections, setOpenSections] = useState<Set<string>>(new Set());

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        const [{ data: catData }, { data: prodData }] = await Promise.all([
          supabase.from("categories").select("*").eq("is_active", true).order("display_order"),
          supabase.from("products").select("*, product_categories(category_id), product_stores(store_id)").order("name"),
        ]);

        if (catData) {
          setCategories(catData);
          setOpenSections(new Set([...catData.map((c) => c.id), UNCATEGORIZED_ID]));
        }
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
        console.error("Failed to load products:", err);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const sections = useMemo(() => {
    const uncategorized = products.filter((p) => p.categoryIds.length === 0);
    const byCategory = categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      products: products.filter((p) => p.categoryIds.includes(cat.id)),
    }));
    return [...byCategory, { id: UNCATEGORIZED_ID, name: "Other Products", products: uncategorized }];
  }, [categories, products]);

  const toggleSection = (id: string) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader className="w-6 h-6 text-slate-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-slate-800 py-8 px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        <Link href="/" className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-500 hover:text-teal-deep transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Home</span>
        </Link>

        <div className="space-y-2">
          <h1 className="font-heading text-3xl sm:text-4xl font-black text-teal-deep">All Products</h1>
          <p className="text-sm text-teal-deep/60">Browse everything, grouped by category.</p>
        </div>

        {products.length === 0 ? (
          <div className="py-20 text-center space-y-3">
            <PackageSearch className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-600">No products found.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {sections
              .filter((s) => s.id === UNCATEGORIZED_ID ? s.products.length > 0 : true)
              .map((section) => {
                const isOpen = openSections.has(section.id);
                return (
                  <div key={section.id} className="bg-white border border-teal-deep/10 rounded-[24px] overflow-hidden">
                    <button
                      onClick={() => toggleSection(section.id)}
                      className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-teal-deep/5 transition-colors"
                    >
                      <span className="font-heading text-lg font-black text-teal-deep">
                        {section.name}
                        <span className="ml-2 text-xs font-bold text-teal-deep/40">({section.products.length})</span>
                      </span>
                      <ChevronDown className={`w-4 h-4 text-teal-deep/60 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25 }}
                          className="overflow-hidden"
                        >
                          {section.products.length === 0 ? (
                            <p className="px-6 pb-6 pt-2 text-sm text-teal-deep/50">No products tagged into this category yet.</p>
                          ) : (
                            <div className="px-6 pb-6 pt-2 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                              {section.products.map((product) => (
                                <ProductCard
                                  key={`${section.id}-${product.id}`}
                                  product={{
                                    id: product.id,
                                    name: product.name,
                                    price: product.price,
                                    image: product.image || "",
                                    image_position: product.image_position,
                                    description: product.description || "",
                                    badge: product.badge || undefined,
                                    stock_quantity: product.stock_quantity,
                                    personalization_fields: product.personalization_fields,
                                  }}
                                />
                              ))}
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
}
