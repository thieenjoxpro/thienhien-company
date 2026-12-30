// Danh sách đơn có lọc theo ngày (giờ Việt Nam), trạng thái, khách, chữ tìm.
import { matchCustomer } from "@/lib/sales/search";
import { getDb } from "../db";
import { isDay, iso, vnMidnight } from "./sql";

export interface OrderFilter {
  q?: string;
  from?: string; // yyyy-mm-dd, giờ Việt Nam
  to?: string;
  status?: "" | "ok" | "huy";
  customerId?: number;
}

export interface OrderRow {
  id: number;
  createdAt: string;
  customerName: string;
  customerId: number;
  total: number;
  paid: number;
  lineCount: number;
  cancelled: boolean;
}

const MAX_ID = 2_147_483_647;

/** Số phiếu gõ ở ô tìm: PH000123, 000123 hoặc 123. 0 khi chữ gõ không phải số phiếu. */
function receiptNumber(text: string): number {
  const id = /^(?:ph)?\s*(\d+)$/i.test(text) ? Number(text.replace(/\D/g, "")) : 0;
  return id <= MAX_ID ? id : 0;
}

type Params = Record<string, string | string[] | undefined> | URLSearchParams;

/** Bộ lọc từ query (?q=&from=&to=&status=&khach=): trang danh sách đơn và file Excel dùng cùng một cách đọc. */
export function orderFilterFrom(params: Params): Required<OrderFilter> {
  const get = (key: string) => {
    const value = params instanceof URLSearchParams ? params.get(key) : params[key];
    return typeof value === "string" ? value.trim() : "";
  };
  const status = get("status");
  const customerId = Number(get("khach"));
  return {
    q: get("q").slice(0, 60),
    from: isDay(get("from")) ? get("from") : "",
    to: isDay(get("to")) ? get("to") : "",
    status: status === "ok" || status === "huy" ? status : "",
    customerId: Number.isInteger(customerId) && customerId > 0 && customerId <= MAX_ID ? customerId : 0,
  };
}

interface Where {
  sql: string;
  params: unknown[];
  /** Đúng số phiếu đang tìm thì đứng đầu, dù là đơn cũ. */
  first: string;
}

/** Điều kiện lọc, chỉ dùng cột của orders (bí danh o). Tên không dấu thì SQL không so được, nên tìm khách trước rồi lọc đơn theo mã khách. */
async function whereOf(filter: OrderFilter): Promise<Where> {
  const where: string[] = [];
  const params: unknown[] = [];
  const param = (value: unknown) => `$${params.push(value)}`;
  if (isDay(filter.from)) where.push(`o.created_at >= ${vnMidnight(param(filter.from))}`);
  if (isDay(filter.to)) where.push(`o.created_at < ((${param(filter.to)}::date) + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'`);
  if (filter.status === "ok") where.push("o.cancelled_at IS NULL");
  if (filter.status === "huy") where.push("o.cancelled_at IS NOT NULL");
  if (filter.customerId) where.push(`o.customer_id = ${param(filter.customerId)}`);
  const q = filter.q?.trim() ?? "";
  let first = "";
  if (q) {
    const customers = await (await getDb()).query<{ id: number; name: string; phone: string | null }>("SELECT id, name, phone FROM customers");
    const ids = customers.filter((c) => matchCustomer(c, q)).map((c) => c.id);
    const isReceipt = `o.id = ${param(receiptNumber(q))}::int`;
    where.push(`(o.customer_id = ANY(${param(ids)}::int[]) OR ${isReceipt})`);
    first = `(${isReceipt}) DESC,`;
  }
  return { sql: where.length ? `WHERE ${where.join(" AND ")}` : "", params, first };
}

async function rowsOf({ sql, params, first }: Where, limit: number | null): Promise<OrderRow[]> {
  const rows = await (await getDb()).query<Omit<OrderRow, "createdAt"> & { createdAt: unknown }>(
    `SELECT o.id, o.created_at AS "createdAt", c.name AS "customerName", c.id AS "customerId",
       o.total::float8 AS total, o.paid::float8 AS paid, o.cancelled_at IS NOT NULL AS cancelled,
       (SELECT count(*)::int FROM order_items i WHERE i.order_id = o.id) AS "lineCount"
     FROM orders o JOIN customers c ON c.id = o.customer_id
     ${sql} ORDER BY ${first} o.created_at DESC, o.id DESC LIMIT $${params.length + 1}`,
    [...params, limit],
  );
  return rows.map((r) => ({ ...r, createdAt: iso(r.createdAt) ?? "" }));
}

/** Đơn khớp bộ lọc, mới trước. Không truyền `limit` là lấy hết (file Excel). */
export async function listOrders(filter: OrderFilter = {}, limit: number | null = null): Promise<OrderRow[]> {
  return rowsOf(await whereOf(filter), limit);
}

export interface OrderPage {
  orders: OrderRow[];
  /** Số đơn khớp bộ lọc, gồm cả đơn đã huỷ. */
  count: number;
  cancelled: number;
  /** Tổng tiền các đơn còn hiệu lực. */
  sold: number;
}

/** Các đơn mới nhất kèm tổng của cả bộ lọc, không phải tổng của phần đang hiện. */
export async function orderPage(filter: OrderFilter, limit: number): Promise<OrderPage> {
  const where = await whereOf(filter);
  const [orders, [sum]] = await Promise.all([
    rowsOf(where, limit),
    (await getDb()).query<Omit<OrderPage, "orders">>(
      `SELECT count(*)::int AS count, (count(*) FILTER (WHERE o.cancelled_at IS NOT NULL))::int AS cancelled,
         COALESCE(sum(o.total) FILTER (WHERE o.cancelled_at IS NULL), 0)::float8 AS sold
       FROM orders o ${where.sql}`,
      where.params,
    ),
  ]);
  return { orders, count: sum?.count ?? 0, cancelled: sum?.cancelled ?? 0, sold: sum?.sold ?? 0 };
}
