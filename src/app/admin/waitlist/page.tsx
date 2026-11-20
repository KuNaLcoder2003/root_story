import Link from "next/link";
import { WaitlistActions } from "@/components/admin/WaitlistActions";
import { EmptyState, PageHead } from "@/components/ui";
import { getWaitlist } from "@/lib/data/admin";
import { formatRupees } from "@/lib/money";

export const metadata = { title: "Waitlist" };

export default async function WaitlistPage() {
  const list = await getWaitlist();
  return (
    <>
      <PageHead lines={["Coming", "soon"]} lead="Products in waitlist status, and who's waiting for each. Launch one when stock is ready, then export the list to tell everyone.">
        <a href="/admin/export?type=subscribers" className="rs-btn rs-btn-quiet">
          EXPORT DROP SIGN-UPS
        </a>
      </PageHead>
      {list.length === 0 ? (
        <EmptyState title="Nothing in the waitlist">
          <p>Set a product&apos;s status to Coming soon, or import several at once.</p>
          <div className="rs-form-actions" style={{ justifyContent: "center" }}>
            <Link href="/admin/products/new" className="rs-btn">
              NEW PRODUCT
            </Link>
            <Link href="/admin/products/import" className="rs-btn rs-btn-quiet">
              IMPORT CSV
            </Link>
          </div>
        </EmptyState>
      ) : (
        list.map(({ product: p, entries, waiting }) => (
          <section key={p.id} className="rs-sheet">
            <div className="rs-toolbar">
              <div className="rs-cell-product">
                <span className="rs-thumb" style={{ width: 64, height: 64 }}>
                  {p.images[0] && <img src={p.images[0].url} alt="" />}
                </span>
                <div>
                  <h2 style={{ margin: 0 }}>
                    <Link href={`/admin/products/${p.id}`}>{p.name}</Link>
                  </h2>
                  <p style={{ margin: "4px 0 0", color: "var(--ink-soft)" }}>
                    {formatRupees(p.pricePaise)} · {p.stock} in stock
                    {p.launchAt && ` · expected ${new Date(p.launchAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`}
                  </p>
                </div>
              </div>
              <WaitlistActions productId={p.id} waiting={waiting} total={entries.length} />
            </div>
            {entries.length > 0 && (
              <details>
                <summary style={{ cursor: "pointer", fontWeight: 700 }}>
                  {waiting} waiting{entries.length > waiting ? `, ${entries.length - waiting} already told` : ""}
                </summary>
                <div className="rs-table-wrap" style={{ marginTop: 10 }}>
                  <table className="rs-table">
                    <thead>
                      <tr>
                        <th>Email</th>
                        <th>Joined</th>
                        <th>Told</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.slice(0, 200).map((e) => (
                        <tr key={e.id}>
                          <td>{e.email}</td>
                          <td>{new Date(e.created_at).toLocaleDateString("en-IN")}</td>
                          <td>{e.notified_at ? new Date(e.notified_at).toLocaleDateString("en-IN") : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            )}
          </section>
        ))
      )}
    </>
  );
}
