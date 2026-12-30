import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Christmas Gift Catalogue | The Box Story",
  description: "Browse The Box Story's Christmas gift catalogue — hampers, stocking stuffers, mugs, and personalized ornaments.",
};

export default function ChristmasLayout({ children }: { children: React.ReactNode }) {
  return children;
}
