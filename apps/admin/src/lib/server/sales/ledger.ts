// Thu nợ, huỷ khoản thu ghi nhầm và sổ nợ luỹ kế của khách.
import { PAY_METHOD, receiptCode, type PayMethod } from "@/lib/sales/order";
import { getDb } from "../db";
import { LIVE_PAYMENTS, writeOnce, type Written } from "./sql";

/** `key`: gửi lại cùng khoá thì không ghi lần hai. Trả kết quả của lần ghi (xem Written). */
export async function addPayment(customerId: number, amount: number, note: string | null, now = new Date(), user: string | null = null, method: PayMethod | null = null, key: string | null = null): Promise<Written> {
  return writeOnce(await getDb(), "payments", { customer_id: customerId, amount, note: note?.trim() || null, method }, { created_at: now.toISOString(), created_by: user }, key);
}

/** Huỷ khoản thu nợ ghi nhầm: giữ dòng để tra, không tính vào nợ nữa. Khoản trả khi mua thì huỷ theo đơn. Trả null khi không có gì để huỷ. */
export async function cancelPayment(id: number, user: string): Promise<{ customerId: number; amount: number } | null> {
  const [row] = await (await getDb()).query<{ customerId: number; amount: number }>(
    `UPDATE payments SET cancelled_at = now(), cancelled_by = $2 WHERE id = $1 AND order_id IS NULL AND cancelled_at IS NULL
     RETURNING customer_id AS "customerId", amount::float8 AS amount`,
    [id, user],
  );
  return row ?? null;
}

export interface LedgerRow {
  date: string;
  text: string;
  orderId: number | null;
  /** Khoản trả nợ riêng: huỷ được khi ghi nhầm. Khoản trả khi mua đi theo đơn nên để trống. */
  paymentId: number | null;
  /** Phát sinh nợ (tiền đơn, nợ đầu kỳ). */
  debit: number;
  /** Đã trả. */
  credit: number;
  balance: number;
}

/** Sổ nợ luỹ kế của khách, cũ trước mới sau. Đơn và khoản trả đã huỷ không vào sổ. */
export async function ledger(customerId: number): Promise<LedgerRow[]> {
  const rows = await (await getDb()).query<{ date: Date | string; kind: string; orderId: number | null; paymentId: number | null; amount: number; note: string | null; method: PayMethod | null }>(
    `SELECT opening_at AS date, 'dau-ky' AS kind, NULL::integer AS "orderId", NULL::integer AS "paymentId", opening_debt::float8 AS amount, NULL AS note, NULL AS method
       FROM customers WHERE id = $1 AND opening_debt > 0
     UNION ALL
     SELECT created_at, 'don', id, NULL, total::float8, NULL, NULL
       FROM orders WHERE customer_id = $1 AND cancelled_at IS NULL
     UNION ALL
     SELECT p.created_at, 'tra', p.order_id, CASE WHEN p.order_id IS NULL THEN p.id END, p.amount::float8, p.note, p.method FROM ${LIVE_PAYMENTS} AND p.customer_id = $1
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
      paymentId: r.paymentId,
      debit: isDebit ? r.amount : 0,
      credit: isDebit ? 0 : r.amount,
      balance,
    };
  });
}
