// Sổ chi tiêu: ghi, xem theo tháng, huỷ khoản ghi nhầm (giữ dòng để tra). Không có sửa: nhầm thì huỷ rồi ghi lại.
import type { ExpenseCategory } from "@/lib/sales/expenses";
import { getDb } from "../db";
import { writeOnce, type Written } from "./sql";

export interface Expense {
  id: number;
  /** yyyy-mm-dd */
  on: string;
  category: ExpenseCategory;
  amount: number;
  note: string | null;
  user: string | null;
  cancelled: boolean;
}

export async function addExpense(input: Pick<Expense, "on" | "category" | "amount" | "note">, user: string, key: string | null = null): Promise<Written> {
  return writeOnce(await getDb(), "expenses", { spent_on: input.on, category: input.category, amount: input.amount, note: input.note }, { created_by: user }, key);
}

/** Khoản chi có ngày từ `from` tới trước `to`, mới nhất trước, gồm cả khoản đã huỷ. */
export async function listExpenses(from: string, to: string): Promise<Expense[]> {
  return (await getDb()).query<Expense & Record<string, unknown>>(
    `SELECT id, to_char(spent_on, 'YYYY-MM-DD') AS "on", category, amount::float8 AS amount, note, created_by AS "user", cancelled_at IS NOT NULL AS cancelled
     FROM expenses WHERE spent_on >= $1::date AND spent_on < $2::date ORDER BY spent_on DESC, id DESC`,
    [from, to],
  );
}

/** Trả số tiền của khoản vừa huỷ; đã huỷ rồi hoặc không có thì null. */
export async function cancelExpense(id: number, user: string): Promise<number | null> {
  const [row] = await (await getDb()).query<{ amount: number }>(
    "UPDATE expenses SET cancelled_at = now(), cancelled_by = $2 WHERE id = $1 AND cancelled_at IS NULL RETURNING amount::float8 AS amount",
    [id, user],
  );
  return row?.amount ?? null;
}
