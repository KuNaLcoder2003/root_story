"use client";

import { useActionState, useEffect } from "react";
import { saveAddressAction, type FormState } from "@/app/(shop)/account/actions";
import { Alert, Checkbox, SelectField, SubmitButton, TextField } from "@/components/ui";
import { INDIAN_STATES } from "@/lib/indian-states";
import type { Address } from "@/lib/types";

const STATE_OPTIONS = [{ value: "", label: "Choose a state" }, ...INDIAN_STATES.map((s) => ({ value: s, label: s }))];

export function AddressForm({
  address,
  defaults,
  onSaved,
  onCancel,
  submitLabel = "SAVE ADDRESS",
}: {
  address?: Address;
  defaults?: { fullName?: string; phone?: string | null };
  onSaved?: (id: string) => void;
  onCancel?: () => void;
  submitLabel?: string;
}) {
  const [state, action] = useActionState<FormState, FormData>(saveAddressAction, {});
  const e = state.fieldErrors ?? {};

  useEffect(() => {
    if (state.ok && state.id) onSaved?.(state.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form action={action} className="rs-form" noValidate>
      {address && <input type="hidden" name="id" value={address.id} />}
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <div className="rs-form-row">
        <TextField label="Full name" name="fullName" autoComplete="name" defaultValue={address?.fullName ?? defaults?.fullName ?? ""} error={e.fullName} required />
        <TextField
          label="Mobile number"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="98xxxxxx01"
          defaultValue={address?.phone ?? defaults?.phone ?? ""}
          error={e.phone}
          hint="For delivery updates from the courier"
          required
        />
      </div>
      <TextField label="House, building and street" name="line1" autoComplete="address-line1" defaultValue={address?.line1} error={e.line1} required />
      <div className="rs-form-row">
        <TextField label="Area or locality (optional)" name="line2" autoComplete="address-line2" defaultValue={address?.line2 ?? ""} error={e.line2} />
        <TextField label="Landmark (optional)" name="landmark" defaultValue={address?.landmark ?? ""} error={e.landmark} />
      </div>
      <div className="rs-form-row-3">
        <TextField label="Pincode" name="pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} defaultValue={address?.pincode} error={e.pincode} required />
        <TextField label="City" name="city" autoComplete="address-level2" defaultValue={address?.city} error={e.city} required />
        <SelectField label="State" name="state" autoComplete="address-level1" options={STATE_OPTIONS} defaultValue={address?.state ?? ""} error={e.state} required />
      </div>
      <div className="rs-form-row">
        <TextField label="Save as" name="label" defaultValue={address?.label ?? "Home"} error={e.label} hint="Home, Work, Hostel…" />
        <div className="rs-field" style={{ alignSelf: "center" }}>
          <Checkbox name="isDefault" label="Make this my default address" defaultChecked={address?.isDefault ?? false} />
        </div>
      </div>
      <div className="rs-form-actions">
        <SubmitButton pendingLabel="SAVING…">{submitLabel}</SubmitButton>
        {onCancel && (
          <button type="button" className="rs-btn rs-btn-quiet" onClick={onCancel}>
            CANCEL
          </button>
        )}
      </div>
    </form>
  );
}

export function AddressText({ a }: { a: Pick<Address, "fullName" | "phone" | "line1" | "line2" | "landmark" | "city" | "state" | "pincode"> }) {
  return (
    <span className="rs-address-body">
      <strong>{a.fullName}</strong>, {a.phone}
      <br />
      {a.line1}
      {a.line2 ? `, ${a.line2}` : ""}
      {a.landmark ? ` (near ${a.landmark})` : ""}
      <br />
      {a.city}, {a.state} {a.pincode}
    </span>
  );
}
