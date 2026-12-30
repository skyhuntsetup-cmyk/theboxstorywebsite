import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "All Products | The Box Story",
  description: "Browse every gift, hamper, and personalized keepsake in The Box Story's catalog — search and filter by category to find the perfect gift.",
};

export default function ProductsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
