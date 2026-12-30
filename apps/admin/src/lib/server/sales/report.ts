// Tổng kết một tháng theo giờ Việt Nam: bán, thu về, chi, mặt hàng bán nhiều tiền nhất.
// Đây là tiền vào trừ tiền ra, không phải lãi: chưa tính giá vốn và tiền công.
import { getDb } from "../db";
import { LIVE_PAYMENTS, vnMidnight } from "./sql";

interface TopProduct {
  sku: string;
  name: string;
  unit: string;
  quantity: number;
  amount: number;
}

export interface MonthReport {
  sold: number;
  orders: number;
  paid: number;
  spent: number;
  /** Đơn của tháng này bị huỷ sau khi hết tháng: số của tháng đã đổi so với lúc xem cuối tháng. */
  cancelledLater: { count: number; total: number };
  /** Khoản trả nợ ghi trong tháng này bị huỷ sau khi hết tháng. */
  paidCancelledLater: { count: number; total: number };
  top: TopProduct[];
}

export async function monthReport(from: string, to: string): Promise<MonthReport> {
  const db = await getDb();
  const within = (column: string) => `${column} >= ${vnMidnight("$1")} AND ${column} < ${vnMidnight("$2")}`;
  const [[sold], [paid], [spent], [later], [paidLater], top] = await Promise.all([
    db.query<{ total: number; count: number }>(`SELECT COALESCE(sum(total), 0)::float8 AS total, count(*)::int AS count FROM orders WHERE cancelled_at IS NULL AND ${within("created_at")}`, [from, to]),
    db.query<{ total: number }>(`SELECT COALESCE(sum(p.amount), 0)::float8 AS total FROM ${LIVE_PAYMENTS} AND ${within("p.created_at")}`, [from, to]),
    db.query<{ total: number }>("SELECT COALESCE(sum(amount), 0)::float8 AS total FROM expenses WHERE cancelled_at IS NULL AND spent_on >= $1::date AND spent_on < $2::date", [from, to]),
    db.query<{ total: number; count: number }>(
      `SELECT COALESCE(sum(total), 0)::float8 AS total, count(*)::int AS count FROM orders WHERE cancelled_at >= ${vnMidnight("$2")} AND ${within("created_at")}`,
      [from, to],
    ),
    db.query<{ total: number; count: number }>(
      `SELECT COALESCE(sum(amount), 0)::float8 AS total, count(*)::int AS count FROM payments WHERE cancelled_at >= ${vnMidnight("$2")} AND ${within("created_at")}`,
      [from, to],
    ),
    db.query<TopProduct & Record<string, unknown>>(
      `SELECT i.sku, max(i.name) AS name, max(i.unit) AS unit, sum(i.quantity)::float8 AS quantity, sum(i.amount)::float8 AS amount
       FROM order_items i JOIN orders o ON o.id = i.order_id
       WHERE o.cancelled_at IS NULL AND ${within("o.created_at")} GROUP BY i.sku ORDER BY sum(i.amount) DESC, i.sku LIMIT 5`,
      [from, to],
    ),
  ]);
  const none = { count: 0, total: 0 };
  return { sold: sold?.total ?? 0, orders: sold?.count ?? 0, paid: paid?.total ?? 0, spent: spent?.total ?? 0, cancelledLater: later ?? none, paidCancelledLater: paidLater ?? none, top };
}
