import type { Metadata } from "next";
import { TrackForm } from "@/components/account/TrackForm";
import { PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "Track your order" };

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order } = await searchParams;
  return (
    <div className="rs-page rs-page-narrow">
      <PageHead lines={["Where's my", "crunch?"]} lead="Enter your order number (it starts with RS-) and the email you ordered with." />
      <TrackForm initialOrder={order ?? ""} />
    </div>
  );
}
