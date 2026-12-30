import type { Metadata } from "next";
import { cache } from "react";
import { supabase } from "../../../lib/supabase";

// page.tsx is a client component (interactive add-to-cart/personalization),
// so dynamic per-product <title>/description/JSON-LD has to come from this
// sibling server layout instead — every product page otherwise falls back
// to the site-wide default title in app/layout.tsx. cache() dedupes the
// fetch between generateMetadata and the layout body below, which both run
// per-request server-side.
const getProduct = cache(async (id: string) => {
  const { data } = await supabase
    .from("products")
    .select("name, description, image, price, stock_quantity")
    .eq("id", id)
    .maybeSingle();
  return data;
});

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) return { title: "Product Not Found | The Box Story" };

  const title = `${product.name} | The Box Story`;
  const description = product.description || `Buy ${product.name} online at The Box Story — premium gifting and celebration hampers.`;

  return {
    title,
    description,
    openGraph: {
      title: product.name,
      description,
      images: product.image ? [{ url: product.image }] : undefined,
      type: "website",
    },
    twitter: {
      card: product.image ? "summary_large_image" : "summary",
      title: product.name,
      description,
      images: product.image ? [product.image] : undefined,
    },
  };
}

export default async function ProductLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getProduct(id);

  const jsonLd = product
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        description: product.description || undefined,
        image: product.image || undefined,
        offers: {
          "@type": "Offer",
          priceCurrency: "INR",
          price: product.price,
          availability:
            product.stock_quantity === 0
              ? "https://schema.org/OutOfStock"
              : "https://schema.org/InStock",
          url: `https://theboxstory.co.in/products/${id}`,
        },
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      )}
      {children}
    </>
  );
}
