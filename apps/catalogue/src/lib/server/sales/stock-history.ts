// Lịch sử nhập, xuất của từng mặt hàng: ghép phiếu nhập, đơn bán, lần huỷ và lần đếm kho.
import { formatNumber } from "@/lib/format";
import { receiptCode } from "@/lib/sales/order";
import { stockReceiptCode } from "@/lib/sales/stock-receipt";
import { getDb } from "../db";
import { iso } from "./sql";

type StockMoveKind = "nhap" | "huy-nhap" | "ban" | "huy-don" | "dem";

export interface StockMove {
  at: string;
  kind: StockMoveKind;
  /** Số cộng (dương) hoặc trừ (âm) vào tồn. */
  delta: number;
  /** Dòng mô tả: số phiếu, tên khách hoặc nơi nhập. */
  text: string;
  href: string | null;
}

/** Lịch sử của một mặt hàng, mới trước: nhập, bán, huỷ đơn, huỷ phiếu nhập, đếm kho. */
export async function stockHistory(sku: string, limit = 200): Promise<StockMove[]> {
  const rows = await (await getDb()).query<{ at: Date | string; kind: StockMoveKind; delta: number; ref: number | null; label: string | null; after: number | null }>(
    `SELECT r.created_at AS at, 'nhap' AS kind, i.quantity::float8 AS delta, r.id AS ref, r.supplier AS label, NULL::float8 AS after
       FROM stock_receipt_items i JOIN stock_receipts r ON r.id = i.receipt_id WHERE i.sku = $1
     UNION ALL
     SELECT r.cancelled_at, 'huy-nhap', -i.quantity::float8, r.id, r.supplier, NULL
       FROM stock_receipt_items i JOIN stock_receipts r ON r.id = i.receipt_id WHERE i.sku = $1 AND r.cancelled_at IS NOT NULL
     UNION ALL
     SELECT o.created_at, 'ban', -i.quantity::float8, o.id, c.name, NULL
       FROM order_items i JOIN orders o ON o.id = i.order_id JOIN customers c ON c.id = o.customer_id WHERE i.sku = $1
     UNION ALL
     SELECT o.cancelled_at, 'huy-don', i.quantity::float8, o.id, c.name, NULL
       FROM order_items i JOIN orders o ON o.id = i.order_id JOIN customers c ON c.id = o.customer_id WHERE i.sku = $1 AND o.cancelled_at IS NOT NULL
     UNION ALL
     SELECT created_at, 'dem', (quantity_after - quantity_before)::float8, NULL, created_by, quantity_after::float8
       FROM stock_counts WHERE sku = $1
     ORDER BY 1 DESC LIMIT $2`,
    [sku, limit],
  );
  return rows.map((r) => ({ at: iso(r.at) ?? "", kind: r.kind, delta: r.delta, ...describe(r) }));
}

function describe(r: { kind: StockMoveKind; ref: number | null; label: string | null; after: number | null }): { text: string; href: string | null } {
  const receipt = r.ref ? `/admin/kho/phieu-nhap/${r.ref}` : null;
  const order = r.ref ? `/admin/don-hang/${r.ref}` : null;
  const from = r.label ? ` từ ${r.label}` : "";
  switch (r.kind) {
    case "nhap":
      return { text: `Nhập kho ${stockReceiptCode(r.ref ?? 0)}${from}`, href: receipt };
    case "huy-nhap":
      return { text: `Huỷ phiếu nhập ${stockReceiptCode(r.ref ?? 0)}`, href: receipt };
    case "ban":
      return { text: `Bán ${receiptCode(r.ref ?? 0)} cho ${r.label ?? "khách"}`, href: order };
    case "huy-don":
      return { text: `Huỷ đơn ${receiptCode(r.ref ?? 0)}, hàng về kho`, href: order };
    case "dem":
      return { text: `Đếm kho, đặt lại thành ${formatNumber(r.after ?? 0)}${r.label ? ` (${r.label})` : ""}`, href: null };
  }
}
