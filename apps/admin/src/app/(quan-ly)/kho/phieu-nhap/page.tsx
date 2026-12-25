import type { Metadata } from "next";
import Link from "next/link";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { Cell, List, Row } from "@/components/ui/List";
import { PageHead } from "@/components/ui/PageHead";
import { Chip, Empty } from "@/components/ui/Status";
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
    <>
      <PageHead title="Phiếu nhập kho" back={{ href: "/kho", label: "Kho" }}>
        <Button variant="primary" icon="plus" asChild>
          <Link href="/kho/nhap">Nhập kho</Link>
        </Button>
      </PageHead>
      {receipts.length ? (
        <List head={["Phiếu nhập", "Số mặt hàng", "Tiền hàng"]}>
          {receipts.map((r) => (
            <Row
              key={r.id}
              href={`/kho/phieu-nhap/${r.id}`}
              title={`${stockReceiptCode(r.id)}, ${SOURCE_LABEL[r.source].toLowerCase()}${r.supplier ? ` từ ${r.supplier}` : ""}`}
              meta={dateTimeVN(r.createdAt)}
              chip={
                r.cancelled ? (
                  <Chip tone="danger" icon="ban">
                    Đã huỷ
                  </Chip>
                ) : null
              }
            >
              <Cell>{r.lineCount} mặt hàng</Cell>
              <Cell strong>{r.total ? formatPrice(r.total) : null}</Cell>
            </Row>
          ))}
        </List>
      ) : (
        <Empty icon="warehouse">Chưa có phiếu nhập nào. Bấm Nhập kho để ghi phiếu đầu tiên.</Empty>
      )}
    </>
  );
}
