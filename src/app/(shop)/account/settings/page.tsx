import type { Metadata } from "next";
import { EmailForm, PasswordForm, ProfileForm } from "@/components/account/SettingsForms";
import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/data/account";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser("/account/settings");
  const profile = await getProfile(user.id);
  return (
    <div className="rs-page-narrow" style={{ maxWidth: 820 }}>
      <section className="rs-sheet">
        <h2>Your details</h2>
        <ProfileForm profile={profile} />
      </section>
      <section className="rs-sheet">
        <h2>Email</h2>
        <EmailForm email={user.email} />
      </section>
      <section className="rs-sheet">
        <h2>Password</h2>
        <PasswordForm />
      </section>
      <section className="rs-sheet">
        <h2>Your data</h2>
        <p style={{ margin: 0, color: "var(--ink-soft)" }}>
          To delete your account and personal data, email support@therootstory.in from {user.email}. Invoices are kept for as long as tax law
          requires.
        </p>
      </section>
    </div>
  );
}
