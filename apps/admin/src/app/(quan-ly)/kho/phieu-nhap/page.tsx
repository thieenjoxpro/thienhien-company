import type { Metadata } from "next";
import Link from "next/link";
import { BackLink } from "@/components/admin/AdminList";
import { PageHead } from "@/components/crm/PageHead";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "catalogue/ui/Button";
import { formatPrice } from "@thien-hien/shared";
import { requireAdmin } from "@/lib/admin/guard";
import { dateTimeVN } from "@/lib/sales/dates";
import { SOURCE_LABEL, stockReceiptCode } from "@/lib/sales/stock-receipt";
import { salesEnabled } from "@/lib/server/sales/customers";
import { listStockReceipts } from "@/lib/server/sales/stock-receipts";

export const metadata: Metadata = { title: "Phiếu nhập kho" };

// Phiếu nhập gần đây: mở một phiếu để xem lại, hoặc huỷ khi nhập nhầm.
export default async function StockReceiptsPage() {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const receipts = await listStockReceipts();
  return (
    <div className="flex flex-col gap-6 text-sale">
      <div>
        <BackLink href="/kho">Kho</BackLink>
        <PageHead title="Phiếu nhập kho">
          <Button variant="dark" size="sale" asChild>
            <Link href="/kho/nhap">Nhập kho</Link>
          </Button>
        </PageHead>
      </div>
      {receipts.length ? (
        <ul className="flex flex-col border-t border-line">
          {receipts.map((r) => (
            <li key={r.id} className="border-b border-line">
              <Link href={`/kho/phieu-nhap/${r.id}`} className="flex min-h-16 flex-col gap-1 py-3 hover:bg-surface sm:flex-row sm:items-center sm:justify-between">
                <span>
                  <span className="font-semibold">{stockReceiptCode(r.id)}</span> · {dateTimeVN(r.createdAt)} · {SOURCE_LABEL[r.source]}
                  {r.supplier ? ` từ ${r.supplier}` : ""}
                  {r.cancelled ? <span className="font-semibold text-danger"> · Đã huỷ</span> : null}
                </span>
                <span className="font-semibold tabular-nums">
                  {r.lineCount} mặt hàng{r.total ? ` · ${formatPrice(r.total)}` : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>Chưa có phiếu nhập nào. Bấm Nhập kho để ghi phiếu đầu tiên.</p>
      )}
    </div>
  );
}
