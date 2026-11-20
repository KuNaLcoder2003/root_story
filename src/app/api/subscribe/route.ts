import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { isSameOrigin, jsonError } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/;

/** "Get the next flavour first" sign-up: a phone number or an email */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError("Forbidden", 403);
  const parsed = z.object({ contact: z.string().trim().min(5).max(120) }).safeParse(await req.json().catch(() => null));
  const raw = parsed.success ? parsed.data.contact : "";
  const contact = EMAIL.test(raw) ? raw.toLowerCase() : PHONE.test(raw) ? raw.replace(/\D/g, "").slice(-10) : null;
  if (!contact) return jsonError("Enter a 10-digit mobile number or an email address.", 400);
  if (!isSupabaseConfigured()) return jsonError("Sign-ups open once the shop is connected.", 503);

  const user = await getSessionUser();
  const supabase = await createClient();
  const { error } = await supabase.from("drop_subscribers").insert({ contact, user_id: user?.id ?? null });
  if (error && error.code !== "23505") {
    console.error("subscribe:", error.message);
    return jsonError("Couldn't sign you up right now. Please try again.", 500);
  }
  return NextResponse.json({ ok: true });
}
