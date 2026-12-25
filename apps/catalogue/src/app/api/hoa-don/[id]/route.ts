import { slugify } from "@/lib/admin/form";
import { isAdminRequest } from "@/lib/server/sales/access";
import { loadInvoicePdf } from "@/lib/server/sales/invoice-files";
import { invoiceFile } from "@/lib/server/sales/invoices";

export const dynamic = "force-dynamic";

// File PDF hoá đơn đính kèm; chỉ người đã đăng nhập xem được
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminRequest())) return new Response("Chưa đăng nhập", { status: 401 });
  const id = Number((await params).id);
  const found = Number.isInteger(id) && id > 0 && id <= 2_147_483_647 ? await invoiceFile(id) : null;
  const body = found ? await loadInvoicePdf(found.file) : null;
  if (!found || !body) return new Response("Không có file hoá đơn này", { status: 404 });
  return new Response(new Uint8Array(body), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="hoa-don-${slugify(found.number) || id}.pdf"`,
      "x-content-type-options": "nosniff",
      "cache-control": "private, no-store",
    },
  });
}
