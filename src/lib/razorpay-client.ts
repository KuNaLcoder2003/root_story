/* Loads Razorpay Checkout in the browser and wraps it in a promise. */

export interface PaymentParams {
  orderId: string;
  orderNumber: string;
  razorpayOrderId: string;
  amountPaise: number;
  currency: "INR";
  keyId: string;
  email: string;
  name: string;
  phone?: string;
}

export type PaymentOutcome =
  | { kind: "paid"; orderId: string; orderNumber: string }
  | { kind: "dismissed" }
  | { kind: "failed"; message: string };

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open(): void;
  on(event: "payment.failed", cb: (r: { error?: { description?: string } }) => void): void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let scriptPromise: Promise<void> | null = null;

export function loadRazorpay(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("No window"));
  if (window.Razorpay) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error("Couldn't load the payment window. Check your connection and try again."));
    };
    document.body.appendChild(s);
  });
  return scriptPromise;
}

/** Opens Razorpay, then confirms the payment with our server */
export async function payWithRazorpay(p: PaymentParams): Promise<PaymentOutcome> {
  await loadRazorpay();
  const Razorpay = window.Razorpay;
  if (!Razorpay) return { kind: "failed", message: "Payment window unavailable" };

  return new Promise<PaymentOutcome>((resolve) => {
    let settled = false;
    const done = (o: PaymentOutcome) => {
      if (!settled) {
        settled = true;
        resolve(o);
      }
    };

    const rzp = new Razorpay({
      key: p.keyId,
      amount: p.amountPaise,
      currency: p.currency,
      order_id: p.razorpayOrderId,
      name: "The Root Story",
      description: `Order ${p.orderNumber}`,
      image: `${window.location.origin}/favicon.svg`,
      prefill: { name: p.name, email: p.email, contact: p.phone ?? "" },
      notes: { order_number: p.orderNumber },
      theme: { color: "#b8406a" },
      modal: { ondismiss: () => done({ kind: "dismissed" }), confirm_close: true },
      handler: async (r: RazorpayResponse) => {
        try {
          const res = await fetch("/api/checkout/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(r),
          });
          const data = (await res.json().catch(() => ({}))) as { orderId?: string; orderNumber?: string; error?: string };
          if (res.ok && data.orderId) done({ kind: "paid", orderId: data.orderId, orderNumber: data.orderNumber ?? p.orderNumber });
          // Money may have moved: send them to the order, where the webhook will settle it
          else done({ kind: "paid", orderId: p.orderId, orderNumber: p.orderNumber });
        } catch {
          done({ kind: "paid", orderId: p.orderId, orderNumber: p.orderNumber });
        }
      },
    });
    rzp.on("payment.failed", (r) => done({ kind: "failed", message: r.error?.description || "The payment didn't go through." }));
    rzp.open();
  });
}
