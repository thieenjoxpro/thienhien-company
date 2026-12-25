import Link from "next/link";
import { removeInvoiceAction, wantInvoiceAction } from "@/app/admin/_actions/invoices";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { Button } from "@/components/ui/Button";
import { formatPrice } from "@/lib/format";
import { dateVN, todayVN } from "@/lib/sales/dates";
import type { Invoice } from "@/lib/server/sales/invoices";
import type { OrderDetail } from "@/lib/server/sales/orders";
import { InvoiceForm } from "./InvoiceForm";

function Buyer({ customer }: { customer: OrderDetail["customer"] }) {
  const missing = [!customer.company && "tên công ty", !customer.taxCode && "mã số thuế", !customer.address && "địa chỉ"].filter(Boolean);
  return (
    <div>
      <p>
        Bên mua: {customer.company ?? customer.name}
        {customer.taxCode ? `, mã số thuế ${customer.taxCode}` : ""}
        {customer.address ? `, ${customer.address}` : ""}
        {customer.email ? `, gửi tới ${customer.email}` : ""}.
      </p>
      {missing.length && !customer.walkIn ? (
        <p className="text-danger">
          Còn thiếu {missing.join(", ")}.{" "}
          <Link href={`/admin/khach-hang/${customer.id}#sua-khach`} className="font-semibold underline underline-offset-4">
            Bổ sung ở trang khách
          </Link>
        </p>
      ) : null}
    </div>
  );
}

/** Hoá đơn của một đơn: chưa cần, đang chờ xuất, hoặc đã ghi số và file. */
export function InvoiceBox({ order, invoice }: { order: OrderDetail; invoice: Invoice | null }) {
  if (order.cancelledAt && !invoice) return null;
  return (
    <section aria-labelledby="hoa-don" className="flex flex-col gap-4 border-t border-line pt-6 print:hidden">
      <h2 id="hoa-don" className="text-h3">
        Hoá đơn
      </h2>
      {invoice ? (
        <>
          <p>
            Đã xuất hoá đơn số <span className="font-semibold">{invoice.number}</span> ngày {dateVN(invoice.issuedOn)}, {formatPrice(invoice.amount)}.
          </p>
          {order.cancelledAt ? <p className="font-semibold text-danger">Đơn đã huỷ: nhớ huỷ hoặc điều chỉnh hoá đơn ở nơi phát hành.</p> : null}
          <div className="flex flex-col gap-3 sm:flex-row">
            {invoice.hasFile ? (
              <Button variant="outline" asChild>
                <a href={`/api/hoa-don/${invoice.id}`}>Xem PDF hoá đơn</a>
              </Button>
            ) : null}
            <form action={removeInvoiceAction}>
              <input type="hidden" name="id" value={invoice.id} />
              <input type="hidden" name="orderId" value={order.id} />
              <ConfirmButton question={`Bỏ hoá đơn số ${invoice.number} khỏi đơn này để ghi lại?`}>Bỏ hoá đơn này</ConfirmButton>
            </form>
          </div>
        </>
      ) : order.invoiceWanted ? (
        <>
          <p className="font-semibold">Đang chờ xuất hoá đơn.</p>
          <Buyer customer={order.customer} />
          <InvoiceForm orderId={order.id} total={order.total} today={todayVN()} />
          <WantForm orderId={order.id} wanted={false} />
        </>
      ) : (
        <>
          <p>Đơn này chưa cần hoá đơn.</p>
          <WantForm orderId={order.id} wanted />
        </>
      )}
    </section>
  );
}

function WantForm({ orderId, wanted }: { orderId: number; wanted: boolean }) {
  return (
    <form action={wantInvoiceAction}>
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="wanted" value={wanted ? "1" : "0"} />
      <Button variant="outline" size="sale" type="submit">
        {wanted ? "Thêm vào chờ xuất" : "Bỏ khỏi chờ xuất"}
      </Button>
    </form>
  );
}
