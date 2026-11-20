import type { Metadata } from "next";
import Link from "next/link";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";
import { Alert, PageHead } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getAddresses, getProfile } from "@/lib/data/account";
import { isRazorpayConfigured, isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="rs-page rs-page-narrow">
        <PageHead lines={["Almost", "there"]} />
        <Alert tone="warn">
          Checkout switches on once Supabase is connected. Add your keys to <code>.env.local</code>, then restart the dev server. Your jhola is saved
          in this browser meanwhile. <Link href="/jhola">Back to your jhola</Link>
        </Alert>
      </div>
    );
  }

  const user = await requireUser("/checkout");
  const [addresses, profile] = await Promise.all([getAddresses(), getProfile(user.id)]);

  return (
    <div className="rs-page">
      <PageHead lines={["Check", "out"]} lead={`Signed in as ${user.email}`} />
      <CheckoutClient
        addresses={addresses}
        profile={{ fullName: profile.fullName || user.fullName, phone: profile.phone }}
        paymentsReady={isRazorpayConfigured()}
      />
    </div>
  );
}
