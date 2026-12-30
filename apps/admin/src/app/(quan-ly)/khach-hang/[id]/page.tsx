import { formatPrice } from "@thien-hien/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyText } from "@/components/crm/CopyText";
import { LedgerTable } from "@/components/crm/LedgerTable";
import { NoteForm } from "@/components/crm/NoteForm";
import { NoteList } from "@/components/crm/NoteList";
import { OrderRows } from "@/components/crm/OrderRows";
import { PaymentForm } from "@/components/sales/PaymentForm";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { Card, Section } from "@/components/ui/Card";
import { MoreRows } from "@/components/ui/MoreRows";
import { PageHead } from "@/components/ui/PageHead";
import { Alert, Empty } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { rowsFrom } from "@/lib/admin/more";
import { loadSite } from "@/lib/admin/repo";
import { debtMessage } from "@/lib/sales/aging";
import { bankName } from "@/lib/sales/banks";
import { dateVN } from "@/lib/sales/dates";
import { debtsBack } from "@/lib/sales/list-filter";
import { listCustomers, salesEnabled } from "@/lib/server/sales/customers";
import { ledger } from "@/lib/server/sales/ledger";
import { notesOf } from "@/lib/server/sales/notes";
import { listOrders } from "@/lib/server/sales/order-list";

export const metadata: Metadata = { title: "Hồ sơ khách" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const RECENT = 6;

const NOTICE: Record<string, string> = { luu: "Đã lưu khách.", thu: "Đã ghi khoản trả nợ.", ghi: "Đã lưu ghi chú.", huy: "Đã huỷ khoản trả, nợ của khách đã tính lại." };

/** Mọi thứ về một khách ở một chỗ: nợ, thu nợ, ghi chú, đơn, sổ nợ. Sửa thông tin ở trang /sua. */
export default async function CustomerPage({ params, searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const id = Number((await params).id);
  const customer = (await listCustomers()).find((c) => c.id === id);
  if (!customer) notFound();
  // Khách vãng lai luôn trả đủ nên sổ nợ chỉ có dòng nợ rồi trả ngay: không đọc, không hiện. Còn số dư từ thời
  // chưa bắt trả đủ (DEVIATIONS 178) thì vẫn hiện để tra được.
  const plain = customer.walkIn && customer.debt === 0;
  const [rows, notes, orders, site] = await Promise.all([plain ? [] : ledger(id), notesOf(id), listOrders({ customerId: id }, RECENT), loadSite()]);
  const sp = await searchParams;
  const { debt, walkIn } = customer;
  const debts = debtsBack(sp.tu);
  const book = rows.slice(-rowsFrom(sp.dong)); // sổ xếp cũ trước mới sau: giữ phần mới nhất, số dư đã cộng từ đầu sổ
  const about = [walkIn ? "Khách vãng lai, trả đủ khi mua" : customer.kind === "si" ? "Khách sỉ" : "Khách lẻ", customer.area, customer.company, customer.address].filter(Boolean).join(" · ");
  return (
    <>
      <PageHead title={customer.name} back={debts ? { href: debts, label: "Công nợ" } : { href: "/khach-hang", label: "Khách hàng" }} meta={about} notice={NOTICE[Object.keys(NOTICE).find((k) => sp[k] !== undefined) ?? ""]}>
        <Button variant="primary" icon="shopping-cart" asChild>
          <Link href={`/ban-hang?khach=${id}`}>Bán cho khách này</Link>
        </Button>
        {customer.phone ? (
          <Button variant="secondary" icon="phone" asChild>
            <a href={`tel:${customer.phone.replace(/[^\d+]/g, "")}`}>Gọi {customer.phone}</a>
          </Button>
        ) : null}
        {walkIn ? null : (
          <Button variant="secondary" icon="pencil" asChild>
            <Link href={`/khach-hang/${id}/sua`}>Sửa thông tin</Link>
          </Button>
        )}
      </PageHead>
      {customer.note ? (
        <Alert tone="warning">
          <p className="whitespace-pre-line">{customer.note}</p>
        </Alert>
      ) : null}
      <Card className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
        <p className={debt > 0 ? "text-sale-total font-bold text-danger tabular-nums" : "text-sale-total font-bold tabular-nums"}>
          {debt > 0 ? `Đang nợ ${formatPrice(debt)}` : debt < 0 ? `Trả dư ${formatPrice(-debt)}` : "Không nợ"}
        </p>
        <p className="text-ink-muted tabular-nums">
          Đã mua {customer.orderCount} đơn, tổng {formatPrice(customer.bought)}
          {customer.lastOrderAt ? `, gần nhất ${dateVN(customer.lastOrderAt)}` : ""}.
        </p>
      </Card>
      {walkIn ? null : (
        <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
          <Section id="thu-no" title="Thu nợ" card>
            <PaymentForm key={String(sp.thu ?? "")} customerId={id} name={customer.name} debt={debt} from={debts} />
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
          </Section>
          <Section id="ghi-chu" title="Ghi chú và ngày hẹn" card>
            <NoteForm customerId={id} from={debts} />
            <NoteList notes={notes} />
          </Section>
        </div>
      )}
      <Section
        id="don-cua-khach"
        title="Đơn gần đây"
        aside={
          customer.orderCount > RECENT ? (
            <Button variant="secondary" asChild>
              <Link href={`/don-hang?khach=${id}`}>Xem hết đơn</Link>
            </Button>
          ) : null
        }
      >
        {orders.length ? <OrderRows orders={orders} hideCustomer /> : <Empty icon="receipt-text">Khách chưa mua đơn nào.</Empty>}
      </Section>
      {plain ? null : (
        <Section
          id="so-no"
          title="Sổ nợ"
          aside={
            <Button variant="secondary" icon="download" asChild>
              <a href={`/api/export/khach-hang/${id}.xlsx`}>Tải sổ nợ Excel</a>
            </Button>
          }
        >
          <MoreRows path={`/khach-hang/${id}`} filter={debts ? { tu: debts } : {}} shown={book.length} total={rows.length} unit="dòng" />
          <LedgerTable customerId={id} rows={book} from={debts} />
        </Section>
      )}
    </>
  );
}
