import { notFound } from "next/navigation";
import { Invoice } from "@/components/account/Invoice";
import { getOrderForAdmin } from "@/lib/data/admin";

export const metadata = { title: "Invoice" };

export default async function AdminInvoice({ params }: { params: Promise<{ id: string }> }) {
  const order = await getOrderForAdmin((await params).id);
  if (!order || !order.invoiceNumber) notFound();
  return <Invoice order={order} />;
}
