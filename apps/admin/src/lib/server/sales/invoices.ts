// Hoá đơn: phần mềm này không phát hành hoá đơn. Xưởng xuất hoá đơn điện tử ở nơi đang dùng, rồi ghi số,
// ngày và file PDF vào đây để biết đơn nào đã xuất, đơn nào còn chờ. Mỗi đơn có tối đa một hoá đơn còn hiệu lực.
import { getDb } from "../db";
import { iso } from "./sql";

export interface WaitingInvoice {
  orderId: number;
  at: string;
  total: number;
  customerId: number;
  customerName: string;
  company: string | null;
  taxCode: string | null;
}

/** Đơn khách cần hoá đơn mà chưa ghi số hoá đơn, cũ trước. */
export async function waitingInvoices(): Promise<WaitingInvoice[]> {
  const rows = await (await getDb()).query<Omit<WaitingInvoice, "at"> & { at: unknown }>(
    `SELECT o.id AS "orderId", o.created_at AS at, o.total::float8 AS total, c.id AS "customerId", c.name AS "customerName", c.company, c.tax_code AS "taxCode"
     FROM orders o JOIN customers c ON c.id = o.customer_id
     WHERE o.invoice_wanted AND o.cancelled_at IS NULL AND NOT EXISTS (SELECT 1 FROM invoices i WHERE i.order_id = o.id AND i.removed_at IS NULL)
     ORDER BY o.created_at, o.id`,
  );
  return rows.map((r) => ({ ...r, at: iso(r.at) ?? "" }));
}

export interface Invoice {
  id: number;
  orderId: number;
  number: string;
  issuedOn: string;
  amount: number;
  hasFile: boolean;
  customerId: number;
  customerName: string;
  company: string | null;
  taxCode: string | null;
  orderCancelled: boolean;
}

const SELECT = `SELECT i.id, i.order_id AS "orderId", i.number, to_char(i.issued_on, 'YYYY-MM-DD') AS "issuedOn", i.amount::float8 AS amount, i.file IS NOT NULL AS "hasFile",
    c.id AS "customerId", c.name AS "customerName", c.company, c.tax_code AS "taxCode", o.cancelled_at IS NOT NULL AS "orderCancelled"
  FROM invoices i JOIN orders o ON o.id = i.order_id JOIN customers c ON c.id = o.customer_id WHERE i.removed_at IS NULL`;

const monthOf = (month: string) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : "");

/** Hoá đơn đã ghi, mới trước; `month` dạng yyyy-mm lọc theo ngày hoá đơn. Không truyền `limit` là lấy hết (file Excel). */
export async function listInvoices(month = "", limit: number | null = null): Promise<Invoice[]> {
  return (await getDb()).query<Invoice & Record<string, unknown>>(
    `${SELECT} AND ($1::text = '' OR to_char(i.issued_on, 'YYYY-MM') = $1) ORDER BY i.issued_on DESC, i.id DESC LIMIT $2`,
    [monthOf(month), limit],
  );
}

export async function countInvoices(month = ""): Promise<number> {
  const [row] = await (await getDb()).query<{ n: number }>("SELECT count(*)::int AS n FROM invoices WHERE removed_at IS NULL AND ($1::text = '' OR to_char(issued_on, 'YYYY-MM') = $1)", [monthOf(month)]);
  return row?.n ?? 0;
}

export async function invoiceOfOrder(orderId: number): Promise<Invoice | null> {
  const [row] = await (await getDb()).query<Invoice & Record<string, unknown>>(`${SELECT} AND i.order_id = $1`, [orderId]);
  return row ?? null;
}

/** Tên file PDF trong thư mục hoá đơn, để route tải file đọc. */
export async function invoiceFile(id: number): Promise<{ file: string; number: string } | null> {
  const [row] = await (await getDb()).query<{ file: string | null; number: string }>("SELECT file, number FROM invoices WHERE id = $1 AND removed_at IS NULL", [id]);
  return row?.file ? { file: row.file, number: row.number } : null;
}

export async function setInvoiceWanted(orderId: number, wanted: boolean): Promise<void> {
  await (await getDb()).query("UPDATE orders SET invoice_wanted = $2 WHERE id = $1 AND cancelled_at IS NULL", [orderId, wanted]);
}

/** Ghi hoá đơn cho đơn. Trả false khi đơn không có, đã huỷ, hoặc đã có hoá đơn. */
export async function saveInvoice(input: { orderId: number; number: string; issuedOn: string; amount: number; file: string | null }, user: string | null): Promise<boolean> {
  const rows = await (await getDb()).query(
    `INSERT INTO invoices (order_id, number, issued_on, amount, file, created_by)
     SELECT id, $2::text, $3::date, $4::bigint, $5::text, $6::text FROM orders WHERE id = $1 AND cancelled_at IS NULL
     ON CONFLICT (order_id) WHERE removed_at IS NULL DO NOTHING RETURNING id`,
    [input.orderId, input.number, input.issuedOn, input.amount, input.file, user],
  );
  return rows.length > 0;
}

/** Bỏ hoá đơn ghi nhầm: giữ lại dòng cũ và file để tra, đơn quay về trạng thái chờ. */
export async function removeInvoice(id: number, user: string | null): Promise<void> {
  await (await getDb()).query("UPDATE invoices SET removed_at = now(), removed_by = $2 WHERE id = $1 AND removed_at IS NULL", [id, user]);
}
