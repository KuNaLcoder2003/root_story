import type { Metadata } from "next";
import { AddressManager } from "@/components/account/AddressManager";
import { requireUser } from "@/lib/auth";
import { getAddresses, getProfile } from "@/lib/data/account";

export const metadata: Metadata = { title: "Addresses" };

export default async function AddressesPage() {
  const user = await requireUser("/account/addresses");
  const [addresses, profile] = await Promise.all([getAddresses(), getProfile(user.id)]);
  return <AddressManager addresses={addresses} defaults={{ fullName: profile.fullName, phone: profile.phone }} />;
}
