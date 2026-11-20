import { ImportClient } from "@/components/admin/ImportClient";
import { PageHead } from "@/components/ui";
import { CSV_COLUMNS, CSV_TEMPLATE } from "@/lib/csv";

export const metadata = { title: "Import products" };

export default function ImportPage() {
  return (
    <>
      <PageHead
        lines={["Bulk", "import"]}
        lead="Add many products at once from a spreadsheet. They land as drafts or coming soon, so nothing goes on sale by accident."
      />
      <ImportClient template={CSV_TEMPLATE} columns={[...CSV_COLUMNS]} />
    </>
  );
}
