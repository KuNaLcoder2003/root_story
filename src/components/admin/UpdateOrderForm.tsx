"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setAttentionAction, updateOrderStatusAction, type ActionResult } from "@/app/admin/actions";
import { Alert, SelectField, SubmitButton, TextArea, TextField } from "@/components/ui";
import { STATUS_LABEL } from "@/lib/order-status";
import type { OrderStatus } from "@/lib/types";

export function UpdateOrderForm({
  order,
  next,
}: {
  order: { id: string; courier: string | null; trackingNumber: string | null; trackingUrl: string | null };
  next: OrderStatus[];
}) {
  const [state, action] = useActionState<ActionResult, FormData>(updateOrderStatusAction, {});
  const [status, setStatus] = useState<OrderStatus>(next[0]);
  const e = state.fieldErrors ?? {};
  const shipping = status === "shipped" || status === "out_for_delivery";

  return (
    <form action={action} className="rs-form" noValidate>
      <input type="hidden" name="orderId" value={order.id} />
      {state.error && <Alert tone="error">{state.error}</Alert>}
      {state.ok && <Alert tone="ok">{state.message}</Alert>}
      <SelectField
        label="Move to"
        name="status"
        value={status}
        onChange={(ev) => setStatus(ev.target.value as OrderStatus)}
        options={next.map((s) => ({ value: s, label: STATUS_LABEL[s] }))}
      />
      {shipping && (
        <>
          <TextField label="Courier" name="courier" defaultValue={order.courier ?? ""} placeholder="Delhivery, Shiprocket, India Post…" error={e.courier} />
          <TextField label="Tracking number (AWB)" name="trackingNumber" defaultValue={order.trackingNumber ?? ""} error={e.trackingNumber} />
          <TextField label="Tracking link (optional)" name="trackingUrl" type="url" defaultValue={order.trackingUrl ?? ""} placeholder="https://" error={e.trackingUrl} />
        </>
      )}
      <TextArea label="Note for the customer (optional)" name="note" rows={2} placeholder="Shows on their tracking page" error={e.note} />
      {(status === "cancelled" || status === "refunded") && (
        <Alert tone="warn">Cancelling a paid order doesn&apos;t refund it. Refund in the Razorpay dashboard first.</Alert>
      )}
      <SubmitButton pendingLabel="UPDATING…">UPDATE ORDER</SubmitButton>
    </form>
  );
}

export function AttentionToggle({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="rs-text-btn"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await setAttentionAction(orderId, false);
          router.refresh();
        })
      }
    >
      {pending ? "Saving…" : "Mark as checked"}
    </button>
  );
}
