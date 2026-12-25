// Tin báo giá gửi khách qua Zalo, soạn từ đơn đang mở. Chỉ là chữ: không lưu đơn, không trừ kho, không ghi nợ.
import { formatNumber, formatPrice } from "@thien-hien/shared";
import { lineAmount } from "./order";
import { saleNumbers, type SaleState } from "./sale-state";
import type { SaleProduct } from "./types";

/** null khi còn dòng chưa có số lượng đúng. Hàng chưa có giá thì ghi "báo giá sau" và không có dòng tổng. */
export function quoteText(state: SaleState, products: Map<string, Pick<SaleProduct, "name" | "unit">>, shop: string, date: string): string | null {
  const { lines, discount, total } = saleNumbers(state);
  if (!lines.length || lines.some((line) => !(line.quantity > 0))) return null;
  const priced = lines.every((line) => line.unitPrice > 0);
  const rows = lines.map((line, i) => {
    const product = products.get(line.sku);
    const what = `${i + 1}. ${product?.name ?? line.sku} (${line.sku}): ${formatNumber(line.quantity)} ${product?.unit ?? ""}`.trim();
    return line.unitPrice > 0 ? `${what} x ${formatPrice(line.unitPrice)} = ${formatPrice(lineAmount(line.quantity, line.unitPrice))}` : `${what}, báo giá sau`;
  });
  return [
    `${shop} báo giá ngày ${date}:`,
    ...rows,
    ...(priced && discount > 0 ? [`Giảm giá: ${formatPrice(discount)}`] : []),
    ...(priced ? [`Tổng cộng: ${formatPrice(total)}`] : []),
    ...(state.note.trim() ? [`Ghi chú: ${state.note.trim()}`] : []),
  ].join("\n");
}
