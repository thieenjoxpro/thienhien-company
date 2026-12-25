import { formatPrice } from "@thien-hien/shared";
import type { Metadata } from "next";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Card";
import { FilterField, FilterForm, filterBox } from "@/components/ui/FilterForm";
import { Cell, List, Row } from "@/components/ui/List";
import { PageHead } from "@/components/ui/PageHead";
import { Chip, Empty } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { dateVN } from "@/lib/sales/dates";
import { receiptCode } from "@/lib/sales/order";
import { salesEnabled } from "@/lib/server/sales/customers";
import { listInvoices, waitingInvoices } from "@/lib/server/sales/invoices";

export const metadata: Metadata = { title: "Hoá đơn" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Đơn nào chờ xuất hoá đơn, đơn nào đã có số và file PDF. Hoá đơn vẫn phát hành ở nơi xưởng đang dùng. */
export default async function InvoicesPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const { thang } = await searchParams;
  const month = typeof thang === "string" ? thang : "";
  const [waiting, invoices] = await Promise.all([waitingInvoices(), listInvoices(month)]);
  return (
    <>
      <PageHead title="Hoá đơn" />
      <Section id="cho-xuat" title={`Chờ xuất (${waiting.length})`}>
        {waiting.length ? (
          <List head={["Bên mua", "Số tiền"]}>
            {waiting.map((w) => (
              <Row
                key={w.orderId}
                href={`/don-hang/${w.orderId}#hoa-don`}
                title={w.company ?? w.customerName}
                meta={[receiptCode(w.orderId), dateVN(w.at), w.taxCode && `MST ${w.taxCode}`].filter(Boolean).join(" · ")}
                chip={w.taxCode ? null : <Chip tone="warning">Thiếu mã số thuế</Chip>}
              >
                <Cell strong>{formatPrice(w.total)}</Cell>
              </Row>
            ))}
          </List>
        ) : (
          <Empty icon="file-text">Không có đơn nào chờ xuất. Mở đơn và bấm Thêm vào chờ xuất khi khách cần hoá đơn.</Empty>
        )}
      </Section>
      <Section
        id="da-xuat"
        title={`Đã xuất (${invoices.length})`}
        aside={
          <Button variant="secondary" icon="download" asChild>
            <a href={`/api/export/hoa-don.xlsx${month ? `?thang=${encodeURIComponent(month)}` : ""}`}>Tải file Excel</a>
          </Button>
        }
      >
        <FilterForm reset={month ? "/hoa-don" : false}>
          <FilterField id="loc-thang" label="Tháng trên hoá đơn" wide>
            <input id="loc-thang" name="thang" type="month" defaultValue={month} className={filterBox} />
          </FilterField>
        </FilterForm>
        {invoices.length ? (
          <List head={["Hoá đơn", "Số tiền"]}>
            {invoices.map((i) => (
              <Row
                key={i.id}
                href={`/don-hang/${i.orderId}#hoa-don`}
                title={`Số ${i.number}, ${i.company ?? i.customerName}`}
                meta={`${dateVN(i.issuedOn)} · ${receiptCode(i.orderId)}`}
                chip={i.orderCancelled ? <Chip tone="danger">Đơn đã huỷ, cần huỷ hoá đơn</Chip> : null}
                action={
                  i.hasFile ? (
                    <Button variant="secondary" icon="file-text" asChild>
                      <a href={`/api/hoa-don/${i.id}`}>Xem PDF</a>
                    </Button>
                  ) : (
                    <span className="text-ink-muted">Chưa có file PDF</span>
                  )
                }
              >
                <Cell strong>{formatPrice(i.amount)}</Cell>
              </Row>
            ))}
          </List>
        ) : (
          <Empty icon="file-text">Chưa ghi hoá đơn nào{month ? " trong tháng này" : ""}.</Empty>
        )}
      </Section>
    </>
  );
}
