import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/guard";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelStockReceiptAction } from "@/actions/stock";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "catalogue/ui/Button";
import { cn } from "catalogue/cn";
import { formatNumber, formatPrice } from "@thien-hien/shared";
import { dateTimeVN } from "@/lib/sales/dates";
import { SOURCE_LABEL, stockReceiptCode } from "@/lib/sales/stock-receipt";
import { salesEnabled } from "@/lib/server/sales/customers";
import { getStockReceipt } from "@/lib/server/sales/stock-receipts";

export const metadata: Metadata = { title: "Phiếu nhập kho" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

// Xem phiếu nhập sau khi lưu (?moi=1) hoặc khi mở lại; nhập nhầm thì huỷ phiếu, tồn trừ lại.
export default async function StockReceiptPage({ params, searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const receipt = await getStockReceipt(Number((await params).id));
  if (!receipt) notFound();
  const code = stockReceiptCode(receipt.id);
  const bought = receipt.source === "mua-ve"; // hàng xưởng làm ra không có giá nhập
  const fresh = (await searchParams).moi !== undefined;
  return (
    <div className="flex flex-col gap-8 text-sale">
      <div className="flex flex-col gap-2">
        <h1 className="text-h2">{fresh ? "Đã nhập kho" : `Phiếu nhập ${code}`}</h1>
        {fresh ? (
          <p role="status" className="text-sale-lg font-semibold text-success">
            Đã lưu phiếu {code}, số tồn đã cộng thêm.
          </p>
        ) : null}
        {receipt.cancelledAt ? <p className="text-sale-lg font-semibold text-danger">Phiếu này đã huỷ lúc {dateTimeVN(receipt.cancelledAt)}, số tồn đã trừ lại{receipt.cancelledBy ? ` (${receipt.cancelledBy})` : ""}.</p> : null}
        <p>
          {code} · {dateTimeVN(receipt.createdAt)} · {SOURCE_LABEL[receipt.source]}
          {receipt.supplier ? ` từ ${receipt.supplier}` : ""}
          {receipt.createdBy ? ` · người ghi: ${receipt.createdBy}` : ""}
        </p>
        {receipt.note ? <p>Ghi chú: {receipt.note}</p> : null}
      </div>
      <div className="overflow-x-auto">
        <table className={cn("w-full border-collapse tabular-nums", bought && "min-w-xl")}>
          <thead>
            <tr className="border-b-2 border-ink text-left">
              <th scope="col" className="py-2 pr-3">Mặt hàng</th>
              <th scope="col" className="py-2 pr-3 num-end">Số lượng</th>
              {bought ? <th scope="col" className="py-2 pr-3 num-end">Giá nhập</th> : null}
              {bought ? <th scope="col" className="py-2 num-end">Thành tiền</th> : null}
            </tr>
          </thead>
          <tbody>
            {receipt.lines.map((l) => (
              <tr key={l.line} className="border-b border-line">
                <td className="py-3 pr-3">
                  <Link href={`/kho/mat-hang/${encodeURIComponent(l.sku)}`} className="underline underline-offset-4">
                    {l.name}
                  </Link>
                  <span className="block text-ink-soft">{l.sku}</span>
                </td>
                <td className="py-3 pr-3 num-end">
                  {formatNumber(l.quantity)} {l.unit}
                </td>
                {bought ? <td className="py-3 pr-3 num-end">{l.unitCost ? formatPrice(l.unitCost) : "Không ghi"}</td> : null}
                {bought ? <td className="py-3 num-end">{l.unitCost ? formatPrice(l.amount) : ""}</td> : null}
              </tr>
            ))}
          </tbody>
          {bought ? (
            <tfoot>
              <tr>
                <th scope="row" colSpan={3} className="pt-4 pr-3 num-end text-sale-lg">
                  Tiền hàng
                </th>
                <td className="pt-4 num-end text-sale-lg font-bold">{formatPrice(receipt.total)}</td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
      <div className="flex flex-wrap gap-3 border-t border-line pt-6">
        <Button variant="dark" size="sale" asChild>
          <Link href="/kho/nhap">Nhập phiếu khác</Link>
        </Button>
        <Button variant="outline" size="sale" asChild>
          <Link href="/kho/phieu-nhap">Xem phiếu nhập</Link>
        </Button>
        {!receipt.cancelledAt ? (
          <form action={cancelStockReceiptAction}>
            <input type="hidden" name="id" value={receipt.id} />
            <ConfirmButton question={`Huỷ phiếu nhập ${code}? Số tồn sẽ trừ lại đúng số đã nhập.`}>Huỷ phiếu nhập này</ConfirmButton>
          </form>
        ) : null}
      </div>
    </div>
  );
}
