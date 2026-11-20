"use server";

import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { OrderEvent, OrderStatus } from "@/lib/types";
import { trackSchema } from "@/lib/validation";

export interface TrackState {
  error?: string;
  result?: {
    orderNumber: string;
    status: OrderStatus;
    createdAt: string;
    city: string | null;
    courier: string | null;
    trackingNumber: string | null;
    trackingUrl: string | null;
    events: OrderEvent[];
  };
  values?: { orderNumber: string; email: string };
}

export async function trackOrderAction(_prev: TrackState, fd: FormData): Promise<TrackState> {
  const values = { orderNumber: String(fd.get("orderNumber") ?? ""), email: String(fd.get("email") ?? "") };
  if (!isSupabaseConfigured()) return { error: "Tracking switches on once the shop is connected.", values };
  const parsed = trackSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("track_order", { p_order_number: parsed.data.orderNumber, p_email: parsed.data.email });
  if (error) return { error: "Couldn't look that up right now. Please try again.", values };
  if (!data) return { error: "We couldn't find an order with that number and email. Check both and try again.", values };

  const d = data as {
    order_number: string; status: OrderStatus; created_at: string; city: string | null; courier: string | null;
    tracking_number: string | null; tracking_url: string | null; events: { status: OrderStatus; note: string | null; created_at: string }[];
  };
  return {
    values,
    result: {
      orderNumber: d.order_number,
      status: d.status,
      createdAt: d.created_at,
      city: d.city,
      courier: d.courier,
      trackingNumber: d.tracking_number,
      trackingUrl: d.tracking_url,
      events: (d.events ?? []).map((e) => ({ status: e.status, note: e.note, createdAt: e.created_at })),
    },
  };
}
