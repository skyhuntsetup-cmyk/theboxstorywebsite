"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { ProductCard } from "../../components/ProductCard";
import { Search, Loader, PackageSearch } from "lucide-react";
import type { ProductRow } from "../../lib/types";

function SearchResults() {
  const searchParams = useSearchParams();
  const query = (searchParams.get("q") || "").trim();
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const run = async () => {
      if (!query) {
        setProducts([]);
        return;
      }
      setIsLoading(true);
      try {
        const { data } = await supabase
          .from("products")
          .select("*")
          .ilike("name", `%${query}%`)
          .order("name");
        setProducts(data || []);
      } catch (err) {
        console.error("Search failed:", err);
      } finally {
        setIsLoading(false);
      }
    };
    run();
  }, [query]);

  return (
    <div className="min-h-screen bg-background text-slate-800 py-8 px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="space-y-2">
          <h1 className="font-heading text-3xl sm:text-4xl font-black text-teal-deep">
            Search results
          </h1>
          {query && (
            <p className="text-sm text-teal-deep/60">
              {isLoading ? "Searching" : `${products.length} result${products.length === 1 ? "" : "s"}`} for <span className="font-bold text-teal-deep">&quot;{query}&quot;</span>
            </p>
          )}
        </div>

        {!query ? (
          <div className="py-20 text-center space-y-3">
            <Search className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-600">Type something in the search bar above to get started.</p>
          </div>
        ) : isLoading ? (
          <div className="py-20 flex justify-center">
            <Loader className="w-6 h-6 text-slate-400 animate-spin" />
          </div>
        ) : products.length === 0 ? (
          <div className="py-20 text-center space-y-3">
            <PackageSearch className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-600">No products match &quot;{query}&quot;.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {products.map((product) => (
              <ProductCard
                key={product.id}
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
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center"><Loader className="w-6 h-6 text-slate-400 animate-spin" /></div>}>
      <SearchResults />
    </Suspense>
  );
}
