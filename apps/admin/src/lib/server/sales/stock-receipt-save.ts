// Lưu phiếu nhập kho (xưởng làm ra hoặc mua về).
import type { Product } from "catalogue/schema";
import { lineAmount } from "@/lib/sales/order";
import { cleanReceipt, receiptTotal, stockReceiptCode, validateReceipt, type ReceiptErrors, type StockReceiptInput } from "@/lib/sales/stock-receipt";
import { getDb } from "../db";
import type { Query } from "./sql";
import { addMove } from "./stock-moves";
import { getStockReceipt } from "./stock-receipts";

/** `again`: phiếu đã lưu từ lần bấm trước, lần này không ghi gì. */
export type CreateReceiptResult = { ok: true; id: number; again?: true } | { ok: false; errors: ReceiptErrors };

interface Saving {
  now?: Date;
  /** Ghi trong transaction đang mở. */
  outer?: Query;
  /** Khoá của lần ghi: gửi lại cùng khoá thì trả về phiếu đã lưu, không cộng kho lần hai. */
  key?: string | null;
}

/** Phiếu đã lưu với khoá này ở lần bấm trước mà trình duyệt không nhận được trả lời. */
async function savedBefore(input: StockReceiptInput, key: string): Promise<CreateReceiptResult | null> {
  const [row] = await (await getDb()).query<{ id: number }>("SELECT id FROM stock_receipts WHERE client_key = $1", [key]);
  const old = row ? await getStockReceipt(row.id) : null;
  if (!old) return null;
  const content = (r: { source: string; supplier: string | null; note: string | null; lines: StockReceiptInput["lines"] }) =>
    JSON.stringify([r.source, r.supplier?.trim() || "", r.note?.trim() || "", r.lines.map((l) => [l.sku, Math.round(l.quantity * 1000), l.unitCost])]);
  if (!old.cancelledAt && content(old) === content(input)) return { ok: true, id: old.id, again: true };
  return { ok: false, errors: { saved: `Lần bấm trước đã lưu thành phiếu ${stockReceiptCode(old.id)}, chưa có phần sửa sau đó. Phiếu đó sai thì mở Phiếu nhập để huỷ. Bấm nút lần nữa là lưu thêm một phiếu.` } };
}

/**
 * Lưu phiếu nhập trong một transaction: phiếu, các dòng, phát sinh trong sổ kho. Tên, đơn vị lấy từ catalogue lúc nhập
 * để đổi tên sản phẩm sau này không sửa phiếu cũ. Tổng tiền máy chủ tự tính.
 */
export async function createStockReceipt(raw: StockReceiptInput, products: Product[], user: string | null, { now = new Date(), outer, key = null }: Saving = {}): Promise<CreateReceiptResult> {
  const input = cleanReceipt(raw);
  const before = key ? await savedBefore(input, key) : null;
  if (before) return before;
  const errors = validateReceipt(input);
  const bySku = new Map(products.map((p) => [p.sku, p]));
  const lines = input.lines.flatMap((line, i) => {
    const product = bySku.get(line.sku);
    if (!product) errors[`line-${i}-quantity`] ??= "Mặt hàng này không còn trong danh sách.";
    return product ? [{ ...line, product }] : [];
  });
  if (Object.keys(errors).length) return { ok: false, errors };

  const createdAt = now.toISOString();
  const write = async (tx: Query) => {
    const [receipt] = await tx.query<{ id: number }>(
      "INSERT INTO stock_receipts (created_at, source, supplier, note, total, created_by, client_key) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (client_key) DO NOTHING RETURNING id",
      [createdAt, input.source, input.supplier.trim() || null, input.note.trim() || null, receiptTotal(input.lines), user, key],
    );
    if (!receipt) return null;
    for (const [i, { product, ...line }] of lines.entries()) {
      await tx.query(
        "INSERT INTO stock_receipt_items (receipt_id, line, sku, name, unit, quantity, unit_cost, amount) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
        [receipt.id, i + 1, line.sku, product.name, product.unit, line.quantity, line.unitCost, lineAmount(line.quantity, line.unitCost)],
      );
      await addMove(tx, { sku: line.sku, quantity: line.quantity, kind: input.source, receiptId: receipt.id, user, at: createdAt });
    }
    return receipt.id;
  };
  const id = await (outer ? write(outer) : (await getDb()).transaction(write));
  if (id !== null) return { ok: true, id };
  const saved = key ? await savedBefore(input, key) : null;
  if (!saved) throw new Error("Không tạo được phiếu nhập");
  return saved;
}
