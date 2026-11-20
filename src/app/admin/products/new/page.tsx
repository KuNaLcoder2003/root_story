import Link from "next/link";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { PageHead } from "@/components/ui";

export const metadata = { title: "New product" };

export default function NewProductPage() {
  return (
    <>
      <ol className="rs-crumbs">
        <li>
          <Link href="/admin/products">Products</Link>
        </li>
        <li aria-current="page">New</li>
      </ol>
      <PageHead lines={["New", "product"]} />
      <ProductEditor />
    </>
  );
}
