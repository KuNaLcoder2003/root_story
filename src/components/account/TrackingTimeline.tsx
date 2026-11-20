import { STATUS_LABEL, TRACKING_STEPS, trackingProgress } from "@/lib/order-status";
import type { OrderEvent, OrderStatus } from "@/lib/types";

const Tick = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

/** Placed → Packed → Shipped → Out for delivery → Delivered, plus the event log */
export function TrackingTimeline({
  status,
  events,
  courier,
  trackingNumber,
  trackingUrl,
}: {
  status: OrderStatus;
  events: OrderEvent[];
  courier?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
}) {
  const at = trackingProgress(status);
  const offTrack = at === -1;
  return (
    <div>
      {!offTrack && (
        <ol className="rs-timeline" aria-label="Delivery progress">
          {TRACKING_STEPS.map((s, i) => {
            const cls = i < at ? "is-done" : i === at ? "is-current" : "";
            return (
              <li key={s} className={cls} aria-current={i === at ? "step" : undefined}>
                <span className="rs-timeline-dot">{i <= at && <Tick />}</span>
                {s === "paid" ? "Confirmed" : STATUS_LABEL[s]}
              </li>
            );
          })}
        </ol>
      )}
      {(courier || trackingNumber) && (
        <p style={{ margin: "18px 0 0", fontWeight: 700 }}>
          {courier ? `${courier}: ` : "Tracking number: "}
          {trackingUrl ? (
            <a href={trackingUrl} target="_blank" rel="noreferrer" style={{ color: "var(--accent)" }}>
              {trackingNumber ?? "Track with courier"}
            </a>
          ) : (
            trackingNumber
          )}
        </p>
      )}
      {events.length > 0 && (
        <ol className="rs-events" aria-label="Order history">
          {[...events].reverse().map((e, i) => (
            <li key={i}>
              <time dateTime={e.createdAt}>{fmt(e.createdAt)}</time>
              <strong>{STATUS_LABEL[e.status]}</strong>
              {e.note && <span>{e.note}</span>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
