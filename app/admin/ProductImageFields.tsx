"use client";

import React from "react";
import { Upload, X, Loader } from "lucide-react";

interface ProductImageFieldsProps {
  image: string;
  imagePosition: string;
  images: string[];
  onImagePositionChange: (position: string) => void;
  onImagesChange: (images: string[]) => void;
  isUploadingGallery: boolean;
  onUploadGalleryFiles: (files: FileList) => void;
}

// "50% 50%" -> [50, 50]; falls back to center for anything unparsable
// (blank, a bad value from manual DB edits, etc).
const parsePosition = (position: string): [number, number] => {
  const match = position.match(/^(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%$/);
  if (!match) return [50, 50];
  return [Number(match[1]), Number(match[2])];
};

export default function ProductImageFields({
  image,
  imagePosition,
  images,
  onImagePositionChange,
  onImagesChange,
  isUploadingGallery,
  onUploadGalleryFiles,
}: ProductImageFieldsProps) {
  const [x, y] = parsePosition(imagePosition || "50% 50%");

  const setX = (value: number) => onImagePositionChange(`${value}% ${y}%`);
  const setY = (value: number) => onImagePositionChange(`${x}% ${value}%`);

  return (
    <div className="space-y-5">
      {image && (
        <div className="space-y-2">
          <label className="text-[12px] font-bold text-teal-deep/60">
            Photo Positioning — adjust if the subject gets cropped on the storefront
          </label>
          <div className="flex items-start space-x-4">
            <div className="w-28 h-28 rounded-xl overflow-hidden border border-teal-deep/10 bg-teal-deep/5 flex-shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image}
                alt="Position preview"
                style={{ objectPosition: `${x}% ${y}%` }}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 space-y-3 pt-1">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold text-teal-deep/50">
                  <span>Horizontal</span>
                  <span>{x}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={x}
                  onChange={(e) => setX(Number(e.target.value))}
                  className="w-full accent-rani-pink"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold text-teal-deep/50">
                  <span>Vertical</span>
                  <span>{y}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={y}
                  onChange={(e) => setY(Number(e.target.value))}
                  className="w-full accent-rani-pink"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-[12px] font-bold text-teal-deep/60">
            Additional Photos — shown as a gallery on the product page
          </label>
          <label className="inline-flex items-center space-x-1.5 text-[11px] font-bold text-teal-deep cursor-pointer hover:text-rani-pink flex-shrink-0">
            {isUploadingGallery ? <Loader className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            <span>{isUploadingGallery ? "Uploading..." : "Upload photos"}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              disabled={isUploadingGallery}
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) onUploadGalleryFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        </div>
        {images.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {images.map((url, idx) => (
              <div key={`${url}-${idx}`} className="relative w-16 h-16 rounded-lg overflow-hidden border border-teal-deep/10 flex-shrink-0 group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={`Gallery photo ${idx + 1}`} className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => onImagesChange(images.filter((_, i) => i !== idx))}
                  className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-slate-900/70 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  aria-label="Remove photo"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
