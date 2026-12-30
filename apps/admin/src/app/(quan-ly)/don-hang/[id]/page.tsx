import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelOrderAction } from "@/actions/sales-admin";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { InvoiceBox } from "@/components/crm/InvoiceBox";
import { OrderChip } from "@/components/crm/OrderRows";
import { Receipt } from "@/components/sales/Receipt";
import { ReceiptActions } from "@/components/sales/ReceiptActions";
import { SalesOff } from "@/components/sales/SalesOff";
import { StockPrompt } from "@/components/sales/StockPrompt";
import { DangerZone } from "@/components/ui/Card";
import { PageHead } from "@/components/ui/PageHead";
import { Alert } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { dateTimeVN } from "@/lib/sales/dates";
import { receiptCode } from "@/lib/sales/order";
import { stockReceiptCode } from "@/lib/sales/stock-receipt";
import { salesEnabled } from "@/lib/server/sales/customers";
import { invoiceOfOrder } from "@/lib/server/sales/invoices";
import { shortOfOrder } from "@/lib/server/sales/order-stock";
import { receiptData, receiptFileName } from "@/lib/server/sales/receipt";
import { getStockReceipt } from "@/lib/server/sales/stock-receipts";

export const metadata: Metadata = { title: "Phiếu bán hàng" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

// Sau khi chốt đơn (?moi=1) và khi mở lại đơn cũ: xem phiếu, in, gửi Zalo, tải PDF.
// ?lai=1: đơn đã lưu từ lần bấm trước, lần bấm vừa rồi không ghi gì.
// Vừa chốt mà kho thiếu hàng thì hỏi nhập kho; ?nhap= là câu trả lời: số phiếu nhập vừa lập, hoặc "khong".
export default async function OrderPage({ params, searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const id = Number((await params).id);
  const data = Number.isInteger(id) ? await receiptData(id) : null;
  if (!data) notFound();
  const { order } = data;
  const code = receiptCode(order.id);
  const { moi, nhap, lai } = await searchParams;
  const fresh = moi !== undefined;
  const cancelled = order.cancelledAt !== null;
  const [short, received] = fresh ? await Promise.all([nhap === undefined ? shortOfOrder(order.id) : [], getStockReceipt(Number(nhap))]) : [[], null];
  return (
    <>
      <PageHead
        title={fresh ? "Đã lưu đơn" : `Đơn ${code}`}
        back={{ href: "/don-hang", label: "Đơn hàng" }}
        chip={<OrderChip total={order.total} paid={order.paid} cancelled={cancelled} />}
        meta={
          <>
            {order.customer.name}, <span className="whitespace-nowrap">{dateTimeVN(order.createdAt)}</span>
          </>
        }
        notice={
          received && !received.cancelledAt ? (
            <p>
              Đã nhập kho {received.lines.length} món theo đơn này,{" "}
              <Link href={`/kho/phieu-nhap/${received.id}`} className="underline">
                phiếu {stockReceiptCode(received.id)}
              </Link>
              .
            </p>
          ) : fresh && lai ? (
            `Đơn này đã lưu từ ${dateTimeVN(order.createdAt)}, lần bấm vừa rồi không ghi thêm. Nếu khách mua thêm một lần giống vậy thì bấm Tạo lại từ đơn này.`
          ) : fresh ? (
            `Đã lưu đơn ${code} của ${order.customer.name}. In hoặc gửi phiếu cho khách.`
          ) : null
        }
      />
      {order.cancelledAt ? (
        <Alert tone="danger" className="print:hidden">
          <p>Đơn này đã huỷ, không tính vào nợ.</p>
          <p>
            Huỷ lúc {dateTimeVN(order.cancelledAt)}
            {order.cancelledBy ? `, người huỷ: ${order.cancelledBy}` : ""}
          </p>
        </Alert>
      ) : null}
      {short.length ? <StockPrompt orderId={order.id} lines={short} /> : null}
      <div className="grid gap-6 xl:grid-cols-3 xl:items-start xl:gap-8 print:block">
        <div className="xl:order-2 print:hidden">
          <ReceiptActions orderId={order.id} customerId={order.customer.id} fileName={receiptFileName(order, "pdf").replace(/\.pdf$/, "")} />
        </div>
        <div className="min-w-0 rounded-card bg-ground py-4 lift-card xl:col-span-2 print:py-0">
          <Receipt data={data} />
        </div>
      </div>
      <InvoiceBox order={order} invoice={await invoiceOfOrder(order.id)} />
      {cancelled ? null : (
        <DangerZone id="huy-don" title="Huỷ đơn" note="Dùng khi ghi nhầm hoặc khách trả hàng. Hàng trả về kho, đơn không tính vào nợ nữa, phiếu vẫn còn để xem lại.">
          <form action={cancelOrderAction}>
            <input type="hidden" name="id" value={order.id} />
            <ConfirmButton icon="ban" question={`Huỷ đơn ${code}? Hàng trả về kho, đơn không tính vào nợ nữa.`}>
              Huỷ đơn này
            </ConfirmButton>
          </form>
        </DangerZone>
      )}
    </>
  );
}
