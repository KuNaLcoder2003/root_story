"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelOrderAction } from "@/app/(shop)/account/actions";
import { Alert } from "@/components/ui";
import { payWithRazorpay, type PaymentParams } from "@/lib/razorpay-client";
import { formatRupees } from "@/lib/money";

/** Pay again or cancel an order that wasn't paid */
export function OrderActions({ orderId, totalPaise, phone }: { orderId: string; totalPaise: number; phone?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ tone: "error" | "warn" | "ok"; text: string } | null>(null);

  const pay = async () => {
    setMsg(null);
    setBusy(true);
    try {
      const res = await fetch("/api/checkout/pay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setMsg({ tone: "error", text: data.error ?? "Couldn't open the payment." });
      const outcome = await payWithRazorpay({ ...(data as PaymentParams), phone });
      if (outcome.kind === "paid") {
        router.replace(`/account/orders/${orderId}?placed=1`);
        router.refresh();
      } else if (outcome.kind === "failed") setMsg({ tone: "error", text: outcome.message });
      else setMsg({ tone: "warn", text: "Payment not finished. You can try again any time." });
    } catch (e) {
      setMsg({ tone: "error", text: e instanceof Error ? e.message : "Something went wrong." });
    } finally {
      setBusy(false);
    }
  };

  const cancel = () => {
    if (!window.confirm("Cancel this order? You haven't been charged for it.")) return;
    startTransition(async () => {
      const r = await cancelOrderAction(orderId);
      setMsg(r.error ? { tone: "error", text: r.error } : { tone: "ok", text: "Order cancelled." });
      router.refresh();
    });
  };

  return (
    <div className="rs-form" style={{ gap: 12 }}>
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      <div className="rs-form-actions">
        <button type="button" className="rs-btn" onClick={pay} disabled={busy || pending}>
          {busy ? "OPENING PAYMENT…" : `PAY ${formatRupees(totalPaise)}`}
        </button>
        <button type="button" className="rs-btn rs-btn-danger" onClick={cancel} disabled={busy || pending}>
          {pending ? "CANCELLING…" : "CANCEL ORDER"}
        </button>
      </div>
    </div>
  );
}
