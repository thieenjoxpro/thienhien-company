import type { Metadata } from "next";
import Link from "next/link";
import { FilterField, FilterForm, filterBox } from "@/components/crm/FilterForm";
import { PageHead } from "@/components/crm/PageHead";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { requireAdmin } from "@/lib/admin/guard";
import { formatPrice } from "@/lib/format";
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
    <div className="flex flex-col gap-10 text-sale">
      <PageHead title="Hoá đơn" />
      <section aria-labelledby="cho-xuat" className="flex flex-col gap-4">
        <h2 id="cho-xuat" className="text-h3">
          Chờ xuất ({waiting.length})
        </h2>
        {waiting.length ? (
          <ul className="flex flex-col border-t border-line">
            {waiting.map((w) => (
              <li key={w.orderId} className="border-b border-line">
                <Link href={`/admin/don-hang/${w.orderId}#hoa-don`} className="flex min-h-16 flex-col gap-1 py-3 hover:bg-surface sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <span>
                    <span className="block font-semibold">{w.company ?? w.customerName}</span>
                    <span className="text-ink-soft">
                      {receiptCode(w.orderId)} · {dateVN(w.at)} ·{" "}
                    </span>
                    {w.taxCode ? <span className="text-ink-soft">MST {w.taxCode}</span> : <span className="text-danger">thiếu mã số thuế</span>}
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">{formatPrice(w.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p>Không có đơn nào chờ xuất. Mở đơn và bấm Thêm vào chờ xuất khi khách cần hoá đơn.</p>
        )}
      </section>
      <section aria-labelledby="da-xuat" className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="da-xuat" className="text-h3">
            Đã xuất ({invoices.length})
          </h2>
          <Button variant="outline" size="sale" asChild>
            <a href={`/api/export/hoa-don.xlsx${month ? `?thang=${encodeURIComponent(month)}` : ""}`}>Tải file Excel</a>
          </Button>
        </div>
        <FilterForm>
          <FilterField id="loc-thang" label="Tháng trên hoá đơn">
            <input id="loc-thang" name="thang" type="month" defaultValue={month} className={filterBox} />
          </FilterField>
        </FilterForm>
        {invoices.length ? (
          <ul className="flex flex-col border-t border-line">
            {invoices.map((i) => (
              <li key={i.id} className="flex flex-col gap-3 border-b border-line py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                <Link href={`/admin/don-hang/${i.orderId}#hoa-don`} className="flex min-h-11 grow flex-col justify-center hover:underline">
                  <span className="font-semibold">
                    Số {i.number}, {i.company ?? i.customerName}
                  </span>
                  <span className="text-ink-soft">
                    {dateVN(i.issuedOn)} · {receiptCode(i.orderId)}
                    {i.orderCancelled ? <span className="font-semibold text-danger"> · đơn đã huỷ, cần huỷ hoá đơn</span> : null}
                  </span>
                </Link>
                <span className="shrink-0 font-semibold tabular-nums">{formatPrice(i.amount)}</span>
                {i.hasFile ? (
                  <Button variant="outline" size="sale" asChild>
                    <a href={`/api/hoa-don/${i.id}`}>Xem PDF</a>
                  </Button>
                ) : (
                  <span className="shrink-0 text-ink-soft">Chưa có file PDF</span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p>Chưa ghi hoá đơn nào{month ? " trong tháng này" : ""}.</p>
        )}
      </section>
    </div>
  );
}
