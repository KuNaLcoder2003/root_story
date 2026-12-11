import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/product/ProductDetail";
import { ProductCard } from "@/components/landing/ProductCard";
import { getSessionUser } from "@/lib/auth";
import { getProductBySlug, getShopProducts } from "@/lib/data/catalog";
import { getPublicEnv } from "@/lib/env";
import { CATEGORY_LABEL, groupFamilies, isSnack } from "@/lib/products";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const product = await getProductBySlug((await params).slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: product.note || product.description,
    openGraph: { title: product.name, description: product.note, images: product.images[0] ? [product.images[0].url] : [] },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product, all, user] = await Promise.all([getProductBySlug(slug), getShopProducts(), getSessionUser()]);
  if (!product) notFound();

  // The flavour's other pack options, then the rest of the range (snacks before combos)
  const onSale = groupFamilies(all.filter((p) => p.status === "live" && (isSnack(p.category) || p.category === "box")));
  const family = onSale.find((f) => f.options.some((o) => o.id === product.id));
  const related = onSale.filter((f) => f !== family).slice(0, 3);
  const site = getPublicEnv().siteUrl;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || product.note,
    image: product.images.map((i) => (i.url.startsWith("/") ? site + i.url : i.url)),
    sku: product.slug,
    brand: { "@type": "Brand", name: "The Root Story" },
    // Coming-soon products have no real price yet
    offers:
      product.status === "waitlist"
        ? undefined
        : {
            "@type": "Offer",
            priceCurrency: "INR",
            price: (product.pricePaise / 100).toFixed(2),
            availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            url: `${site}/products/${product.slug}`,
          },
  };

  return (
    <div className="rs-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ol className="rs-crumbs">
        <li>
          <Link href="/">Home</Link>
        </li>
        <li>
          <Link href={`/?tab=${product.category === "box" ? "combos" : "snacks"}#shop`}>{CATEGORY_LABEL[product.category]}</Link>
        </li>
        <li aria-current="page">{product.name}</li>
      </ol>
      <ProductDetail product={product} options={family?.options} userEmail={user?.email ?? null} />

      {related.length > 0 && (
        <section className="rs-related" aria-labelledby="related-title">
          <p className="rs-kicker">The rest of the gang</p>
          <h2 id="related-title" className="rs-h2">
            <span className="rs-h-line">You might</span>
            <span className="rs-h-line rs-accent">also like.</span>
          </h2>
          <div className="rs-grid">
            {related.map((f) => (
              <ProductCard key={f.key} product={f.lead} options={f.options} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
