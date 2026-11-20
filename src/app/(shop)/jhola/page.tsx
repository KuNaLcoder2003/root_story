import type { Metadata } from "next";
import { JholaPage } from "@/components/checkout/JholaPage";

export const metadata: Metadata = { title: "Your jhola" };

export default function Page() {
  return <JholaPage />;
}
