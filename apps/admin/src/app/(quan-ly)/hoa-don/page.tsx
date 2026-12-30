import { formatPrice } from "@thien-hien/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Card";
import { choice } from "@/components/ui/Choice";
import { FilterField, FilterForm, filterBox } from "@/components/ui/FilterForm";
import { Icon } from "@/components/ui/Icon";
import { Cell, List, Row } from "@/components/ui/List";
import { MoreRows } from "@/components/ui/MoreRows";
import { PageHead } from "@/components/ui/PageHead";
import { Chip, Empty } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { rowsFrom } from "@/lib/admin/more";
import { dateVN, monthVN } from "@/lib/sales/dates";
import { textParam, withFilter } from "@/lib/sales/list-filter";
import { receiptCode } from "@/lib/sales/order";
import { salesEnabled } from "@/lib/server/sales/customers";
import { countInvoices, listInvoices, waitingInvoices, type WaitingInvoice } from "@/lib/server/sales/invoices";

export const metadata: Metadata = { title: "Hoá đơn" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const ISSUED = "da-xuat";

/** Đơn nào chờ xuất hoá đơn, đơn nào đã có số và file PDF. Hoá đơn vẫn phát hành ở nơi xưởng đang dùng. */
export default async function InvoicesPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const params = await searchParams;
  const month = textParam(params, "thang");
  const issued = params.muc === ISSUED || month !== "";
  const rows = rowsFrom(params.dong);
  const [waiting, count] = await Promise.all([waitingInvoices(), countInvoices()]);
  const tabs = [
    { key: "", label: `Chờ xuất (${waiting.length})`, on: !issued },
    { key: ISSUED, label: `Đã xuất (${count})`, on: issued },
  ];
  return (
    <>
      <PageHead title="Hoá đơn" />
      <nav aria-label="Loại hoá đơn">
        <ul className="flex flex-wrap gap-3">
          {tabs.map((tab) => (
            <li key={tab.key}>
              <Link href={withFilter("/hoa-don", { muc: tab.key })} aria-current={tab.on ? "true" : undefined} className={choice(tab.on)}>
                {tab.on ? <Icon name="check" className="size-5" /> : null}
                {tab.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {issued ? <Issued month={month} rows={rows} /> : <Waiting waiting={waiting} rows={rows} />}
    </>
  );
}

function Waiting({ waiting, rows }: { waiting: WaitingInvoice[]; rows: number }) {
  const shown = waiting.slice(0, rows);
  return (
    <Section id="cho-xuat" title="Chờ xuất">
      {shown.length ? (
        <List head={["Bên mua", "Số tiền"]}>
          {shown.map((w) => (
            <Row
              key={w.orderId}
              href={`/don-hang/${w.orderId}#hoa-don`}
              title={w.company ?? w.customerName}
              meta={[receiptCode(w.orderId), dateVN(w.at), w.taxCode && `MST ${w.taxCode}`].filter(Boolean).join(", ")}
              chip={w.taxCode ? null : <Chip tone="warning">Thiếu mã số thuế</Chip>}
            >
              <Cell strong>{formatPrice(w.total)}</Cell>
            </Row>
          ))}
        </List>
      ) : (
        <Empty icon="file-text">Không có đơn nào chờ xuất. Mở đơn và bấm Thêm vào chờ xuất khi khách cần hoá đơn.</Empty>
      )}
      <MoreRows path="/hoa-don" shown={shown.length} total={waiting.length} unit="đơn" />
    </Section>
  );
}

async function Issued({ month, rows }: { month: string; rows: number }) {
  const [invoices, total] = await Promise.all([listInvoices(month, rows), countInvoices(month)]);
  return (
    <Section
      id="da-xuat"
      title={month ? `Đã xuất tháng ${monthVN(month)} (${total})` : "Đã xuất"}
      aside={
        <Button variant="secondary" icon="download" asChild>
          <a href={withFilter("/api/export/hoa-don.xlsx", { thang: month })}>Tải file Excel</a>
        </Button>
      }
    >
      <FilterForm reset={month ? `/hoa-don?muc=${ISSUED}` : false} submitLabel="Xem tháng" resetLabel="Xem mọi tháng">
        <input type="hidden" name="muc" value={ISSUED} />
        <FilterField id="loc-thang" label="Tháng trên hoá đơn">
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
              meta={`${dateVN(i.issuedOn)}, ${receiptCode(i.orderId)}`}
              chip={i.orderCancelled ? <Chip tone="danger">Đơn đã huỷ, cần huỷ hoá đơn</Chip> : null}
              action={
                i.hasFile ? (
                  <Button variant="secondary" fit icon="file-text" asChild>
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
      <MoreRows path="/hoa-don" filter={{ muc: ISSUED, thang: month }} shown={invoices.length} total={total} unit="hoá đơn" />
    </Section>
  );
}
