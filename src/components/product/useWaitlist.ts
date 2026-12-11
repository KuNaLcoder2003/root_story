"use client";

import { useState, type FormEvent } from "react";

export type WaitlistState = "idle" | "busy" | "done" | "already";

/** Email sign-up for a Coming soon product, shared by the product page and the home page section */
export function useWaitlist(productId: string, initialEmail = "") {
  const [email, setEmail] = useState(initialEmail);
  const [state, setState] = useState<WaitlistState>("idle");
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setState("busy");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, email }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; alreadyJoined?: boolean };
      if (!res.ok) {
        setError(data.error ?? "Couldn't add you right now.");
        setState("idle");
        return;
      }
      setState(data.alreadyJoined ? "already" : "done");
    } catch {
      setError("You seem to be offline. Please try again.");
      setState("idle");
    }
  };

  return { email, setEmail, state, error, submit };
}
