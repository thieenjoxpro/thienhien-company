// Đọc, huỷ đơn; lưu đơn ở order-save.ts. Tiền là số nguyên đồng; nợ cũ của đơn tính theo created_at < created_at của đơn.
import type { PayMethod } from "@/lib/sales/order";
import { getDb } from "../db";
import { debtOf, getCustomer, type Customer } from "./customers";
import { iso } from "./sql";

interface OrderLine {
  line: number;
  sku: string;
  name: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface OrderDetail {
  id: number;
  createdAt: string;
  subtotal: number;
  discount: number;
  total: number;
  paid: number;
  /** Cách trả của số tiền trả ngay; null: chưa trả gì hoặc đơn cũ không ghi. */
  method: PayMethod | null;
  note: string | null;
  createdBy: string | null;
  cancelledAt: string | null;
  cancelledBy: string | null;
  invoiceWanted: boolean;
  customer: Customer;
  lines: OrderLine[];
  /** Nợ trước đơn này (chỉ tính phát sinh trước created_at của đơn). */
  debtBefore: number;
}

export async function getOrder(id: number): Promise<OrderDetail | null> {
  if (!Number.isInteger(id) || id <= 0 || id > 2_147_483_647) return null;
  const db = await getDb();
  const [row] = await db.query<Record<string, unknown>>(
    `SELECT o.id, o.created_at AS "createdAt", o.subtotal::float8 AS subtotal, o.discount::float8 AS discount, o.total::float8 AS total,
       o.paid::float8 AS paid, o.note, o.created_by AS "createdBy", o.cancelled_at AS "cancelledAt", o.cancelled_by AS "cancelledBy",
       o.invoice_wanted AS "invoiceWanted", o.customer_id AS "customerId",
       (SELECT method FROM payments WHERE order_id = o.id ORDER BY id LIMIT 1) AS method
     FROM orders o WHERE o.id = $1`,
    [id],
  );
  if (!row) return null;
  const customer = await getCustomer(row.customerId as number);
  const createdAt = iso(row.createdAt);
  if (!customer || !createdAt) return null;
  const lines = await db.query<OrderLine & Record<string, unknown>>(
    `SELECT line, sku, name, unit, quantity::float8 AS quantity, unit_price::float8 AS "unitPrice", amount::float8 AS amount
     FROM order_items WHERE order_id = $1 ORDER BY line`,
    [id],
  );
  return {
    id,
    createdAt,
    subtotal: row.subtotal as number,
    discount: row.discount as number,
    total: row.total as number,
    paid: row.paid as number,
    method: (row.method as PayMethod | null) ?? null,
    note: (row.note as string | null) ?? null,
    createdBy: (row.createdBy as string | null) ?? null,
    cancelledAt: iso(row.cancelledAt),
    cancelledBy: (row.cancelledBy as string | null) ?? null,
    invoiceWanted: Boolean(row.invoiceWanted),
    customer,
    lines,
    debtBefore: await debtOf(customer.id, createdAt, db),
  };
}

/** Huỷ đơn: giữ lại để tra, không tính vào nợ, trả hàng về kho. Đã huỷ rồi thì thôi. */
export async function cancelOrder(id: number, user: string | null = null): Promise<boolean> {
  return (await getDb()).transaction(async (tx) => {
    const [row] = await tx.query<{ id: number }>("UPDATE orders SET cancelled_at = now(), cancelled_by = $2 WHERE id = $1 AND cancelled_at IS NULL RETURNING id", [id, user]);
    if (!row) return false;
    await tx.query("INSERT INTO stock_moves (sku, quantity, kind, order_id, created_by) SELECT sku, quantity, 'huy-don', order_id, $2::text FROM order_items WHERE order_id = $1 ORDER BY line", [id, user]);
    return true;
  });
}
