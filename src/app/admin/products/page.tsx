import Link from "next/link";
import { ProductTable } from "@/components/admin/ProductTable";
import { PageHead } from "@/components/ui";
import { listProducts, productStatusCounts } from "@/lib/data/admin";
import { STATUS_LABEL } from "@/lib/products";
import { PRODUCT_STATUSES, type ProductStatus } from "@/lib/types";

export const metadata = { title: "Products" };

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const status = PRODUCT_STATUSES.includes(sp.status as ProductStatus) ? (sp.status as ProductStatus) : undefined;
  const q = sp.q?.slice(0, 80);
  const [products, counts] = await Promise.all([listProducts({ status, q }), productStatusCounts()]);
  const tab = (s?: ProductStatus) => `/admin/products?${new URLSearchParams({ ...(s ? { status: s } : {}), ...(q ? { q } : {}) })}`;

  return (
    <>
      <PageHead lines={["Products", undefined]} lead="Drafts are hidden. Coming soon shows on the site with a waitlist. Live can be bought.">
        <Link href="/admin/products/import" className="rs-btn rs-btn-quiet">
          IMPORT CSV
        </Link>
        <Link href="/admin/products/new" className="rs-btn">
          NEW PRODUCT
        </Link>
      </PageHead>

      <div className="rs-toolbar">
        <nav className="rs-filter-tabs" aria-label="Filter by status">
          <Link href={tab()} aria-current={!status ? "page" : undefined}>
            All <span>{counts.all}</span>
          </Link>
          {PRODUCT_STATUSES.map((s) => (
            <Link key={s} href={tab(s)} aria-current={status === s ? "page" : undefined}>
              {STATUS_LABEL[s]} <span>{counts[s]}</span>
            </Link>
          ))}
        </nav>
        <form role="search">
          {status && <input type="hidden" name="status" value={status} />}
          <input className="rs-input" type="search" name="q" placeholder="Search by name" defaultValue={q} aria-label="Search products" />
          <button className="rs-btn rs-btn-quiet rs-btn-sm" type="submit">
            SEARCH
          </button>
        </form>
      </div>

      <ProductTable products={products} />
    </>
  );
}
