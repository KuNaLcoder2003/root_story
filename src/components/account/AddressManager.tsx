"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { deleteAddressAction, setDefaultAddressAction } from "@/app/(shop)/account/actions";
import { AddressForm, AddressText } from "./AddressForm";
import { Alert, EmptyState } from "@/components/ui";
import { EASE } from "@/components/landing/motion";
import type { Address } from "@/lib/types";

export function AddressManager({ addresses, defaults }: { addresses: Address[]; defaults: { fullName: string; phone: string | null } }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | "new" | null>(addresses.length ? null : "new");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ error?: string }>) =>
    start(async () => {
      setError("");
      const r = await fn();
      if (r.error) setError(r.error);
      router.refresh();
    });

  const done = () => {
    setEditing(null);
    router.refresh();
  };

  return (
    <div className="rs-form" style={{ gap: 20 }}>
      {error && <Alert tone="error">{error}</Alert>}
      {addresses.length === 0 && editing !== "new" && <EmptyState title="No saved addresses" />}

      <div className="rs-address-grid">
        <AnimatePresence initial={false}>
          {addresses.map((a) =>
            editing === a.id ? null : (
              <motion.div key={a.id} layout className="rs-address-tile" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.35, ease: EASE }}>
                <span className="rs-address-head">
                  <strong>{a.label}</strong>
                  {a.isDefault && <span className="rs-badge rs-badge-good">Default</span>}
                </span>
                <AddressText a={a} />
                <div className="rs-form-actions">
                  <button type="button" className="rs-text-btn" onClick={() => setEditing(a.id)} disabled={pending}>
                    Edit
                  </button>
                  {!a.isDefault && (
                    <button type="button" className="rs-text-btn" onClick={() => run(() => setDefaultAddressAction(a.id))} disabled={pending}>
                      Make default
                    </button>
                  )}
                  <button
                    type="button"
                    className="rs-text-btn"
                    onClick={() => window.confirm(`Delete the ${a.label} address?`) && run(() => deleteAddressAction(a.id))}
                    disabled={pending}
                  >
                    Delete
                  </button>
                </div>
              </motion.div>
            ),
          )}
        </AnimatePresence>
      </div>

      {editing && editing !== "new" && (
        <section className="rs-sheet">
          <h2>Edit address</h2>
          <AddressForm address={addresses.find((a) => a.id === editing)} onSaved={done} onCancel={() => setEditing(null)} />
        </section>
      )}

      {editing === "new" ? (
        <section className="rs-sheet">
          <h2>New address</h2>
          <AddressForm defaults={defaults} onSaved={done} onCancel={addresses.length ? () => setEditing(null) : undefined} />
        </section>
      ) : (
        !editing && (
          <div>
            <button type="button" className="rs-btn" onClick={() => setEditing("new")}>
              ADD AN ADDRESS
            </button>
          </div>
        )
      )}
    </div>
  );
}
