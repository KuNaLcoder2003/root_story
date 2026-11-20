import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/AuthCard";
import { ResetPasswordForm } from "@/components/auth/AuthForms";
import { Alert } from "@/components/ui";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Set a new password" };

export default async function ResetPasswordPage() {
  const user = await getSessionUser();
  return (
    <AuthCard lines={["New", "password"]} lead={user ? `For ${user.email}` : undefined}>
      {user ? (
        <ResetPasswordForm />
      ) : (
        <Alert tone="warn">
          This reset link has expired or was already used. <Link href="/forgot-password">Ask for a new one</Link>.
        </Alert>
      )}
    </AuthCard>
  );
}
