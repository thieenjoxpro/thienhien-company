// Sổ tiền: từng khoản thu trong một ngày, và cộng theo ngày trong một khoảng. Ngày theo giờ Việt Nam.
// Khoản không ghi cách trả (thu trước khi có ô chọn) đứng riêng, không cộng vào tiền mặt: cộng vào thì đếm két sẽ lệch.
import type { PayMethod } from "@/lib/sales/order";
import { getDb } from "../db";
import { iso, LIVE_PAYMENTS, vnMidnight } from "./sql";

const DAY = (column: string) => `to_char(${column} AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD')`;

interface DayPayment {
  id: number;
  at: string;
  amount: number;
  method: PayMethod | null;
  note: string | null;
  user: string | null;
  orderId: number | null;
  customerId: number;
  customer: string;
}

/** Các khoản thu trong ngày yyyy-mm-dd, mới nhất trước. Khoản trả ngay của đơn đã huỷ không tính. */
export async function dayPayments(day: string): Promise<DayPayment[]> {
  const rows = await (await getDb()).query<Omit<DayPayment, "at"> & { at: unknown }>(
    `SELECT p.id, p.created_at AS at, p.amount::float8 AS amount, p.method, p.note, p.created_by AS "user", p.order_id AS "orderId",
       p.customer_id AS "customerId", (SELECT name FROM customers WHERE id = p.customer_id) AS customer
     FROM ${LIVE_PAYMENTS} AND p.created_at >= ${vnMidnight("$1")} AND p.created_at < ${vnMidnight("($1::date + 1)")}
     ORDER BY p.created_at DESC, p.id DESC`,
    [day],
  );
  return rows.map((r) => ({ ...r, at: iso(r.at) ?? "" }));
}

export interface CancelledMoney {
  /** Đơn bị huỷ; null là khoản trả nợ riêng bị huỷ. */
  orderId: number | null;
  customerId: number;
  customer: string;
  amount: number;
  method: PayMethod | null;
  /** Ngày bán hoặc ngày ghi khoản trả, yyyy-mm-dd. */
  on: string;
}

/**
 * Tiền đã ghi thu ở những ngày trước mà bị huỷ trong ngày này, theo đơn hoặc theo khoản trả nợ: khoản thu biến khỏi ngày
 * cũ nên két hôm nay có thể lệch. Chỉ để nhắc, vì máy không biết đã trả lại tiền thật hay chỉ ghi nhầm. Ghi và huỷ cùng
 * ngày thì không lệch.
 */
export async function cancelledPaid(day: string): Promise<CancelledMoney[]> {
  return (await getDb()).query<CancelledMoney & Record<string, unknown>>(
    `SELECT p.order_id AS "orderId", c.id AS "customerId", c.name AS customer, p.amount::float8 AS amount, p.method, ${DAY("p.created_at")} AS "on"
     FROM payments p LEFT JOIN orders o ON o.id = p.order_id JOIN customers c ON c.id = p.customer_id
     WHERE COALESCE(o.cancelled_at, p.cancelled_at) >= ${vnMidnight("$1")} AND COALESCE(o.cancelled_at, p.cancelled_at) < ${vnMidnight("($1::date + 1)")}
       AND p.created_at < ${vnMidnight("$1")}
     ORDER BY COALESCE(o.cancelled_at, p.cancelled_at) DESC, p.id DESC`,
    [day],
  );
}

export interface DayTotal {
  /** yyyy-mm-dd */
  day: string;
  orders: number;
  sold: number;
  cash: number;
  transfer: number;
  /** Thu nhưng không ghi cách trả. */
  unknown: number;
  spent: number;
}

/** Cộng theo từng ngày từ `from` tới trước `to`; chỉ những ngày có bán, thu hoặc chi, ngày cũ trước. */
export async function dailyTotals(from: string, to: string): Promise<DayTotal[]> {
  const db = await getDb();
  const within = (column: string) => `${column} >= ${vnMidnight("$1")} AND ${column} < ${vnMidnight("$2")}`;
  const [orders, paid, spent] = await Promise.all([
    db.query<Pick<DayTotal, "day" | "orders" | "sold">>(
      `SELECT ${DAY("created_at")} AS day, count(*)::int AS orders, sum(total)::float8 AS sold FROM orders WHERE cancelled_at IS NULL AND ${within("created_at")} GROUP BY 1`,
      [from, to],
    ),
    db.query<Pick<DayTotal, "day" | "cash" | "transfer" | "unknown">>(
      `SELECT ${DAY("p.created_at")} AS day,
         COALESCE(sum(p.amount) FILTER (WHERE p.method = 'tien-mat'), 0)::float8 AS cash,
         COALESCE(sum(p.amount) FILTER (WHERE p.method = 'chuyen-khoan'), 0)::float8 AS transfer,
         COALESCE(sum(p.amount) FILTER (WHERE p.method IS NULL), 0)::float8 AS unknown
       FROM ${LIVE_PAYMENTS} AND ${within("p.created_at")} GROUP BY 1`,
      [from, to],
    ),
    db.query<Pick<DayTotal, "day" | "spent">>(
      "SELECT to_char(spent_on, 'YYYY-MM-DD') AS day, sum(amount)::float8 AS spent FROM expenses WHERE cancelled_at IS NULL AND spent_on >= $1::date AND spent_on < $2::date GROUP BY 1",
      [from, to],
    ),
  ]);
  const days = new Map<string, DayTotal>();
  for (const part of [...orders, ...paid, ...spent]) {
    days.set(part.day, { ...(days.get(part.day) ?? { day: part.day, orders: 0, sold: 0, cash: 0, transfer: 0, unknown: 0, spent: 0 }), ...part });
  }
  return [...days.values()].toSorted((a, b) => a.day.localeCompare(b.day));
}
