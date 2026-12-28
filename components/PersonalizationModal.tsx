"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, Upload, Loader, ImageIcon } from "lucide-react";
import type { CustomFieldDef } from "../lib/types";

interface PersonalizationModalProps {
  productName: string;
  productImage?: string;
  fields: CustomFieldDef[];
  onClose: () => void;
  /** priceOverride is set when a "variant" field's selected option carries its own price. */
  onConfirm: (answers: Record<string, string | string[]>, priceOverride?: number) => void;
}

export const PersonalizationModal: React.FC<PersonalizationModalProps> = ({
  productName, productImage, fields, onClose, onConfirm,
}) => {
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [error, setError] = useState("");
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const uploadPhoto = async (field: CustomFieldDef, files: FileList) => {
    setUploadingKey(field.key);
    setError("");
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/upload-customer-photo", { method: "POST", body: formData });
        const data = await res.json();
        if (data.success) urls.push(data.url);
        else {
          setError(data.error || "Photo upload failed.");
          return;
        }
      }
      setAnswers((prev) => {
        const existing = prev[field.key];
        const existingUrls = Array.isArray(existing) ? existing : existing ? [existing] : [];
        const combined = field.allowMultiplePhotos ? [...existingUrls, ...urls] : urls;
        return { ...prev, [field.key]: field.allowMultiplePhotos ? combined : combined[0] };
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Photo upload failed.");
    } finally {
      setUploadingKey(null);
    }
  };

  const removePhoto = (field: CustomFieldDef, url: string) => {
    setAnswers((prev) => {
      const existing = prev[field.key];
      const existingUrls = Array.isArray(existing) ? existing : existing ? [existing] : [];
      const next = existingUrls.filter((u) => u !== url);
      const copy = { ...prev };
      if (next.length === 0) delete copy[field.key];
      else copy[field.key] = field.allowMultiplePhotos ? next : next[0];
      return copy;
    });
  };

  const handleConfirm = () => {
    for (const field of fields) {
      const value = answers[field.key];
      const isEmpty = !value || (Array.isArray(value) ? value.length === 0 : !value.trim());
      if (field.required && isEmpty) {
        setError(`"${field.label}" is required.`);
        return;
      }
    }

    // A "variant" field's chosen option carries its own price, replacing
    // the product's base price — at most one variant field per product is
    // expected, so the first match wins.
    let priceOverride: number | undefined;
    for (const field of fields) {
      if (field.type === "variant") {
        const selectedLabel = answers[field.key];
        const option = (field.variantOptions || []).find((o) => o.label === selectedLabel);
        if (option) priceOverride = option.price;
      }
    }

    onConfirm(answers, priceOverride);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-teal-deep/40 backdrop-blur-sm"
        />
        <motion.div
          initial={{ scale: 0.95, y: 15, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.95, y: 15, opacity: 0 }}
          className="bg-white border border-teal-deep/10 w-full max-w-md rounded-3xl p-6 sm:p-8 space-y-5 shadow-2xl relative z-10 text-left max-h-[85vh] overflow-y-auto"
        >
          <button onClick={onClose} className="absolute top-5 right-5 p-1.5 rounded-full hover:bg-teal-deep/5 text-teal-deep/50">
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center space-x-3">
            {productImage && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={productImage} alt={productName} className="w-14 h-14 object-cover rounded-xl border border-teal-deep/10 flex-shrink-0" />
            )}
            <div>
              <span className="text-[11px] font-bold text-saffron uppercase tracking-widest flex items-center space-x-1">
                <Sparkles className="w-3 h-3" />
                <span>Personalize</span>
              </span>
              <h3 className="font-heading text-base font-bold text-teal-deep leading-tight">{productName}</h3>
            </div>
          </div>

          <div className="space-y-4">
            {fields.map((field) => {
              const answer = answers[field.key];
              const photoUrls = Array.isArray(answer) ? answer : answer ? [answer] : [];

              return (
                <div key={field.key} className="space-y-1">
                  <label className="text-[12px] font-bold text-teal-deep/60">
                    {field.label}{field.required && " *"}
                  </label>

                  {field.type === "dropdown" ? (
                    <select
                      value={typeof answer === "string" ? answer : ""}
                      onChange={(e) => setAnswers({ ...answers, [field.key]: e.target.value })}
                      className="w-full bg-background border border-teal-deep/15 rounded-xl px-3 py-2.5 text-xs text-teal-deep focus:outline-none focus:border-rani-pink/40"
                    >
                      <option value="">Select...</option>
                      {(field.options || []).map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  ) : field.type === "variant" ? (
                    <select
                      value={typeof answer === "string" ? answer : ""}
                      onChange={(e) => setAnswers({ ...answers, [field.key]: e.target.value })}
                      className="w-full bg-background border border-teal-deep/15 rounded-xl px-3 py-2.5 text-xs text-teal-deep focus:outline-none focus:border-rani-pink/40"
                    >
                      <option value="">Select...</option>
                      {(field.variantOptions || []).map((opt) => (
                        <option key={opt.label} value={opt.label}>{opt.label} — ₹{opt.price}</option>
                      ))}
                    </select>
                  ) : field.type === "photo" ? (
                    <div className="space-y-2">
                      {photoUrls.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {photoUrls.map((url) => (
                            <div key={url} className="relative w-14 h-14 rounded-lg overflow-hidden border border-teal-deep/10 flex-shrink-0 group">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={url} alt="Uploaded" className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() => removePhoto(field, url)}
                                className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-slate-900/70 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                aria-label="Remove photo"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      {(field.allowMultiplePhotos || photoUrls.length === 0) && (
                        <label className="inline-flex items-center space-x-1.5 text-[11px] font-bold text-teal-deep cursor-pointer hover:text-rani-pink border border-teal-deep/15 rounded-xl px-3 py-2.5 w-full justify-center">
                          {uploadingKey === field.key ? <Loader className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                          <span>{uploadingKey === field.key ? "Uploading..." : photoUrls.length > 0 ? "Add another photo" : "Upload photo"}</span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple={field.allowMultiplePhotos}
                            className="hidden"
                            disabled={uploadingKey === field.key}
                            onChange={(e) => {
                              if (e.target.files && e.target.files.length > 0) uploadPhoto(field, e.target.files);
                              e.target.value = "";
                            }}
                          />
                        </label>
                      )}
                      {photoUrls.length === 0 && uploadingKey !== field.key && (
                        <p className="text-[11px] text-teal-deep/40 flex items-center space-x-1">
                          <ImageIcon className="w-3 h-3" />
                          <span>No photo uploaded yet</span>
                        </p>
                      )}
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={typeof answer === "string" ? answer : ""}
                      onChange={(e) => setAnswers({ ...answers, [field.key]: e.target.value })}
                      className="w-full bg-background border border-teal-deep/15 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-rani-pink/40"
                    />
                  )}
                </div>
              );
            })}
          </div>

          {error && <p className="text-[12px] text-rani-pink font-semibold">{error}</p>}

          <button
            onClick={handleConfirm}
            disabled={uploadingKey !== null}
            className="w-full py-3 bg-teal-deep hover:bg-teal-deep/90 text-white rounded-xl font-bold text-sm shadow transition-all disabled:opacity-50"
          >
            Add to Bag
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
