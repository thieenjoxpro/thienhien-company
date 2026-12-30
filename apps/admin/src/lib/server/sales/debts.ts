// Sổ công nợ: mọi khách còn nợ, tuổi nợ, lần trả gần nhất, ngày hẹn trả.
import { ageDebt, type Charge, type DebtAge } from "@/lib/sales/aging";
import { getDb } from "../db";
import { listCustomers, type CustomerWithDebt } from "./customers";
import { iso, LIVE_PAYMENTS } from "./sql";

export interface Debtor extends DebtAge {
  customer: CustomerWithDebt;
  lastPaidAt: string | null;
  /** Ngày hẹn gần nhất chưa xong, yyyy-mm-dd. */
  remindOn: string | null;
}

/** Khách đang nợ, nợ nhiều đứng trước. */
export async function listDebtors(now = new Date()): Promise<Debtor[]> {
  const db = await getDb();
  const [customers, orders, pools, paid, reminders] = await Promise.all([
    listCustomers(),
    db.query<{ customerId: number; at: unknown; amount: number }>(
      `SELECT customer_id AS "customerId", created_at AS at, (total - paid)::float8 AS amount FROM orders WHERE cancelled_at IS NULL AND total <> paid`,
    ),
    db.query<{ customerId: number; amount: number }>(`SELECT customer_id AS "customerId", sum(amount)::float8 AS amount FROM payments WHERE order_id IS NULL AND cancelled_at IS NULL GROUP BY customer_id`),
    db.query<{ customerId: number; at: unknown }>(`SELECT p.customer_id AS "customerId", max(p.created_at) AS at FROM ${LIVE_PAYMENTS} GROUP BY p.customer_id`),
    db.query<{ customerId: number; on: string }>(
      `SELECT customer_id AS "customerId", to_char(min(remind_on), 'YYYY-MM-DD') AS "on" FROM customer_notes WHERE done_at IS NULL AND remind_on IS NOT NULL GROUP BY customer_id`,
    ),
  ]);
  const ordersOf = Map.groupBy(orders, (o) => o.customerId);
  const poolOf = new Map(pools.map((p) => [p.customerId, p.amount]));
  const paidAt = new Map(paid.map((p) => [p.customerId, iso(p.at)]));
  const remindOf = new Map(reminders.map((r) => [r.customerId, r.on]));
  return customers
    .filter((c) => c.debt > 0)
    .map((customer) => {
      const mine = ordersOf.get(customer.id) ?? [];
      const charges: Charge[] = mine.filter((o) => o.amount > 0).map((o) => ({ at: iso(o.at) ?? "", amount: o.amount }));
      if (customer.openingDebt > 0 && customer.openingOn) charges.push({ at: new Date(`${customer.openingOn}T00:00:00+07:00`).toISOString(), amount: customer.openingDebt });
      const overpaid = mine.reduce((sum, o) => sum + Math.max(0, -o.amount), 0);
      return {
        customer,
        ...ageDebt(charges, (poolOf.get(customer.id) ?? 0) + overpaid, now),
        lastPaidAt: paidAt.get(customer.id) ?? null,
        remindOn: remindOf.get(customer.id) ?? null,
      };
    })
    .toSorted((a, b) => b.customer.debt - a.customer.debt);
}
