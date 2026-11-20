import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { Alert, PageHead } from "@/components/ui";
import { getProductForAdmin } from "@/lib/data/admin";

export const metadata = { title: "Edit product" };

export default async function EditProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const product = await getProductForAdmin(id);
  if (!product) notFound();
  return (
    <>
      <ol className="rs-crumbs">
        <li>
          <Link href="/admin/products">Products</Link>
        </li>
        <li aria-current="page">{product.name}</li>
      </ol>
      <PageHead lines={[product.name, undefined]} />
      {saved && (
        <div style={{ marginBottom: 16 }}>
          <Alert tone="ok">Product created.</Alert>
        </div>
      )}
      <ProductEditor key={product.id + product.sortOrder + product.stock} product={product} />
    </>
  );
}
