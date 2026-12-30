// Nhập kho theo đơn: đơn bán nhiều hơn số đang có thì trang phiếu hỏi có nhập luôn phần thiếu không.
import type { Product } from "catalogue/schema";
import { receiptCode } from "@/lib/sales/order";
import { getDb } from "../db";
import type { Query } from "./sql";
import { createStockReceipt } from "./stock-receipt-save";

export interface ShortLine {
  sku: string;
  name: string;
  unit: string;
  quantity: number;
}

/**
 * Các món của đơn đang âm kho và số cần nhập: phần thiếu, nhiều nhất bằng số đã bán trong đơn.
 * Hàng chưa nhập kho lần nào thì đúng bằng số lượng trên đơn. Đơn đã huỷ thì không thiếu gì.
 */
export async function shortOfOrder(orderId: number, q: Query | null = null): Promise<ShortLine[]> {
  if (!Number.isInteger(orderId) || orderId <= 0 || orderId > 2_147_483_647) return [];
  return (q ?? (await getDb())).query<ShortLine & Record<string, unknown>>(
    `SELECT i.sku, min(i.name) AS name, min(i.unit) AS unit, LEAST(sum(i.quantity), -s.quantity)::float8 AS quantity
     FROM order_items i JOIN orders o ON o.id = i.order_id
       JOIN (SELECT sku, sum(quantity) AS quantity FROM stock_moves GROUP BY sku) s ON s.sku = i.sku
     WHERE i.order_id = $1 AND o.cancelled_at IS NULL AND s.quantity < 0
     GROUP BY i.sku, s.quantity ORDER BY min(i.line)`,
    [orderId],
  );
}

/** Lập phiếu nhập "Xưởng làm ra" cho phần thiếu. Tính lại trong lúc khoá: bấm hai lần chỉ có một phiếu. Trả null khi không còn thiếu. */
export async function receiveForOrder(orderId: number, products: Product[], user: string | null): Promise<{ id: number; count: number } | null> {
  return (await getDb()).transaction(async (tx) => {
    await tx.query("SELECT pg_advisory_xact_lock(hashtext('nhap-theo-don'))");
    const lines = (await shortOfOrder(orderId, tx)).map(({ sku, quantity }) => ({ sku, quantity, unitCost: 0 }));
    if (!lines.length) return null;
    const result = await createStockReceipt({ source: "xuong-lam", supplier: "", note: `Theo đơn ${receiptCode(orderId)}`, lines }, products, user, { outer: tx });
    if (!result.ok) throw new Error(`Không lập được phiếu nhập theo đơn ${orderId}: ${Object.values(result.errors).join(" ")}`);
    return { id: result.id, count: lines.length };
  });
}
