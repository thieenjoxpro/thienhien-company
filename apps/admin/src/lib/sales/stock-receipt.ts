// Phiếu nhập kho: kiểm và tính tiền dùng chung cho form (client) và máy chủ. Không import thư viện nặng.
import { lineAmount } from "./order";

/** Hai nguồn nhập kho: xưởng làm ra (không có nơi nhập, giá nhập) và mua về. */
export type ReceiptSource = "xuong-lam" | "mua-ve";
export const SOURCE_LABEL: Record<ReceiptSource, string> = { "xuong-lam": "Xưởng làm ra", "mua-ve": "Mua về" };

export interface ReceiptLineInput {
  sku: string;
  quantity: number;
  /** Giá nhập mỗi đơn vị, đồng; 0 là không ghi giá. */
  unitCost: number;
}

export interface StockReceiptInput {
  source: ReceiptSource;
  supplier: string;
  note: string;
  lines: ReceiptLineInput[];
}

export type ReceiptErrors = Record<string, string>;

/** Hàng xưởng làm ra thì bỏ nơi nhập và giá nhập, kể cả khi đã lỡ gõ trước lúc đổi nguồn. */
export const cleanReceipt = (input: StockReceiptInput): StockReceiptInput =>
  input.source === "mua-ve" ? input : { ...input, supplier: "", lines: input.lines.map((l) => ({ ...l, unitCost: 0 })) };

const MAX_QUANTITY = 99_999_999_999; // numeric(14, 3)
const MAX_MONEY = 999_999_999_999;

/** Lỗi theo ô: `lines`, `supplier`, `note`, `line-<i>-quantity`, `line-<i>-cost`. */
export function validateReceipt(input: StockReceiptInput): ReceiptErrors {
  const errors: ReceiptErrors = {};
  if (!input.lines.length) errors.lines = "Chọn ít nhất một mặt hàng để nhập.";
  input.lines.forEach((line, i) => {
    const q = line.quantity;
    if (!Number.isFinite(q) || q <= 0) errors[`line-${i}-quantity`] = "Số lượng nhập phải lớn hơn 0.";
    else if (q > MAX_QUANTITY || Math.round(q * 1000) !== q * 1000) errors[`line-${i}-quantity`] = "Số lượng chưa đúng. Ví dụ: 120 hoặc 12,5.";
    if (!Number.isInteger(line.unitCost) || line.unitCost < 0 || line.unitCost > MAX_MONEY) errors[`line-${i}-cost`] = "Giá nhập chưa đúng.";
  });
  if (input.supplier.trim().length > 120) errors.supplier = "Tên nơi nhập tối đa 120 chữ.";
  if (input.note.trim().length > 200) errors.note = "Ghi chú tối đa 200 chữ.";
  return errors;
}

/** Tổng tiền hàng nhập: cộng thành tiền từng dòng (dòng không ghi giá là 0). */
export const receiptTotal = (lines: ReceiptLineInput[]): number => lines.reduce((sum, l) => sum + lineAmount(l.quantity, l.unitCost), 0);

/** Số phiếu nhập: PN000012 */
export const stockReceiptCode = (id: number): string => `PN${String(id).padStart(6, "0")}`;
