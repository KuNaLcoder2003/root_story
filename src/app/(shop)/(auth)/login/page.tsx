import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/AuthCard";
import { LoginForm } from "@/components/auth/AuthForms";
import { Alert } from "@/components/ui";
import { getSessionUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNextPath(sp.next, "/account");
  if (await getSessionUser()) redirect(next);
  return (
    <AuthCard
      lines={["Welcome", "back"]}
      lead={next === "/checkout" ? "Log in to finish your order. Your jhola is saved." : "Log in to see your orders, addresses and invoices."}
      foot={
        <>
          New here? <Link href={`/signup?next=${encodeURIComponent(next)}`}>Create an account</Link>
        </>
      }
    >
      {sp.error && (
        <div style={{ marginBottom: 16 }}>
          <Alert tone="error">That link has expired or was already used. Try again below.</Alert>
        </div>
      )}
      <LoginForm next={next} disabled={!isSupabaseConfigured()} />
    </AuthCard>
  );
}
