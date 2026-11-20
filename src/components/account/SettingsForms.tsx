"use client";

import { useActionState } from "react";
import { changeEmailAction, changePasswordAction, updateProfileAction, type FormState } from "@/app/(shop)/account/actions";
import { Alert, Checkbox, SubmitButton, TextField } from "@/components/ui";

function Result({ state }: { state: FormState }) {
  if (state.error) return <Alert tone="error">{state.error}</Alert>;
  if (state.ok && state.message) return <Alert tone="ok">{state.message}</Alert>;
  return null;
}

export function ProfileForm({ profile }: { profile: { fullName: string; phone: string | null; marketingOptIn: boolean } }) {
  const [state, action] = useActionState<FormState, FormData>(updateProfileAction, {});
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="rs-form" noValidate>
      <Result state={state} />
      <div className="rs-form-row">
        <TextField label="Your name" name="fullName" autoComplete="name" defaultValue={profile.fullName} error={e.fullName} required />
        <TextField label="Mobile number (optional)" name="phone" type="tel" autoComplete="tel-national" defaultValue={profile.phone ?? ""} error={e.phone} />
      </div>
      <Checkbox name="marketingOptIn" defaultChecked={profile.marketingOptIn} label="Tell me about new flavours and batch drops (at most twice a month)" />
      <div className="rs-form-actions">
        <SubmitButton>SAVE DETAILS</SubmitButton>
      </div>
    </form>
  );
}

export function EmailForm({ email }: { email: string }) {
  const [state, action] = useActionState<FormState, FormData>(changeEmailAction, {});
  return (
    <form action={action} className="rs-form" noValidate>
      <Result state={state} />
      <TextField label="Email" name="email" type="email" autoComplete="email" defaultValue={email} error={state.fieldErrors?.email} hint="We'll send a confirmation link before changing it" />
      <div className="rs-form-actions">
        <SubmitButton pendingLabel="SENDING…" className="rs-btn rs-btn-ink">
          CHANGE EMAIL
        </SubmitButton>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState<FormState, FormData>(changePasswordAction, {});
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="rs-form" noValidate key={state.ok ? "done" : "form"}>
      <Result state={state} />
      <div className="rs-form-row">
        <TextField label="New password" name="password" type="password" autoComplete="new-password" error={e.password} hint="At least 8 characters, with a letter and a number" />
        <TextField label="Type it again" name="confirm" type="password" autoComplete="new-password" error={e.confirm} />
      </div>
      <div className="rs-form-actions">
        <SubmitButton className="rs-btn rs-btn-ink">CHANGE PASSWORD</SubmitButton>
      </div>
    </form>
  );
}
