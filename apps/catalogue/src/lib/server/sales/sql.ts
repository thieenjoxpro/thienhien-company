// Mảnh SQL dùng chung của phần bán hàng.
import type { Db } from "../db";

export type Query = Pick<Db, "query">;

export const CUSTOMER_COLUMNS = `c.id, c.name, c.phone, c.address, c.kind, c.walk_in AS "walkIn", c.company, c.tax_code AS "taxCode", c.area, c.email, c.note,
  c.opening_debt::float8 AS "openingDebt", to_char(c.opening_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS "openingOn"`;

// Khoản thanh toán còn hiệu lực: trả nợ riêng, hoặc trả ngay của đơn chưa huỷ
export const LIVE_PAYMENTS = "payments p LEFT JOIN orders po ON po.id = p.order_id WHERE (p.order_id IS NULL OR po.cancelled_at IS NULL)";

/** Nửa đêm giờ Việt Nam của một ngày yyyy-mm-dd (tham số `$n`), thành timestamptz. */
export const vnMidnight = (param: string) => `(${param}::date)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'`;

export const iso = (value: unknown) => (value ? new Date(value as string).toISOString() : null);

/** Ngày yyyy-mm-dd hợp lệ (loại 2026-02-31). */
export function isDay(text: string | null | undefined): text is string {
  if (!text || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}
