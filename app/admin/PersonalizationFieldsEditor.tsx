"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import type { CustomFieldDef, VariantOption } from "../../lib/types";

interface PersonalizationFieldsEditorProps {
  fields: CustomFieldDef[];
  onChange: (fields: CustomFieldDef[]) => void;
}

const slugifyKey = (label: string, idx: number) =>
  label.toLowerCase().trim().replace(/[^a-z0-9]+/g, "_").replace(/(^_|_$)/g, "") || `field_${idx}`;

export default function PersonalizationFieldsEditor({ fields, onChange }: PersonalizationFieldsEditorProps) {
  const updateField = (idx: number, patch: Partial<CustomFieldDef>) => {
    const next = [...fields];
    next[idx] = { ...next[idx], ...patch };
    onChange(next);
  };

  const updateVariantOption = (idx: number, optIdx: number, patch: Partial<VariantOption>) => {
    const options = [...(fields[idx].variantOptions || [])];
    options[optIdx] = { ...options[optIdx], ...patch };
    updateField(idx, { variantOptions: options });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-[12px] font-bold text-teal-deep/60">
          Variants &amp; Custom Fields — asked at Add to Bag (engraving text, size/color variants with their own price, customer photo uploads)
        </label>
        <button
          type="button"
          onClick={() => onChange([...fields, { key: "", label: "", type: "text", required: false }])}
          className="text-[12px] font-bold text-teal-deep flex items-center space-x-1 flex-shrink-0"
        >
          <Plus className="w-3 h-3" /><span>Add Field</span>
        </button>
      </div>

      {fields.map((field, idx) => (
        <div key={idx} className="bg-white border border-teal-deep/10 rounded-xl p-3 space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
            <input
              value={field.label}
              onChange={(e) => updateField(idx, { label: e.target.value, key: slugifyKey(e.target.value, idx) })}
              placeholder="Field label, e.g. Engraving Text"
              className="sm:col-span-6 bg-slate-50 border border-teal-deep/10 rounded-lg px-3 py-2 text-xs focus:outline-none"
            />
            <select
              value={field.type}
              onChange={(e) => updateField(idx, { type: e.target.value as CustomFieldDef["type"] })}
              className="sm:col-span-3 bg-slate-50 border border-teal-deep/10 rounded-lg px-2 py-2 text-xs focus:outline-none"
            >
              <option value="text">Text</option>
              <option value="dropdown">Dropdown</option>
              <option value="variant">Priced Variant</option>
              <option value="photo">Photo Upload</option>
            </select>
            <label className="sm:col-span-2 flex items-center space-x-1 text-[12px] text-teal-deep/60">
              <input type="checkbox" checked={field.required} onChange={(e) => updateField(idx, { required: e.target.checked })} />
              <span>Required</span>
            </label>
            <button
              type="button"
              onClick={() => onChange(fields.filter((_, i) => i !== idx))}
              className="sm:col-span-1 text-teal-deep/30 hover:text-rani-pink justify-self-end"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          {field.type === "dropdown" && (
            <input
              value={(field.options || []).join(", ")}
              onChange={(e) => updateField(idx, { options: e.target.value.split(",").map((s) => s.trim()) })}
              placeholder="Options, comma separated"
              className="w-full bg-slate-50 border border-teal-deep/10 rounded-lg px-3 py-2 text-xs focus:outline-none"
            />
          )}

          {field.type === "photo" && (
            <label className="flex items-center space-x-1.5 text-[12px] text-teal-deep/60">
              <input
                type="checkbox"
                checked={field.allowMultiplePhotos || false}
                onChange={(e) => updateField(idx, { allowMultiplePhotos: e.target.checked })}
              />
              <span>Allow multiple photos</span>
            </label>
          )}

          {field.type === "variant" && (
            <div className="space-y-1.5">
              {(field.variantOptions || []).map((opt, optIdx) => (
                <div key={optIdx} className="grid grid-cols-12 gap-1.5 items-center">
                  <input
                    value={opt.label}
                    onChange={(e) => updateVariantOption(idx, optIdx, { label: e.target.value })}
                    placeholder="e.g. Small"
                    className="col-span-6 bg-slate-50 border border-teal-deep/10 rounded-lg px-2 py-1.5 text-xs focus:outline-none"
                  />
                  <input
                    type="number"
                    value={opt.price}
                    onChange={(e) => updateVariantOption(idx, optIdx, { price: Number(e.target.value) })}
                    placeholder="Price"
                    className="col-span-3 bg-slate-50 border border-teal-deep/10 rounded-lg px-2 py-1.5 text-xs focus:outline-none"
                  />
                  <input
                    type="number"
                    min={0}
                    value={opt.stock ?? ""}
                    onChange={(e) => updateVariantOption(idx, optIdx, { stock: e.target.value === "" ? null : Number(e.target.value) })}
                    placeholder="Stock (optional)"
                    className="col-span-2 bg-slate-50 border border-teal-deep/10 rounded-lg px-2 py-1.5 text-xs focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => updateField(idx, { variantOptions: (field.variantOptions || []).filter((_, i) => i !== optIdx) })}
                    className="col-span-1 text-teal-deep/30 hover:text-rani-pink justify-self-end"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => updateField(idx, { variantOptions: [...(field.variantOptions || []), { label: "", price: 0, stock: null }] })}
                className="text-[11px] font-bold text-teal-deep flex items-center space-x-1"
              >
                <Plus className="w-3 h-3" /><span>Add Option</span>
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
