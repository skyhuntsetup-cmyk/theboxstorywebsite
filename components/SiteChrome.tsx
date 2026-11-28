"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { CartDrawer } from "./CartDrawer";

// Routes that render fully standalone — no shared promo strip, nav, cart
// drawer, or footer, so there's no link back out into the rest of the site.
// /christmas uses this while the main site is still being finished — add
// more path prefixes here if other pages need the same isolation.
const STANDALONE_PREFIXES = ["/christmas"];

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isStandalone = STANDALONE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  if (isStandalone) {
    return <>{children}</>;
  }

  return (
    <>
      <div className="fixed top-0 inset-x-0 z-50 print:hidden">
        {/* Repeating promo strip, matching the persistent delivery/offer
            banner pattern used on confettigifts.in */}
        <div className="bg-teal-deep text-[#FAF4E8] text-center py-2 px-4 text-[12px] sm:text-[13px] font-bold tracking-wide">
          <span>Free Shipping Across India</span>
          <span className="mx-3 opacity-40">•</span>
          <span>One-Day Delivery Available in Jaipur</span>
        </div>
        <Navbar />
      </div>
      <CartDrawer />
      <main className="flex-1 pt-36 print:pt-0">{children}</main>
      {/* Footer */}
      <footer className="bg-teal-deep text-[#FAF4E8] py-10 px-6 mt-20 border-t border-teal-deep/20 print:hidden">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <span className="font-heading text-2xl font-bold">The Box Story</span>
            <p className="text-sm text-[#FAF4E8]/70 leading-relaxed">
              Crafting sensory gifting experiences. Premium custom boxes designed to show thoughtfulness, celebration, and love.
            </p>
          </div>
          <div>
            <h4 className="font-heading text-lg font-bold mb-4">Curations</h4>
            <ul className="space-y-2 text-sm text-[#FAF4E8]/70">
              <li><a href="/collections/diwali" className="hover:text-rani-pink transition-colors">Diwali Collection</a></li>
              <li><a href="/corporate" className="hover:text-rani-pink transition-colors">Corporate Gifting</a></li>
              <li><a href="/weddings" className="hover:text-rani-pink transition-colors">Bridal & Weddings</a></li>
              <li><a href="/build" className="hover:text-rani-pink transition-colors">Build Your Box</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-heading text-lg font-bold mb-4">Gifting AI</h4>
            <ul className="space-y-2 text-sm text-[#FAF4E8]/70">
              <li><a href="/gift-genie" className="hover:text-rani-pink transition-colors">Gift Genie Suggestor</a></li>
              <li><a href="/claim-gift" className="hover:text-rani-pink transition-colors">Claim Digital Gift Link</a></li>
              <li><a href="/corporate" className="hover:text-rani-pink transition-colors">Bulk Ordering</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-heading text-lg font-bold mb-4">Contact</h4>
            <p className="text-sm text-[#FAF4E8]/70 leading-relaxed">
              sayhi@theboxstory.co.in<br />
              +91 78387 83488<br />
              New Delhi, India
            </p>
          </div>
        </div>
        <div className="max-w-6xl mx-auto border-t border-[#FAF4E8]/10 mt-8 pt-6 flex flex-col sm:flex-row justify-between items-center text-xs text-[#FAF4E8]/50">
          <p>© {new Date().getFullYear()} The Box Story. All rights reserved.</p>
          <div className="flex space-x-4 mt-4 sm:mt-0">
            <span className="hover:text-[#FAF4E8] cursor-pointer">Privacy Policy</span>
            <span className="hover:text-[#FAF4E8] cursor-pointer">Terms of Service</span>
          </div>
        </div>
      </footer>
    </>
  );
}
