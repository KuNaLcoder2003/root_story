"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { launchProductAction, markWaitlistNotifiedAction } from "@/app/admin/actions";

export function WaitlistActions({ productId, waiting, total }: { productId: string; waiting: number; total: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");

  const run = (fn: () => Promise<{ error?: string; message?: string }>) =>
    start(async () => {
      const r = await fn();
      setMsg(r.error ?? r.message ?? "");
      router.refresh();
    });

  return (
    <div className="rs-form-actions">
      {msg && <span style={{ fontWeight: 700, fontSize: 14 }}>{msg}</span>}
      {total > 0 && (
        <a href={`/admin/export?type=waitlist&product=${productId}`} className="rs-btn rs-btn-quiet rs-btn-sm">
          EXPORT CSV
        </a>
      )}
      {waiting > 0 && (
        <button type="button" className="rs-btn rs-btn-quiet rs-btn-sm" disabled={pending} onClick={() => run(() => markWaitlistNotifiedAction(productId))}>
          MARK {waiting} AS TOLD
        </button>
      )}
      <button
        type="button"
        className="rs-btn rs-btn-sm"
        disabled={pending}
        onClick={() => window.confirm("Put this product on sale now?") && run(() => launchProductAction(productId))}
      >
        {pending ? "WORKING…" : "LAUNCH"}
      </button>
    </div>
  );
}
