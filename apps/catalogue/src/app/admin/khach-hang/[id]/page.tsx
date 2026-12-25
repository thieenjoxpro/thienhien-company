import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyText } from "@/components/crm/CopyText";
import { LedgerTable } from "@/components/crm/LedgerTable";
import { NoteForm } from "@/components/crm/NoteForm";
import { NoteList } from "@/components/crm/NoteList";
import { OrderRows } from "@/components/crm/OrderRows";
import { PageHead } from "@/components/crm/PageHead";
import { CustomerForm } from "@/components/sales/CustomerForm";
import { PaymentForm } from "@/components/sales/PaymentForm";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { requireAdmin } from "@/lib/admin/guard";
import { loadSite } from "@/lib/admin/repo";
import { formatPrice } from "@/lib/format";
import { debtMessage } from "@/lib/sales/aging";
import { bankName } from "@/lib/sales/banks";
import { dateVN, todayVN } from "@/lib/sales/dates";
import { areasOf } from "@/lib/sales/search";
import { listCustomers, salesEnabled } from "@/lib/server/sales/customers";
import { ledger } from "@/lib/server/sales/ledger";
import { notesOf } from "@/lib/server/sales/notes";
import { listOrders } from "@/lib/server/sales/order-list";

export const metadata: Metadata = { title: "Hồ sơ khách" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const NOTICE: Record<string, string> = { luu: "Đã lưu khách.", thu: "Đã ghi khoản trả nợ.", ghi: "Đã lưu ghi chú." };

/** Mọi thứ về một khách ở một chỗ: nợ, thu nợ, ghi chú, đơn, sổ nợ, thông tin. */
export default async function CustomerPage({ params, searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const id = Number((await params).id);
  const everyone = await listCustomers();
  const customer = everyone.find((c) => c.id === id);
  if (!customer) notFound();
  const [rows, notes, orders, site] = await Promise.all([ledger(id), notesOf(id), listOrders({ customerId: id }, 6), loadSite()]);
  const sp = await searchParams;
  const { debt, walkIn } = customer;
  const about = [walkIn ? "Khách vãng lai, trả đủ khi mua" : customer.kind === "si" ? "Khách sỉ" : "Khách lẻ", customer.area, customer.company, customer.address].filter(Boolean).join(" · ");
  return (
    <div className="flex flex-col gap-10 text-sale">
      <div className="flex flex-col gap-3">
        <PageHead title={customer.name} notice={NOTICE[Object.keys(NOTICE).find((k) => sp[k] !== undefined) ?? ""]}>
          <Button variant="dark" size="sale" asChild>
            <Link href={`/admin/ban-hang?khach=${id}`}>Bán cho khách này</Link>
          </Button>
          {customer.phone ? (
            <Button variant="outline" size="sale" asChild>
              <a href={`tel:${customer.phone.replace(/[^\d+]/g, "")}`}>Gọi {customer.phone}</a>
            </Button>
          ) : null}
        </PageHead>
        <p className="text-ink-soft">{about}</p>
        <p className={debt > 0 ? "text-sale-total font-bold text-danger tabular-nums" : "text-sale-total font-bold tabular-nums"}>
          {debt > 0 ? `Đang nợ ${formatPrice(debt)}` : debt < 0 ? `Trả dư ${formatPrice(-debt)}` : "Không nợ"}
        </p>
        <p className="tabular-nums">
          Đã mua {customer.orderCount} đơn, tổng {formatPrice(customer.bought)}
          {customer.lastOrderAt ? `, gần nhất ${dateVN(customer.lastOrderAt)}` : ""}.
        </p>
        {customer.note ? <p className="max-w-prose rounded-card border border-line bg-warning-surface p-4 whitespace-pre-line">{customer.note}</p> : null}
      </div>
      {!walkIn ? (
        <div className="grid gap-10 lg:grid-cols-2">
          <section aria-labelledby="thu-no" className="flex flex-col gap-4">
            <h2 id="thu-no" className="text-h3">
              Thu nợ
            </h2>
            <PaymentForm key={rows.length} customerId={id} />
            {debt > 0 ? (
              <CopyText
                text={debtMessage({
                  customer: customer.name,
                  debt: formatPrice(debt),
                  shop: "Thiện Hiền",
                  bank: site.bankBin ? bankName(site.bankBin) : null,
                  account: site.bankAccount,
                  accountName: site.bankAccountName,
                })}
              />
            ) : null}
          </section>
          <section aria-labelledby="ghi-chu" className="flex flex-col gap-4">
            <h2 id="ghi-chu" className="text-h3">
              Ghi chú và ngày hẹn
            </h2>
            <NoteForm customerId={id} />
            <NoteList notes={notes} />
          </section>
        </div>
      ) : null}
      <section aria-labelledby="don-cua-khach" className="flex flex-col gap-4">
        <h2 id="don-cua-khach" className="text-h3">
          Đơn gần đây
        </h2>
        {orders.length ? <OrderRows orders={orders} hideCustomer /> : <p>Khách chưa mua đơn nào.</p>}
      </section>
      <section aria-labelledby="so-no" className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="so-no" className="text-h3">
            Sổ nợ
          </h2>
          <Button variant="outline" size="sale" asChild>
            <a href={`/api/export/khach-hang/${id}.xlsx`}>Tải sổ nợ Excel</a>
          </Button>
        </div>
        <LedgerTable rows={rows} />
      </section>
      {!walkIn ? (
        <section aria-labelledby="sua-khach" className="border-t border-line pt-8">
          <h2 id="sua-khach" className="mb-6 text-h3">
            Sửa thông tin khách
          </h2>
          <CustomerForm key={JSON.stringify(customer)} customer={customer} areas={areasOf(everyone)} today={todayVN()} />
        </section>
      ) : null}
    </div>
  );
}
