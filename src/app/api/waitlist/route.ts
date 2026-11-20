import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { isSameOrigin, jsonError } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";
import { waitlistSchema } from "@/lib/validation";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError("Forbidden", 403);
  if (!isSupabaseConfigured()) return jsonError("The waitlist opens once the shop is connected", 503);
  const parsed = waitlistSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid email", 400);

  const user = await getSessionUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("waitlist_entries")
    .insert({ product_id: parsed.data.productId, email: parsed.data.email, user_id: user?.id ?? null });

  if (error && error.code !== "23505") {
    if (error.code === "42501") return jsonError("This product isn't taking waitlist signups", 409);
    console.error("waitlist:", error.message);
    return jsonError("Couldn't add you right now. Please try again.", 500);
  }
  return NextResponse.json({ ok: true, alreadyJoined: error?.code === "23505" });
}
