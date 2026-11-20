import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/AuthCard";
import { ForgotPasswordForm } from "@/components/auth/AuthForms";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      lines={["Forgot your", "password?"]}
      lead="Enter your email and we'll send you a link to set a new one."
      foot={<Link href="/login">Back to log in</Link>}
    >
      <ForgotPasswordForm disabled={!isSupabaseConfigured()} />
    </AuthCard>
  );
}
