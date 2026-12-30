"use client";

import React from "react";
import type { CategoryRow, StoreRow } from "../../lib/types";

interface StoreCategoryPickerProps {
  stores: StoreRow[];
  categories: CategoryRow[];
  selectedStoreIds: string[];
  selectedCategoryIds: string[];
  onToggleStore: (id: string) => void;
  onToggleCategory: (id: string) => void;
}

// Mirrors the live navbar's menu structure (components/Navbar.tsx) so
// tagging a product here obviously maps to where it will actually show up
// in the site menu. Matched by exact name against the stores/categories
// tables; anything that doesn't fit one of these groups (older stores,
// older categories) falls into "Other" below so it stays taggable.
const NAV_GROUPS: { label: string; storeNames: string[]; categoryNames: string[] }[] = [
  { label: "Products", storeNames: ["Quirky Stuff Store", "Divine Store", "Kids", "Die Cast Collection", "Remote Control Toys", "Speakers", "Squishy", "Drinkware"], categoryNames: [] },
  { label: "Hampers", storeNames: ["Pre-Curated Collections", "Build Your Own Box"], categoryNames: ["Diwali"] },
  { label: "Custom Gift", storeNames: ["Custom Gifts"], categoryNames: ["For Him", "For Her", "Couple Gift"] },
  { label: "Bulk Gifting", storeNames: ["Dry Fruit Hampers"], categoryNames: ["Corporate", "Weddings"] },
];

export default function StoreCategoryPicker({
  stores,
  categories,
  selectedStoreIds,
  selectedCategoryIds,
  onToggleStore,
  onToggleCategory,
}: StoreCategoryPickerProps) {
  const usedStoreNames = new Set(NAV_GROUPS.flatMap((g) => g.storeNames));
  const usedCategoryNames = new Set(NAV_GROUPS.flatMap((g) => g.categoryNames));
  const otherStores = stores.filter((s) => !usedStoreNames.has(s.name));
  const otherCategories = categories.filter((c) => !usedCategoryNames.has(c.name));

  const storeChip = (store: StoreRow) => {
    const checked = selectedStoreIds.includes(store.id);
    return (
      <button
        type="button"
        key={store.id}
        onClick={() => onToggleStore(store.id)}
        className={`text-[13px] font-bold px-3 py-1.5 rounded-full border transition-all ${
          checked ? "bg-rani-pink text-white border-rani-pink" : "bg-white text-teal-deep/70 border-teal-deep/15 hover:border-teal-deep/40"
        }`}
      >
        {store.name}
      </button>
    );
  };

  const categoryChip = (cat: CategoryRow) => {
    const checked = selectedCategoryIds.includes(cat.id);
    return (
      <button
        type="button"
        key={cat.id}
        onClick={() => onToggleCategory(cat.id)}
        className={`text-[13px] font-bold px-3 py-1.5 rounded-full border transition-all ${
          checked ? "bg-teal-deep text-white border-teal-deep" : "bg-white text-teal-deep/70 border-teal-deep/15 hover:border-teal-deep/40"
        }`}
      >
        {cat.name}
      </button>
    );
  };

  return (
    <div className="space-y-4">
      <p className="text-[11px] text-teal-deep/40">
        Pink = store (where it shows), Teal = category (filter tag). Grouped to match the site menu.
      </p>
      {NAV_GROUPS.map((group) => {
        const groupStores = stores.filter((s) => group.storeNames.includes(s.name));
        const groupCategories = categories.filter((c) => group.categoryNames.includes(c.name));
        if (groupStores.length === 0 && groupCategories.length === 0) return null;
        return (
          <div key={group.label} className="space-y-1.5">
            <span className="text-[11px] font-black uppercase tracking-widest text-teal-deep/40">{group.label}</span>
            <div className="flex flex-wrap gap-2">
              {groupStores.map(storeChip)}
              {groupCategories.map(categoryChip)}
            </div>
          </div>
        );
      })}
      {(otherStores.length > 0 || otherCategories.length > 0) && (
        <div className="space-y-1.5">
          <span className="text-[11px] font-black uppercase tracking-widest text-teal-deep/40">Other</span>
          <div className="flex flex-wrap gap-2">
            {otherStores.map(storeChip)}
            {otherCategories.map(categoryChip)}
          </div>
        </div>
      )}
    </div>
  );
}
