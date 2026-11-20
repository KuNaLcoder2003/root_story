import { Hero } from "@/components/landing/Hero";
import { Shop } from "@/components/landing/Shop";
import { PromiseBand } from "@/components/landing/PromiseBand";
import { BackOfPack } from "@/components/landing/BackOfPack";
import { Protein } from "@/components/landing/Protein";
import { CrunchBox } from "@/components/landing/CrunchBox";
import { MadeInJaipur } from "@/components/landing/MadeInJaipur";
import { Moods } from "@/components/landing/Moods";
import { CrunchWall } from "@/components/landing/CrunchWall";
import { SnackSchool } from "@/components/landing/SnackSchool";
import { DropAndFaq } from "@/components/landing/DropAndFaq";
import { CRUNCH_BOX_SLUG } from "@/components/landing/content";
import { getShopProducts } from "@/lib/data/catalog";
import { CATEGORIES, type Category } from "@/lib/types";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ tab?: string; p?: string }> }) {
  const { tab, p } = await searchParams;
  const products = await getShopProducts();
  const box = products.find((x) => x.slug === CRUNCH_BOX_SLUG && x.status === "live");
  const boxContents = products
    .filter((x) => (x.category === "edamame" || x.category === "chips") && x.status === "live")
    .map((x) => ({ name: `${x.name}, ${x.sizeLabel}`, tone: x.tone }));
  const initialTab = CATEGORIES.includes(tab as Category) ? (tab as Category) : undefined;

  return (
    <>
      <Hero />
      <Shop products={products.filter((x) => x.category !== "box")} initialTab={initialTab} focusSlug={p} />
      <PromiseBand />
      <BackOfPack />
      <Protein />
      {box && <CrunchBox box={box} contents={boxContents} />}
      <MadeInJaipur />
      <Moods products={products} />
      <CrunchWall />
      <SnackSchool />
      <DropAndFaq />
    </>
  );
}
