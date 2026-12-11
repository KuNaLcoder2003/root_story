import { Hero } from "@/components/landing/Hero";
import { Shop } from "@/components/landing/Shop";
import { PromiseBand } from "@/components/landing/PromiseBand";
import { Moods } from "@/components/landing/Moods";
import { Protein } from "@/components/landing/Protein";
import { BackOfPack } from "@/components/landing/BackOfPack";
import { BuildBox } from "@/components/landing/BuildBox";
import { CrunchWall } from "@/components/landing/CrunchWall";
import { Story } from "@/components/landing/Story";
import { ComingSoon } from "@/components/landing/ComingSoon";
import { DropAndFaq } from "@/components/landing/DropAndFaq";
import { FinalCta } from "@/components/landing/FinalCta";
import { StickyBuy } from "@/components/landing/StickyBuy";
import { PROTEIN_SLUG, TRIO_SLUG } from "@/components/landing/content";
import { getSessionUser } from "@/lib/auth";
import { getShopProducts } from "@/lib/data/catalog";
import { groupFamilies, isBuyable, isSnack } from "@/lib/products";
import type { ShopTab } from "@/components/store";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ tab?: string; p?: string }> }) {
  const { tab, p } = await searchParams;
  // The shop is snacks and combos now; peanut butter products stay reachable by link but aren't listed
  const [all, user] = await Promise.all([getShopProducts(), getSessionUser()]);
  const products = all.filter((x) => isSnack(x.category) || x.category === "box");
  const snacks = products.filter((x) => isSnack(x.category));
  // One listing per flavour (its Pack of 2 / 3 / 4 options) and one per combo
  const onSale = groupFamilies(products.filter((x) => x.status === "live"));
  const saleKeys = new Set(onSale.map((f) => f.key));
  // Anything marked Coming soon, peanut butter included, in the admin's sort order
  const comingSoon = groupFamilies(all.filter((x) => x.status === "waitlist"))
    .filter((f) => !saleKeys.has(f.key))
    .map((f) => f.lead)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const flavours = groupFamilies(snacks).map((f) => f.lead);
  const snackFamilies = onSale.filter((f) => isSnack(f.lead.category));
  const liveFlavours = snackFamilies.map((f) => f.lead).filter(isBuyable);
  const combos = onSale.filter((f) => f.lead.category === "box").map((f) => f.lead);
  const starter = combos.find((x) => x.slug === TRIO_SLUG && isBuyable(x)) ?? combos.find(isBuyable) ?? null;
  const proteinPick = snacks.find((x) => x.slug === PROTEIN_SLUG);
  const cheapest = snacks.filter(isBuyable).reduce<(typeof snacks)[number] | null>((low, x) => (!low || x.pricePaise < low.pricePaise ? x : low), null);
  const initialTab: ShopTab | undefined = tab === "combos" || tab === "box" ? "combos" : tab ? "snacks" : undefined;

  return (
    <>
      <Hero packs={liveFlavours.length ? liveFlavours : flavours} starter={starter} cheapest={cheapest} />
      <PromiseBand />
      <Shop families={onSale} initialTab={initialTab} focusSlug={p} />
      <Moods products={products} />
      {proteinPick && <Protein product={proteinPick} />}
      <BackOfPack products={flavours} />
      <BuildBox families={snackFamilies.filter((f) => f.options.some(isBuyable))} combos={combos} />
      <CrunchWall products={snacks} />
      <Story products={flavours} />
      <ComingSoon products={comingSoon} userEmail={user?.email ?? null} />
      <DropAndFaq />
      <FinalCta products={flavours} starter={starter} />
      <StickyBuy starter={starter} />
    </>
  );
}
