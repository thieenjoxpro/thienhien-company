// Bán hàng: khách, tồn kho, đơn, thanh toán, sổ nợ. Chỉ chạy khi có database (DATABASE_URL).
// Tiền là số nguyên đồng (bigint trong database); mọi câu SELECT ép về float8 để pg và PGlite cùng trả number.
// Nợ của khách = nợ đầu kỳ (chuyển từ sổ tay) + tổng tiền các đơn chưa huỷ - tổng tiền đã trả (trừ khoản trả ngay của đơn đã huỷ).
// Nợ cũ của một đơn tính theo created_at < created_at của đơn; khoản trả ngay có created_at bằng của đơn.
import type { CustomerKind } from "@/lib/sales/types";
import { getDb } from "../db";
import { CUSTOMER_COLUMNS, iso, LIVE_PAYMENTS, type Query } from "./sql";

export const salesEnabled = () => Boolean(process.env.DATABASE_URL);

export interface Customer {
  id: number;
  name: string;
  phone: string | null;
  address: string | null;
  kind: CustomerKind;
  walkIn: boolean;
  /** Tên công ty và mã số thuế để xuất hoá đơn. */
  company: string | null;
  taxCode: string | null;
  area: string | null;
  email: string | null;
  note: string | null;
  openingDebt: number;
  /** Ngày chốt sổ tay của nợ đầu kỳ, yyyy-mm-dd giờ Việt Nam. */
  openingOn: string | null;
}

export interface CustomerWithDebt extends Customer {
  debt: number;
  orderCount: number;
  /** Tổng tiền các đơn còn hiệu lực. */
  bought: number;
  lastOrderAt: string | null;
}

/** Nợ của khách tính tới trước thời điểm `before` (không truyền: tới bây giờ). */
export async function debtOf(customerId: number, before?: string, q: Query | null = null): Promise<number> {
  const db = q ?? (await getDb());
  const params: unknown[] = [customerId];
  const cut = before ? (params.push(before), "AND created_at < $2") : "";
  const cutOpening = before ? "AND opening_at < $2" : "";
  const cutP = before ? "AND p.created_at < $2" : "";
  const [row] = await db.query<{ debt: number }>(
    `SELECT (
       COALESCE((SELECT opening_debt FROM customers WHERE id = $1 ${cutOpening}), 0)
       + COALESCE((SELECT sum(total) FROM orders WHERE customer_id = $1 AND cancelled_at IS NULL ${cut}), 0)
       - COALESCE((SELECT sum(p.amount) FROM ${LIVE_PAYMENTS} AND p.customer_id = $1 ${cutP}), 0)
     )::float8 AS debt`,
    params,
  );
  return row?.debt ?? 0;
}

export async function listCustomers(): Promise<CustomerWithDebt[]> {
  const rows = await (await getDb()).query<CustomerWithDebt & Record<string, unknown>>(
    `SELECT ${CUSTOMER_COLUMNS},
       (c.opening_debt + COALESCE(o.total, 0) - COALESCE(p.paid, 0))::float8 AS debt,
       COALESCE(o.n, 0)::int AS "orderCount", COALESCE(o.total, 0)::float8 AS bought, o.last AS "lastOrderAt"
     FROM customers c
     LEFT JOIN (SELECT customer_id, sum(total) AS total, count(*) AS n, max(created_at) AS last FROM orders WHERE cancelled_at IS NULL GROUP BY customer_id) o ON o.customer_id = c.id
     LEFT JOIN (SELECT p.customer_id, sum(p.amount) AS paid FROM ${LIVE_PAYMENTS} GROUP BY p.customer_id) p ON p.customer_id = c.id
     ORDER BY c.walk_in DESC, c.name`,
  );
  return rows.map((r) => ({ ...r, lastOrderAt: iso(r.lastOrderAt) }));
}

/** Khách hay mua nhất theo số đơn 60 ngày gần đây; Khách lẻ luôn đứng đầu. Thiếu thì thêm khách mới tạo gần đây. */
export async function frequentCustomerIds(limit = 8): Promise<number[]> {
  const rows = await (await getDb()).query<{ id: number }>(
    `SELECT c.id FROM customers c
     LEFT JOIN (SELECT customer_id, count(*) AS n, max(created_at) AS last FROM orders
                WHERE cancelled_at IS NULL AND created_at > now() - interval '60 days' GROUP BY customer_id) o ON o.customer_id = c.id
     ORDER BY c.walk_in DESC, COALESCE(o.n, 0) DESC, o.last DESC NULLS LAST, c.created_at DESC
     LIMIT $1`,
    [limit],
  );
  return rows.map((r) => r.id);
}

export async function getCustomer(id: number): Promise<Customer | null> {
  const [row] = await (await getDb()).query<Customer & Record<string, unknown>>(`SELECT ${CUSTOMER_COLUMNS} FROM customers c WHERE c.id = $1`, [id]);
  return row ?? null;
}
