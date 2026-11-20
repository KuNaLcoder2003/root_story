import { NextResponse } from "next/server";

export function jsonError(message: string, status: number, details?: string[]) {
  return NextResponse.json({ error: message, ...(details ? { details } : {}) }, { status });
}

/** Reject cross-site POSTs to our JSON APIs (defence in depth on top of SameSite cookies) */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // same-origin fetches from older browsers, server-to-server
  try {
    return new URL(origin).host === new URL(req.url).host || new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}
