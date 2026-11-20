import type { ReactNode } from "react";
import { AccountNav } from "@/components/account/AccountNav";
import { PageHead } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { redirect } from "next/navigation";

export default async function AccountLayout({ children }: { children: ReactNode }) {
  if (!isSupabaseConfigured()) redirect("/login");
  const user = await requireUser("/account");
  const first = (user.fullName || user.email).split(/[\s@]/)[0];
  return (
    <div className="rs-page">
      <PageHead lines={["Namaste,", `${first}`]} lead={user.email}>
        <form action="/auth/signout" method="post" className="rs-no-print">
          <button type="submit" className="rs-btn rs-btn-quiet">
            LOG OUT
          </button>
        </form>
      </PageHead>
      <div className="rs-no-print">
        <AccountNav />
      </div>
      {children}
    </div>
  );
}
