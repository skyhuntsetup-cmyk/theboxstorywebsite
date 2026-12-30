import type { Metadata } from "next";
import { supabase } from "../../../lib/supabase";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { data: store } = await supabase
    .from("stores")
    .select("name, tagline, description, hero_image")
    .eq("slug", slug)
    .maybeSingle();

  if (!store) return { title: "Store Not Found | The Box Story" };

  const title = `${store.name} | The Box Story`;
  const description = store.description || store.tagline || `Shop ${store.name} at The Box Story.`;

  return {
    title,
    description,
    openGraph: {
      title: store.name,
      description,
      images: store.hero_image ? [{ url: store.hero_image }] : undefined,
      type: "website",
    },
    twitter: {
      card: store.hero_image ? "summary_large_image" : "summary",
      title: store.name,
      description,
      images: store.hero_image ? [store.hero_image] : undefined,
    },
  };
}

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return children;
}
