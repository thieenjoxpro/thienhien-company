import Link from "next/link";
import { removeInvoiceAction, wantInvoiceAction } from "@/actions/invoices";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Card";
import { Alert } from "@/components/ui/Status";
import { formatPrice } from "@thien-hien/shared";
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
        <p className="font-semibold text-danger">
          Còn thiếu {missing.join(", ")}.{" "}
          <Link href={`/khach-hang/${customer.id}/sua`} className="underline underline-offset-4">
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
    <Section id="hoa-don" title="Hoá đơn" card className="print:hidden">
      {invoice ? (
        <>
          <Alert tone="success">
            Đã xuất hoá đơn số {invoice.number} ngày {dateVN(invoice.issuedOn)}, {formatPrice(invoice.amount)}.
          </Alert>
          {order.cancelledAt ? <Alert tone="danger">Đơn đã huỷ: nhớ huỷ hoặc điều chỉnh hoá đơn ở nơi phát hành.</Alert> : null}
          <div className="action-row">
            {invoice.hasFile ? (
              <Button variant="secondary" icon="file-text" asChild>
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
          <Alert tone="booked" action={<WantForm orderId={order.id} wanted={false} />}>
            Đang chờ xuất hoá đơn.
          </Alert>
          <Buyer customer={order.customer} />
          <InvoiceForm orderId={order.id} total={order.total} today={todayVN()} />
        </>
      ) : (
        <>
          <p>Đơn này chưa cần hoá đơn.</p>
          <WantForm orderId={order.id} wanted />
        </>
      )}
    </Section>
  );
}

function WantForm({ orderId, wanted }: { orderId: number; wanted: boolean }) {
  return (
    <form action={wantInvoiceAction} className="action-row">
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="wanted" value={wanted ? "1" : "0"} />
      <Button variant="secondary" type="submit">
        {wanted ? "Thêm vào chờ xuất" : "Bỏ khỏi chờ xuất"}
      </Button>
    </form>
  );
}
