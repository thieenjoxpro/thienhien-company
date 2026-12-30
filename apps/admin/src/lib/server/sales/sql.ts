// Mảnh SQL dùng chung của phần bán hàng.
import type { Db } from "../db";

export type Query = Pick<Db, "query">;

export const CUSTOMER_COLUMNS = `c.id, c.name, c.phone, c.address, c.kind, c.walk_in AS "walkIn", c.company, c.tax_code AS "taxCode", c.area, c.email, c.note,
  c.opening_debt::float8 AS "openingDebt", to_char(c.opening_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS "openingOn"`;

// Khoản thanh toán còn hiệu lực: trả nợ riêng chưa huỷ, hoặc trả ngay của đơn chưa huỷ
export const LIVE_PAYMENTS = "payments p LEFT JOIN orders po ON po.id = p.order_id WHERE p.cancelled_at IS NULL AND (p.order_id IS NULL OR po.cancelled_at IS NULL)";

/** Nửa đêm giờ Việt Nam của một ngày yyyy-mm-dd (tham số `$n`), thành timestamptz. */
export const vnMidnight = (param: string) => `(${param}::date)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'`;

export const iso = (value: unknown) => (value ? new Date(value as string).toISOString() : null);

/** Ngày yyyy-mm-dd hợp lệ (loại 2026-02-31). */
export function isDay(text: string | null | undefined): text is string {
  if (!text || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

/** Kết quả ghi có khoá: "moi" vừa ghi; "da-ghi" lần bấm trước đã ghi đúng nội dung này; "khac" lần bấm trước đã ghi nhưng nội dung khác. */
export type Written = "moi" | "da-ghi" | "khac";

/**
 * Chèn một dòng vào bảng có cột client_key, gửi lại cùng khoá thì không ghi lần hai. `content` là phần so để biết
 * người dùng có sửa gì sau lần bấm trước, `extra` là phần không so (người ghi, giờ ghi). Tên cột chỉ lấy từ code.
 */
export async function writeOnce(db: Query, table: "payments" | "expenses", content: Record<string, string | number | null>, extra: Record<string, string | null>, key: string | null): Promise<Written> {
  const row = { ...content, ...extra, client_key: key };
  const columns = Object.keys(row);
  const [added] = await db.query<{ id: number }>(
    `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map((_, i) => `$${i + 1}`).join(", ")}) ON CONFLICT (client_key) DO NOTHING RETURNING id`,
    Object.values(row),
  );
  if (added) return "moi";
  const same = Object.keys(content).map((column, i) => `${column} IS NOT DISTINCT FROM $${i + 2}`);
  const [old] = await db.query<{ same: boolean }>(`SELECT cancelled_at IS NULL AND ${same.join(" AND ")} AS same FROM ${table} WHERE client_key = $1`, [key, ...Object.values(content)]);
  return old?.same ? "da-ghi" : "khac";
}
