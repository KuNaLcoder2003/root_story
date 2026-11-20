import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TrackingTimeline } from "@/components/account/TrackingTimeline";
import { StatusBadge } from "@/components/ui";

describe("TrackingTimeline", () => {
  it("marks completed steps and the current one", () => {
    render(<TrackingTimeline status="shipped" events={[]} courier="Delhivery" trackingNumber="DLV123" trackingUrl="https://track.example/DLV123" />);
    const steps = screen.getAllByRole("listitem");
    expect(steps.map((s) => s.className)).toEqual(["is-done", "is-done", "is-current", "", ""]);
    expect(steps[2]).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("link", { name: "DLV123" })).toHaveAttribute("href", "https://track.example/DLV123");
  });

  it("hides the journey for cancelled orders but keeps the history", () => {
    render(
      <TrackingTimeline
        status="cancelled"
        events={[
          { status: "pending_payment", note: "Order placed", createdAt: "2026-11-01T10:00:00Z" },
          { status: "cancelled", note: "Cancelled by customer", createdAt: "2026-11-01T11:00:00Z" },
        ]}
      />,
    );
    expect(screen.queryByLabelText("Delivery progress")).not.toBeInTheDocument();
    const history = screen.getByLabelText("Order history");
    expect(history.firstElementChild).toHaveTextContent("Cancelled by customer"); // newest first
  });

  it("labels statuses in plain words", () => {
    render(<StatusBadge status="pending_payment" />);
    expect(screen.getByText("Awaiting payment")).toBeInTheDocument();
  });
});
