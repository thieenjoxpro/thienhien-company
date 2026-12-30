// Phiếu nhập kho (xưởng làm ra hoặc mua về): lưu, đọc, huỷ; mặt hàng và giá nhập gần đây cho form nhập.
import type { Product } from "catalogue/schema";
import { lineAmount } from "@/lib/sales/order";
import { cleanReceipt, receiptTotal, validateReceipt, type ReceiptErrors, type ReceiptSource, type StockReceiptInput } from "@/lib/sales/stock-receipt";
import { getDb } from "../db";
import { iso, type Query } from "./sql";
import { addMove } from "./stock-moves";

export type CreateReceiptResult = { ok: true; id: number } | { ok: false; errors: ReceiptErrors };

/**
 * Lưu phiếu nhập trong một transaction: phiếu, các dòng, phát sinh trong sổ kho. Tên, đơn vị lấy từ catalogue lúc nhập
 * để đổi tên sản phẩm sau này không sửa phiếu cũ. Tổng tiền máy chủ tự tính. `outer`: ghi trong transaction đang mở.
 */
export async function createStockReceipt(raw: StockReceiptInput, products: Product[], user: string | null, now = new Date(), outer: Query | null = null): Promise<CreateReceiptResult> {
  const input = cleanReceipt(raw);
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
      "INSERT INTO stock_receipts (created_at, source, supplier, note, total, created_by) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
      [createdAt, input.source, input.supplier.trim() || null, input.note.trim() || null, receiptTotal(input.lines), user],
    );
    if (!receipt) throw new Error("Không tạo được phiếu nhập");
    for (const [i, { product, ...line }] of lines.entries()) {
      await tx.query(
        "INSERT INTO stock_receipt_items (receipt_id, line, sku, name, unit, quantity, unit_cost, amount) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
        [receipt.id, i + 1, line.sku, product.name, product.unit, line.quantity, line.unitCost, lineAmount(line.quantity, line.unitCost)],
      );
      await addMove(tx, { sku: line.sku, quantity: line.quantity, kind: input.source, receiptId: receipt.id, user, at: createdAt });
    }
    return receipt.id;
  };
  return { ok: true, id: await (outer ? write(outer) : (await getDb()).transaction(write)) };
}

interface ReceiptLine {
  line: number;
  sku: string;
  name: string;
  unit: string;
  quantity: number;
  unitCost: number;
  amount: number;
}

export interface StockReceiptDetail {
  id: number;
  createdAt: string;
  source: ReceiptSource;
  supplier: string | null;
  note: string | null;
  total: number;
  createdBy: string | null;
  cancelledAt: string | null;
  cancelledBy: string | null;
  lines: ReceiptLine[];
}

export async function getStockReceipt(id: number): Promise<StockReceiptDetail | null> {
  if (!Number.isInteger(id) || id <= 0 || id > 2_147_483_647) return null;
  const db = await getDb();
  const [row] = await db.query<Record<string, unknown>>(
    `SELECT id, created_at AS "createdAt", source, supplier, note, total::float8 AS total, created_by AS "createdBy",
       cancelled_at AS "cancelledAt", cancelled_by AS "cancelledBy"
     FROM stock_receipts WHERE id = $1`,
    [id],
  );
  const createdAt = iso(row?.createdAt);
  if (!row || !createdAt) return null;
  const lines = await db.query<ReceiptLine & Record<string, unknown>>(
    `SELECT line, sku, name, unit, quantity::float8 AS quantity, unit_cost::float8 AS "unitCost", amount::float8 AS amount
     FROM stock_receipt_items WHERE receipt_id = $1 ORDER BY line`,
    [id],
  );
  return {
    id,
    createdAt,
    source: row.source as ReceiptSource,
    supplier: (row.supplier as string | null) ?? null,
    note: (row.note as string | null) ?? null,
    total: row.total as number,
    createdBy: (row.createdBy as string | null) ?? null,
    cancelledAt: iso(row.cancelledAt),
    cancelledBy: (row.cancelledBy as string | null) ?? null,
    lines,
  };
}

export interface StockReceiptSummary {
  id: number;
  createdAt: string;
  source: ReceiptSource;
  supplier: string | null;
  total: number;
  lineCount: number;
  cancelled: boolean;
}

/** Phiếu nhập mới nhất trước. */
export async function listStockReceipts(limit = 100): Promise<StockReceiptSummary[]> {
  const rows = await (await getDb()).query<Omit<StockReceiptSummary, "createdAt"> & { createdAt: Date | string }>(
    `SELECT r.id, r.created_at AS "createdAt", r.source, r.supplier, r.total::float8 AS total, r.cancelled_at IS NOT NULL AS cancelled,
       (SELECT count(*)::int FROM stock_receipt_items i WHERE i.receipt_id = r.id) AS "lineCount"
     FROM stock_receipts r ORDER BY r.created_at DESC, r.id DESC LIMIT $1`,
    [limit],
  );
  return rows.map((r) => ({ ...r, createdAt: iso(r.createdAt) ?? "" }));
}

export async function countStockReceipts(): Promise<number> {
  const [row] = await (await getDb()).query<{ n: number }>("SELECT count(*)::int AS n FROM stock_receipts");
  return row?.n ?? 0;
}

/** Huỷ phiếu nhập (nhập nhầm): giữ lại để tra, ghi phát sinh trừ lại đúng số đã cộng. Đã huỷ rồi thì thôi. */
export async function cancelStockReceipt(id: number, user: string | null = null): Promise<boolean> {
  return (await getDb()).transaction(async (tx) => {
    const [row] = await tx.query<{ id: number }>("UPDATE stock_receipts SET cancelled_at = now(), cancelled_by = $2 WHERE id = $1 AND cancelled_at IS NULL RETURNING id", [id, user]);
    if (!row) return false;
    await tx.query(
      "INSERT INTO stock_moves (sku, quantity, kind, receipt_id, created_by) SELECT sku, -quantity, 'huy-nhap', receipt_id, $2::text FROM stock_receipt_items WHERE receipt_id = $1 ORDER BY line",
      [id, user],
    );
    return true;
  });
}

/** Mặt hàng nhập gần đây nhất trước, để form nhập hiện sẵn ô chọn nhanh. */
export async function recentReceiptSkus(limit = 8): Promise<string[]> {
  const rows = await (await getDb()).query<{ sku: string }>(
    `SELECT i.sku FROM stock_receipt_items i JOIN stock_receipts r ON r.id = i.receipt_id
     WHERE r.cancelled_at IS NULL GROUP BY i.sku ORDER BY max(r.created_at) DESC LIMIT $1`,
    [limit],
  );
  return rows.map((r) => r.sku);
}

/** Giá nhập lần gần nhất của từng mặt hàng (bỏ dòng không ghi giá). */
export async function lastCosts(): Promise<Record<string, number>> {
  const rows = await (await getDb()).query<{ sku: string; cost: number }>(
    `SELECT DISTINCT ON (i.sku) i.sku, i.unit_cost::float8 AS cost
     FROM stock_receipt_items i JOIN stock_receipts r ON r.id = i.receipt_id
     WHERE r.cancelled_at IS NULL AND i.unit_cost > 0 ORDER BY i.sku, r.created_at DESC, r.id DESC`,
  );
  return Object.fromEntries(rows.map((r) => [r.sku, r.cost]));
}
