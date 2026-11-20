import { NextResponse } from "next/server";
import { z } from "zod";
import { getShopProducts } from "@/lib/data/catalog";
import { jsonError } from "@/lib/http";

/** Current price, stock and status for the products in a jhola */
export async function POST(req: Request) {
  const parsed = z.object({ ids: z.array(z.string().max(80)).max(50) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid request", 400);
  const wanted = new Set(parsed.data.ids);
  const products = (await getShopProducts()).filter((p) => wanted.has(p.id));
  return NextResponse.json({ products });
}
