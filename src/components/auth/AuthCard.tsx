import type { ReactNode } from "react";
import { Alert } from "@/components/ui";
import { isSupabaseConfigured } from "@/lib/env";

export function AuthCard({ lines, lead, children, foot }: { lines: [string, string]; lead?: string; children: ReactNode; foot?: ReactNode }) {
  return (
    <div className="rs-auth">
      <div className="rs-auth-card">
        <h1 className="rs-h2">
          <span className="rs-h-line">{lines[0]}</span>
          <span className="rs-h-line rs-accent">{lines[1]}</span>
        </h1>
        {lead && <p className="rs-lead">{lead}</p>}
        {!isSupabaseConfigured() && (
          <div style={{ marginBottom: 18 }}>
            <Alert tone="warn">Demo mode: accounts switch on once Supabase keys are in .env.local.</Alert>
          </div>
        )}
        {children}
        {foot && <p className="rs-auth-foot">{foot}</p>}
      </div>
    </div>
  );
}
