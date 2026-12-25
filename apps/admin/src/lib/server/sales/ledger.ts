// Thu nợ và sổ nợ luỹ kế của khách.
import { PAY_METHOD, receiptCode, type PayMethod } from "@/lib/sales/order";
import { getDb } from "../db";
import { LIVE_PAYMENTS } from "./sql";

export async function addPayment(customerId: number, amount: number, note: string | null, now = new Date(), user: string | null = null, method: PayMethod | null = null): Promise<void> {
  await (await getDb()).query("INSERT INTO payments (customer_id, amount, note, created_at, created_by, method) VALUES ($1, $2, $3, $4, $5, $6)", [
    customerId,
    amount,
    note?.trim() || null,
    now.toISOString(),
    user,
    method,
  ]);
}

export interface LedgerRow {
  date: string;
  text: string;
  orderId: number | null;
  /** Phát sinh nợ (tiền đơn, nợ đầu kỳ). */
  debit: number;
  /** Đã trả. */
  credit: number;
  balance: number;
}

/** Sổ nợ luỹ kế của khách, cũ trước mới sau. Đơn đã huỷ không vào sổ. */
export async function ledger(customerId: number): Promise<LedgerRow[]> {
  const rows = await (await getDb()).query<{ date: Date | string; kind: string; orderId: number | null; amount: number; note: string | null; method: PayMethod | null }>(
    `SELECT opening_at AS date, 'dau-ky' AS kind, NULL::integer AS "orderId", opening_debt::float8 AS amount, NULL AS note, NULL AS method
       FROM customers WHERE id = $1 AND opening_debt > 0
     UNION ALL
     SELECT created_at, 'don', id, total::float8, NULL, NULL
       FROM orders WHERE customer_id = $1 AND cancelled_at IS NULL
     UNION ALL
     SELECT p.created_at, 'tra', p.order_id, p.amount::float8, p.note, p.method FROM ${LIVE_PAYMENTS} AND p.customer_id = $1
     ORDER BY 1, 2`,
    [customerId],
  );
  let balance = 0;
  return rows.map((r) => {
    const isDebit = r.kind !== "tra";
    balance += isDebit ? r.amount : -r.amount;
    const code = r.orderId ? receiptCode(r.orderId) : "";
    const how = r.method ? `, ${PAY_METHOD[r.method].toLowerCase()}` : "";
    return {
      date: new Date(r.date).toISOString(),
      text: r.kind === "dau-ky" ? "Nợ cũ chuyển từ sổ tay" : isDebit ? `Mua hàng, phiếu ${code}` : r.orderId ? `Trả khi mua, phiếu ${code}${how}` : `${r.note ?? "Trả nợ"}${how}`,
      orderId: r.orderId,
      debit: isDebit ? r.amount : 0,
      credit: isDebit ? 0 : r.amount,
      balance,
    };
  });
}
