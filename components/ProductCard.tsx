"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useGift } from "../app/context/GiftContext";
import { PersonalizationModal } from "./PersonalizationModal";
import { ShoppingBag, Eye } from "lucide-react";
import { motion } from "framer-motion";
import type { CustomFieldDef } from "../lib/types";

interface ProductCardProps {
  product: {
    id: string;
    name: string;
    price: number;
    image: string;
    image_position?: string | null;
    description: string;
    badge?: string;
    stock_quantity?: number | null;
    personalization_fields?: CustomFieldDef[];
  };
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart } = useGift();
  const isOutOfStock = product.stock_quantity === 0;
  const [isPersonalizing, setIsPersonalizing] = useState(false);

  // Variant dropdowns ride the same personalization_fields mechanism as
  // Custom Gifts' engraving/name fields — any product with one or more
  // fields (dropdown or free-text) gets asked at "Add to Bag" instead of
  // going straight into the cart.
  const handleAddToBag = () => {
    if (product.personalization_fields?.length) {
      setIsPersonalizing(true);
      return;
    }
    addToCart(product);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
      whileHover={{ y: -6 }}
      className="group bg-white rounded-3xl overflow-hidden border border-teal-deep/5 shadow-[0_10px_35px_rgba(4,47,46,0.03)] hover:shadow-[0_20px_45px_rgba(209,18,106,0.08)] hover:border-rani-pink/15 transition-all duration-300 relative flex flex-col h-full"
    >
      {/* Product Image Area */}
      <Link href={`/products/${product.id}`} className="relative aspect-[4/5] bg-teal-deep/5 overflow-hidden flex items-center justify-center border-b border-teal-deep/5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image}
          alt={product.name}
          style={{ objectPosition: product.image_position || "50% 50%" }}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          onError={(e) => {
            e.currentTarget.src = "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=500&auto=format&fit=crop&q=80";
          }}
        />

        {/* Badge Overlay */}
        {isOutOfStock ? (
          <span className="absolute top-4 left-4 bg-slate-800 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-sm tracking-wide">
            Sold Out
          </span>
        ) : product.badge ? (
          <span className="absolute top-4 left-4 bg-saffron text-[#FAF4E8] text-xs font-bold px-3 py-1.5 rounded-full shadow-sm tracking-wide">
            {product.badge}
          </span>
        ) : null}

        {/* Quick Interaction Overlay */}
        <div className="absolute inset-0 bg-teal-deep/15 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center space-x-3">
          {!isOutOfStock && (
            <button
              onClick={(e) => { e.preventDefault(); handleAddToBag(); }}
              className="p-3 bg-white text-teal-deep hover:bg-rani-pink hover:text-[#FAF4E8] rounded-full shadow-lg transform translate-y-4 group-hover:translate-y-0 transition-all duration-300"
              title="Add to Bag"
              aria-label={`Quick add ${product.name} to Cart`}
            >
              <ShoppingBag className="w-5 h-5" />
            </button>
          )}
          <span
            className="p-3 bg-white text-teal-deep hover:bg-rani-pink hover:text-[#FAF4E8] rounded-full shadow-lg transform translate-y-4 group-hover:translate-y-0 transition-all duration-300"
            title="View Details"
          >
            <Eye className="w-5 h-5" />
          </span>
        </div>
      </Link>

      {/* Product Information */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div className="space-y-1.5">
          <Link href={`/products/${product.id}`}>
            <h3 className="font-heading text-lg font-bold text-teal-deep line-clamp-1 group-hover:text-rani-pink transition-colors">
              {product.name}
            </h3>
          </Link>
          <p className="text-xs text-teal-deep/60 line-clamp-2 min-h-[32px]">
            {product.description}
          </p>
          <Link href={`/products/${product.id}`} className="inline-block text-[11px] font-bold text-rani-pink hover:underline">
            View Details →
          </Link>
        </div>

        <div className="flex items-center justify-between pt-4 mt-auto">
          <span className="font-heading text-lg font-extrabold text-teal-deep">
            ₹{product.price}
          </span>

          <button
            onClick={handleAddToBag}
            disabled={isOutOfStock}
            className="inline-flex items-center space-x-1 px-4 py-2 bg-teal-deep hover:bg-rani-pink text-[#FAF4E8] hover:text-[#FAF4E8] text-xs font-bold rounded-full transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-105 disabled:opacity-40 disabled:hover:scale-100 disabled:hover:bg-teal-deep"
            aria-label={isOutOfStock ? `${product.name} is sold out` : `Add ${product.name} to Bag`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{isOutOfStock ? "Sold Out" : "Add to Bag"}</span>
          </button>
        </div>
      </div>

      {isPersonalizing && product.personalization_fields && (
        <PersonalizationModal
          productName={product.name}
          productImage={product.image}
          fields={product.personalization_fields}
          onClose={() => setIsPersonalizing(false)}
          onConfirm={(answers, priceOverride) => {
            addToCart({ ...product, price: priceOverride ?? product.price, personalization: answers });
            setIsPersonalizing(false);
          }}
        />
      )}
    </motion.div>
  );
};
