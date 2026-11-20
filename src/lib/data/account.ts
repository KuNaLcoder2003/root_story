import { mapAddressRow, mapOrderRow, ORDER_SELECT, type AddressRow, type OrderRow } from "../mappers";
import { createClient } from "../supabase/server";
import type { Address, Order } from "../types";

/* Reads as the signed-in user: row level security limits everything to their own data. */

export async function getProfile(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("full_name, phone, email, marketing_opt_in")
    .eq("id", userId)
    .maybeSingle();
  return {
    fullName: (data?.full_name as string) ?? "",
    phone: (data?.phone as string | null) ?? null,
    email: (data?.email as string) ?? "",
    marketingOptIn: Boolean(data?.marketing_opt_in),
  };
}

export async function getAddresses(): Promise<Address[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("addresses")
    .select("id, label, full_name, phone, line1, line2, landmark, city, state, pincode, is_default")
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as AddressRow[]).map(mapAddressRow);
}

export async function getMyOrders(): Promise<Order[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("orders").select(ORDER_SELECT).order("created_at", { ascending: false }).limit(100);
  if (error) throw new Error(error.message);
  return (data as unknown as OrderRow[]).map(mapOrderRow);
}

export async function getMyOrder(id: string): Promise<Order | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("orders").select(ORDER_SELECT).eq("id", id).maybeSingle();
  if (error || !data) return null;
  return mapOrderRow(data as unknown as OrderRow);
}
