import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Invoice } from "@/components/account/Invoice";
import { getMyOrder } from "@/lib/data/account";

export const metadata: Metadata = { title: "Invoice" };

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const order = await getMyOrder((await params).id);
  if (!order || !order.invoiceNumber) notFound();
  return <Invoice order={order} />;
}
