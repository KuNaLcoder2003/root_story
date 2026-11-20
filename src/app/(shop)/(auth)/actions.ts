"use server";

import { redirect } from "next/navigation";
import { getPublicEnv, isSupabaseConfigured } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";
import { emailSchema, fieldErrors, passwordSchema, signInSchema, signUpSchema } from "@/lib/validation";

export interface AuthState {
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
  email?: string;
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "");
const NOT_READY: AuthState = { error: "Accounts switch on once Supabase is connected (see .env.local)." };

function callbackUrl(next: string) {
  return `${getPublicEnv().siteUrl}/auth/callback?next=${encodeURIComponent(next)}`;
}

function friendly(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "Wrong email or password.";
  if (m.includes("email not confirmed")) return "Please confirm your email first. Check your inbox for the link.";
  if (m.includes("already registered") || m.includes("already been registered")) return "An account with this email already exists. Try logging in.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many attempts. Please wait a minute and try again.";
  if (m.includes("weak") || m.includes("pwned")) return "That password is too easy to guess. Try a longer one.";
  if (m.includes("fetch failed") || m.includes("network") || m.includes("invalid api key")) {
    return "We can't reach the sign-in service right now. Please try again in a minute.";
  }
  return message;
}

export async function signInAction(_prev: AuthState, fd: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_READY;
  const email = str(fd, "email");
  const parsed = signInSchema.safeParse({ email, password: str(fd, "password") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), email };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: friendly(error.message), email };
  redirect(safeNextPath(str(fd, "next"), "/account"));
}

export async function magicLinkAction(_prev: AuthState, fd: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_READY;
  const parsed = emailSchema.safeParse(str(fd, "email"));
  if (!parsed.success) return { fieldErrors: { email: parsed.error.issues[0].message }, email: str(fd, "email") };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: { emailRedirectTo: callbackUrl(safeNextPath(str(fd, "next"), "/account")) },
  });
  if (error) return { error: friendly(error.message), email: parsed.data };
  return { message: `We've emailed a sign-in link to ${parsed.data}. It works once and expires in an hour.`, email: parsed.data };
}

export async function signUpAction(_prev: AuthState, fd: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_READY;
  const email = str(fd, "email");
  const parsed = signUpSchema.safeParse({ fullName: str(fd, "fullName"), email, password: str(fd, "password") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), email };
  if (fd.get("terms") !== "on") return { fieldErrors: { terms: "Please accept to continue" }, email };

  const next = safeNextPath(str(fd, "next"), "/account");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { emailRedirectTo: callbackUrl(next), data: { full_name: parsed.data.fullName } },
  });
  if (error) return { error: friendly(error.message), email };
  if (data.session) redirect(next); // email confirmation is turned off in Supabase
  return { message: `Almost done. We've sent a confirmation link to ${parsed.data.email}.`, email };
}

export async function forgotPasswordAction(_prev: AuthState, fd: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_READY;
  const parsed = emailSchema.safeParse(str(fd, "email"));
  if (!parsed.success) return { fieldErrors: { email: parsed.error.issues[0].message }, email: str(fd, "email") };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data, { redirectTo: callbackUrl("/reset-password") });
  // Same answer whether or not the account exists
  return { message: `If ${parsed.data} has an account, a reset link is on its way.`, email: parsed.data };
}

export async function resetPasswordAction(_prev: AuthState, fd: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_READY;
  const password = str(fd, "password");
  const parsed = passwordSchema.safeParse(password);
  if (!parsed.success) return { fieldErrors: { password: parsed.error.issues[0].message } };
  if (password !== str(fd, "confirm")) return { fieldErrors: { confirm: "The passwords don't match" } };
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "This reset link has expired. Ask for a new one." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: friendly(error.message) };
  redirect("/account?notice=password-updated");
}
