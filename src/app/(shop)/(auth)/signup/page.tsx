import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/AuthCard";
import { SignupForm } from "@/components/auth/AuthForms";
import { getSessionUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNextPath((await searchParams).next, "/account");
  if (await getSessionUser()) redirect(next);
  return (
    <AuthCard
      lines={["Join the", "gang"]}
      lead="Track orders, save addresses and get early access to new batches."
      foot={
        <>
          Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`}>Log in</Link>
        </>
      }
    >
      <SignupForm next={next} disabled={!isSupabaseConfigured()} />
    </AuthCard>
  );
}
