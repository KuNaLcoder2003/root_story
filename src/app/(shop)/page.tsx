import { Hero } from "@/components/landing/Hero";
import { Shop } from "@/components/landing/Shop";
import { PromiseBand } from "@/components/landing/PromiseBand";
import { Moods } from "@/components/landing/Moods";
import { Protein } from "@/components/landing/Protein";
import { BackOfPack } from "@/components/landing/BackOfPack";
import { BuildBox } from "@/components/landing/BuildBox";
import { CrunchWall } from "@/components/landing/CrunchWall";
import { Story } from "@/components/landing/Story";
import { DropAndFaq } from "@/components/landing/DropAndFaq";
import { FinalCta } from "@/components/landing/FinalCta";
import { StickyBuy } from "@/components/landing/StickyBuy";
import { PROTEIN_SLUG, TRIO_SLUG } from "@/components/landing/content";
import { getShopProducts } from "@/lib/data/catalog";
import { isSnack } from "@/lib/products";
import type { ShopTab } from "@/components/store";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ tab?: string; p?: string }> }) {
  const { tab, p } = await searchParams;
  // The shop is snacks and combos now; peanut butter products stay reachable by link but aren't listed
  const products = (await getShopProducts()).filter((x) => isSnack(x.category) || x.category === "box");
  const snacks = products.filter((x) => isSnack(x.category));
  const live = (x: (typeof products)[number]) => x.status === "live" && x.stock > 0;
  const liveSnacks = snacks.filter(live);
  const boxes = products.filter((x) => x.category === "box");
  const starter = boxes.find((x) => x.slug === TRIO_SLUG && live(x)) ?? boxes.find(live) ?? null;
  const proteinPick = snacks.find((x) => x.slug === PROTEIN_SLUG);
  const fromPaise = liveSnacks.length ? Math.min(...liveSnacks.map((x) => x.pricePaise)) : null;
  const initialTab: ShopTab | undefined = tab === "combos" || tab === "box" ? "combos" : tab ? "snacks" : undefined;

  return (
    <>
      <Hero packs={liveSnacks.length ? liveSnacks : snacks} starter={starter} fromPaise={fromPaise} />
      <PromiseBand />
      <Shop products={products} initialTab={initialTab} focusSlug={p} />
      <Moods products={products} />
      {proteinPick && <Protein product={proteinPick} />}
      <BackOfPack products={snacks} />
      <BuildBox products={liveSnacks} starter={starter} />
      <CrunchWall products={snacks} />
      <Story products={snacks} />
      <DropAndFaq />
      <FinalCta products={snacks} starter={starter} />
      <StickyBuy starter={starter} />
    </>
  );
}
