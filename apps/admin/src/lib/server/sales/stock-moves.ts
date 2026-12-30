// Sổ kho: mọi thay đổi tồn là một dòng phát sinh (dương vào kho, âm ra kho). Tồn = tổng phát sinh.
// Nhập kho luôn qua phiếu (stock-receipts.ts), bán và huỷ đơn qua orders.ts; ở đây là lần đếm kho và phần đọc sổ.
import type { ReceiptSource } from "@/lib/sales/stock-receipt";
import { getDb } from "../db";
import { iso, type Query } from "./sql";

export type MoveKind = ReceiptSource | "dau-ky" | "huy-nhap" | "ban" | "huy-don" | "dem-kho";

interface NewMove {
  sku: string;
  quantity: number;
  kind: MoveKind;
  orderId?: number;
  receiptId?: number;
  user: string | null;
  at?: string;
}

export async function addMove(q: Query, move: NewMove): Promise<void> {
  await q.query("INSERT INTO stock_moves (sku, quantity, kind, order_id, receipt_id, created_by, created_at) VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7::timestamptz, now()))", [
    move.sku,
    move.quantity,
    move.kind,
    move.orderId ?? null,
    move.receiptId ?? null,
    move.user,
    move.at ?? null,
  ]);
}

/** Đếm kho: ghi phần chênh giữa số đếm được và số trong sổ. Khớp rồi thì không ghi. Trả phần chênh. */
export async function countStock(sku: string, counted: number, user: string | null): Promise<number> {
  return (await getDb()).transaction(async (tx) => {
    await tx.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`dem-kho:${sku}`]); // bấm lưu hai lần thì chỉ ghi chênh một lần
    const [row] = await tx.query<{ quantity: number }>("SELECT COALESCE(sum(quantity), 0)::float8 AS quantity FROM stock_moves WHERE sku = $1", [sku]);
    const diff = Math.round((counted - (row?.quantity ?? 0)) * 1000) / 1000;
    if (diff !== 0) await addMove(tx, { sku, quantity: diff, kind: "dem-kho", user });
    return diff;
  });
}

export interface StockMove {
  id: number;
  at: string;
  kind: MoveKind;
  quantity: number;
  balance: number;
  orderId: number | null;
  receiptId: number | null;
  /** Tên khách của đơn, hoặc nơi nhập của phiếu mua về. */
  partner: string | null;
  note: string | null;
  user: string | null;
}

/** Lịch sử một mặt hàng, mới trước, kèm tồn sau mỗi phát sinh. */
export async function movesOf(sku: string, limit = 100): Promise<StockMove[]> {
  const rows = await (await getDb()).query<Omit<StockMove, "at"> & { at: unknown }>(
    `SELECT m.id, m.created_at AS at, m.kind, m.quantity::float8 AS quantity, (sum(m.quantity) OVER (ORDER BY m.created_at, m.id))::float8 AS balance,
       m.order_id AS "orderId", m.receipt_id AS "receiptId", COALESCE(c.name, r.supplier) AS partner, m.note, m.created_by AS "user"
     FROM stock_moves m LEFT JOIN orders o ON o.id = m.order_id LEFT JOIN customers c ON c.id = o.customer_id
       LEFT JOIN stock_receipts r ON r.id = m.receipt_id
     WHERE m.sku = $1 ORDER BY m.created_at DESC, m.id DESC LIMIT $2`,
    [sku, limit],
  );
  return rows.map((r) => ({ ...r, at: iso(r.at) ?? "" }));
}

export async function countMoves(sku: string): Promise<number> {
  const [row] = await (await getDb()).query<{ n: number }>("SELECT count(*)::int AS n FROM stock_moves WHERE sku = $1", [sku]);
  return row?.n ?? 0;
}

/** Mức tồn tối thiểu theo mã: dưới mức này thì báo cần làm thêm. */
export async function minimumMap(): Promise<Record<string, number>> {
  const rows = await (await getDb()).query<{ sku: string; quantity: number }>("SELECT sku, quantity::float8 AS quantity FROM stock_minimums");
  return Object.fromEntries(rows.map((r) => [r.sku, r.quantity]));
}

export async function setMinimum(sku: string, quantity: number): Promise<void> {
  const db = await getDb();
  if (quantity > 0) await db.query("INSERT INTO stock_minimums (sku, quantity) VALUES ($1, $2) ON CONFLICT (sku) DO UPDATE SET quantity = EXCLUDED.quantity", [sku, quantity]);
  else await db.query("DELETE FROM stock_minimums WHERE sku = $1", [sku]);
}

/** Mã đã có đơn hoặc phát sinh kho: không cho đổi mã, đổi đơn vị tính, xoá sản phẩm, vì sổ cũ nối theo mã. */
export async function usedSkus(): Promise<Set<string>> {
  const rows = await (await getDb()).query<{ sku: string }>("SELECT sku FROM stock_moves UNION SELECT sku FROM order_items");
  return new Set(rows.map((row) => row.sku));
}

export const skuInUse = async (sku: string): Promise<boolean> => (await usedSkus()).has(sku);
