"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  forgotPasswordAction,
  magicLinkAction,
  resetPasswordAction,
  signInAction,
  signUpAction,
  type AuthState,
} from "@/app/(shop)/(auth)/actions";
import { Alert, Checkbox, SubmitButton, TextField } from "@/components/ui";
import { EASE } from "@/components/landing/motion";

function Messages({ state }: { state: AuthState }) {
  return (
    <AnimatePresence>
      {(state.error || state.message) && (
        <motion.div key={state.error ?? state.message} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease: EASE }}>
          <Alert tone={state.error ? "error" : "ok"}>{state.error ?? state.message}</Alert>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function LoginForm({ next, disabled }: { next: string; disabled?: boolean }) {
  const [mode, setMode] = useState<"password" | "link">("password");
  const [pwState, pwAction] = useActionState<AuthState, FormData>(signInAction, {});
  const [linkState, linkAction] = useActionState<AuthState, FormData>(magicLinkAction, {});
  const state = mode === "password" ? pwState : linkState;
  const e = state.fieldErrors ?? {};

  return (
    <>
      <Messages state={state} />
      <form action={mode === "password" ? pwAction : linkAction} className="rs-form" noValidate style={{ marginTop: state.error || state.message ? 16 : 0 }}>
        <input type="hidden" name="next" value={next} />
        <fieldset disabled={disabled} style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 18 }}>
          <TextField label="Email" name="email" type="email" autoComplete="email" defaultValue={state.email} error={e.email} required />
          {mode === "password" && (
            <div className="rs-field">
              <div className="rs-password-row">
                <label htmlFor="f-password">Password</label>
                <Link href="/forgot-password">Forgot password?</Link>
              </div>
              <input id="f-password" name="password" type="password" className="rs-input" autoComplete="current-password" aria-invalid={Boolean(e.password)} required />
              {e.password && <p className="rs-field-error">{e.password}</p>}
            </div>
          )}
          <SubmitButton pendingLabel={mode === "password" ? "LOGGING IN…" : "SENDING…"}>{mode === "password" ? "LOG IN" : "EMAIL ME A LINK"}</SubmitButton>
        </fieldset>
      </form>
      <p className="rs-divider" style={{ margin: "20px 0" }}>
        or
      </p>
      <button type="button" className="rs-btn rs-btn-quiet" style={{ width: "100%" }} onClick={() => setMode(mode === "password" ? "link" : "password")} disabled={disabled}>
        {mode === "password" ? "EMAIL ME A SIGN-IN LINK INSTEAD" : "USE MY PASSWORD"}
      </button>
    </>
  );
}

export function SignupForm({ next, disabled }: { next: string; disabled?: boolean }) {
  const [state, action] = useActionState<AuthState, FormData>(signUpAction, {});
  const e = state.fieldErrors ?? {};
  if (state.message) return <Alert tone="ok">{state.message} Open it on this device to finish signing up.</Alert>;
  return (
    <>
      <Messages state={state} />
      <form action={action} className="rs-form" noValidate style={{ marginTop: state.error ? 16 : 0 }}>
        <input type="hidden" name="next" value={next} />
        <fieldset disabled={disabled} style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 18 }}>
          <TextField label="Your name" name="fullName" autoComplete="name" error={e.fullName} required />
          <TextField label="Email" name="email" type="email" autoComplete="email" defaultValue={state.email} error={e.email} required />
          <TextField label="Password" name="password" type="password" autoComplete="new-password" error={e.password} hint="At least 8 characters, with a letter and a number" required />
          <div>
            <Checkbox name="terms" label="I agree to the terms and privacy policy" />
            {e.terms && <p className="rs-field-error">{e.terms}</p>}
          </div>
          <SubmitButton pendingLabel="CREATING ACCOUNT…">CREATE ACCOUNT</SubmitButton>
        </fieldset>
      </form>
    </>
  );
}

export function ForgotPasswordForm({ disabled }: { disabled?: boolean }) {
  const [state, action] = useActionState<AuthState, FormData>(forgotPasswordAction, {});
  if (state.message) return <Alert tone="ok">{state.message}</Alert>;
  return (
    <>
      <Messages state={state} />
      <form action={action} className="rs-form" noValidate>
        <fieldset disabled={disabled} style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 18 }}>
          <TextField label="Email" name="email" type="email" autoComplete="email" defaultValue={state.email} error={state.fieldErrors?.email} required />
          <SubmitButton pendingLabel="SENDING…">SEND RESET LINK</SubmitButton>
        </fieldset>
      </form>
    </>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState<AuthState, FormData>(resetPasswordAction, {});
  const e = state.fieldErrors ?? {};
  return (
    <>
      <Messages state={state} />
      <form action={action} className="rs-form" noValidate>
        <TextField label="New password" name="password" type="password" autoComplete="new-password" error={e.password} hint="At least 8 characters, with a letter and a number" required />
        <TextField label="Type it again" name="confirm" type="password" autoComplete="new-password" error={e.confirm} required />
        <SubmitButton pendingLabel="SAVING…">SAVE NEW PASSWORD</SubmitButton>
      </form>
    </>
  );
}
