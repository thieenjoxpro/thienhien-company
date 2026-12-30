import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/guard";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelStockReceiptAction } from "@/actions/stock";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { Card, DangerZone } from "@/components/ui/Card";
import { Money } from "@/components/ui/Money";
import { PageHead } from "@/components/ui/PageHead";
import { Alert } from "@/components/ui/Status";
import { cn } from "catalogue/cn";
import { formatNumber, formatPrice } from "@thien-hien/shared";
import { dateTimeVN } from "@/lib/sales/dates";
import { SOURCE_LABEL, stockReceiptCode } from "@/lib/sales/stock-receipt";
import { salesEnabled } from "@/lib/server/sales/customers";
import { getStockReceipt } from "@/lib/server/sales/stock-receipts";

export const metadata: Metadata = { title: "Phiếu nhập kho" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

// Xem phiếu nhập sau khi lưu (?moi=1, kèm ?lai=1 khi phiếu đã lưu từ lần bấm trước) hoặc khi mở lại; nhập nhầm thì huỷ phiếu, tồn trừ lại.
export default async function StockReceiptPage({ params, searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const receipt = await getStockReceipt(Number((await params).id));
  if (!receipt) notFound();
  const code = stockReceiptCode(receipt.id);
  const bought = receipt.source === "mua-ve"; // hàng xưởng làm ra không có giá nhập
  const wide = bought && "hidden sm:table-cell"; // điện thoại: số lượng và giá nhập xuống dưới tên hàng như phiếu bán
  const { moi, lai } = await searchParams;
  const fresh = moi !== undefined;
  return (
    <>
      <PageHead
        title={fresh ? "Đã nhập kho" : `Phiếu nhập ${code}`}
        back={{ href: "/kho/phieu-nhap", label: "Phiếu nhập kho" }}
        meta={
          <>
            {SOURCE_LABEL[receipt.source]}
            {receipt.supplier ? ` từ ${receipt.supplier}` : ""}, <span className="whitespace-nowrap">{dateTimeVN(receipt.createdAt)}</span>
            {receipt.createdBy ? `, người ghi: ${receipt.createdBy}` : ""}
          </>
        }
        notice={fresh ? (lai ? `Phiếu ${code} đã lưu từ ${dateTimeVN(receipt.createdAt)}, lần bấm vừa rồi không cộng thêm vào kho.` : `Đã lưu phiếu ${code}, số tồn đã cộng thêm.`) : null}
      >
        <Button variant="primary" icon="plus" asChild>
          <Link href="/kho/nhap">Nhập phiếu khác</Link>
        </Button>
      </PageHead>
      {receipt.cancelledAt ? (
        <Alert tone="danger">
          Phiếu này đã huỷ lúc {dateTimeVN(receipt.cancelledAt)}, số tồn đã trừ lại{receipt.cancelledBy ? ` (${receipt.cancelledBy})` : ""}.
        </Alert>
      ) : null}
      <Card className="flex flex-col gap-4">
        <table className="w-full border-collapse tabular-nums">
          <thead>
            <tr className="border-b border-line text-left text-ink-muted">
              <th scope="col" className="pr-3 pb-3 font-semibold">Mặt hàng</th>
              <th scope="col" className={cn("num-end pb-3 font-semibold sm:pr-3", wide)}>Số lượng</th>
              {bought ? <th scope="col" className="num-end hidden pr-3 pb-3 font-semibold sm:table-cell">Giá nhập</th> : null}
              {bought ? <th scope="col" className="num-end pb-3 font-semibold">Thành tiền</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {receipt.lines.map((l) => (
              <tr key={l.line} className="align-top">
                <td className="py-3 pr-3 wrap-anywhere">
                  <Link href={`/kho/mat-hang/${encodeURIComponent(l.sku)}`} className="font-semibold underline underline-offset-4">
                    {l.name}
                  </Link>
                  <span className="block text-ink-muted">{l.sku}</span>
                  {bought ? (
                    <span className="block text-ink-muted sm:hidden">
                      {formatNumber(l.quantity)} {l.unit}
                      {l.unitCost ? (
                        <>
                          {" "}
                          × <Money value={l.unitCost} />
                        </>
                      ) : (
                        ", không ghi giá"
                      )}
                    </span>
                  ) : null}
                </td>
                <td className={cn("num-end py-3 whitespace-nowrap sm:pr-3", wide)}>
                  {formatNumber(l.quantity)} {l.unit}
                </td>
                {bought ? <td className="num-end hidden py-3 pr-3 whitespace-nowrap sm:table-cell">{l.unitCost ? formatPrice(l.unitCost) : "Không ghi"}</td> : null}
                {bought ? <td className="num-end py-3 font-semibold whitespace-nowrap">{l.unitCost ? formatPrice(l.amount) : ""}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
        {bought ? (
          <p className="flex flex-wrap items-baseline justify-between gap-x-6 border-t border-line pt-4 text-heading tabular-nums">
            <span>Tiền hàng</span>
            <Money value={receipt.total} />
          </p>
        ) : null}
        {receipt.note ? <p className="border-t border-line pt-4">Ghi chú: {receipt.note}</p> : null}
      </Card>
      {receipt.cancelledAt ? null : (
        <DangerZone id="huy-phieu" title="Huỷ phiếu nhập" note="Dùng khi nhập nhầm. Số tồn trừ lại đúng số đã nhập, phiếu vẫn còn để xem lại.">
          <form action={cancelStockReceiptAction}>
            <input type="hidden" name="id" value={receipt.id} />
            <ConfirmButton icon="ban" question={`Huỷ phiếu nhập ${code}? Số tồn sẽ trừ lại đúng số đã nhập.`}>
              Huỷ phiếu nhập này
            </ConfirmButton>
          </form>
        </DangerZone>
      )}
    </>
  );
}
