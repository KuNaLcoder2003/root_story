"use server";

import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import { addressInputToRow } from "@/lib/mappers";
import { createClient } from "@/lib/supabase/server";
import { addressSchema, fieldErrors, passwordSchema, profileSchema } from "@/lib/validation";

export interface FormState {
  ok?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
  id?: string;
}

const NOT_SIGNED_IN: FormState = { error: "Your session ended. Please log in again." };
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "");

export async function saveAddressAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return NOT_SIGNED_IN;
  const parsed = addressSchema.safeParse({
    label: str(fd, "label"),
    fullName: str(fd, "fullName"),
    phone: str(fd, "phone"),
    line1: str(fd, "line1"),
    line2: str(fd, "line2"),
    landmark: str(fd, "landmark"),
    city: str(fd, "city"),
    state: str(fd, "state"),
    pincode: str(fd, "pincode"),
    isDefault: fd.get("isDefault") === "on",
  });
  if (!parsed.success) return { error: "Please check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const id = str(fd, "id");
  const row = addressInputToRow(parsed.data, user.id);

  // First address becomes the default automatically
  if (!id) {
    const { count } = await supabase.from("addresses").select("id", { count: "exact", head: true });
    if (!count) row.is_default = true;
  }

  const query = id
    ? supabase.from("addresses").update(row).eq("id", id).select("id").single()
    : supabase.from("addresses").insert(row).select("id").single();
  const { data, error } = await query;
  if (error || !data) return { error: "Couldn't save the address. Please try again." };

  revalidatePath("/account/addresses");
  revalidatePath("/checkout");
  return { ok: true, message: "Address saved", id: data.id as string };
}

export async function deleteAddressAction(id: string): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return NOT_SIGNED_IN;
  const supabase = await createClient();
  const { error } = await supabase.from("addresses").delete().eq("id", id);
  if (error) return { error: "Couldn't delete that address." };
  revalidatePath("/account/addresses");
  return { ok: true };
}

export async function setDefaultAddressAction(id: string): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return NOT_SIGNED_IN;
  const supabase = await createClient();
  const { error } = await supabase.from("addresses").update({ is_default: true }).eq("id", id);
  if (error) return { error: "Couldn't update the default address." };
  revalidatePath("/account/addresses");
  return { ok: true };
}

export async function updateProfileAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return NOT_SIGNED_IN;
  const parsed = profileSchema.safeParse({
    fullName: str(fd, "fullName"),
    phone: str(fd, "phone"),
    marketingOptIn: fd.get("marketingOptIn") === "on",
  });
  if (!parsed.success) return { error: "Please check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone, marketing_opt_in: parsed.data.marketingOptIn })
    .eq("id", user.id);
  if (error) return { error: "Couldn't save your details." };
  await supabase.auth.updateUser({ data: { full_name: parsed.data.fullName } });
  revalidatePath("/account", "layout");
  return { ok: true, message: "Saved" };
}

export async function changePasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return NOT_SIGNED_IN;
  const password = str(fd, "password");
  const confirm = str(fd, "confirm");
  const parsed = passwordSchema.safeParse(password);
  if (!parsed.success) return { fieldErrors: { password: parsed.error.issues[0].message } };
  if (password !== confirm) return { fieldErrors: { confirm: "The passwords don't match" } };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  return { ok: true, message: "Password changed" };
}

export async function changeEmailAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return NOT_SIGNED_IN;
  const email = str(fd, "email").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { fieldErrors: { email: "Enter a valid email address" } };
  if (email === user.email) return { fieldErrors: { email: "That's already your email" } };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ email });
  if (error) return { error: error.message };
  return { ok: true, message: `Check ${email} (and your current inbox) for a link to confirm the change.` };
}

export async function cancelOrderAction(orderId: string): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return NOT_SIGNED_IN;
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_unpaid_order", { p_order_id: orderId });
  if (error) return { error: error.message.includes("unpaid") ? error.message : "Couldn't cancel this order." };
  revalidatePath("/account/orders");
  revalidatePath(`/account/orders/${orderId}`);
  return { ok: true, message: "Order cancelled" };
}
