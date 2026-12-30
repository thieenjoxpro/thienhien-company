// Lưu đơn. Tiền là số nguyên đồng; tổng tiền máy chủ tự tính, tên và đơn vị lấy từ catalogue.
import type { Product } from "catalogue/schema";
import { orderTotals, receiptCode, validateOrder, type OrderErrors, type OrderInput } from "@/lib/sales/order";
import { getDb } from "../db";
import { getCustomer } from "./customers";
import { getOrder } from "./orders";
import { stockMap } from "./stock";
import { addMove } from "./stock-moves";

/** `again`: đơn đã lưu từ lần bấm trước, lần này không ghi gì. */
export type CreateResult = { ok: true; id: number; warnings: string[]; again?: true } | { ok: false; errors: OrderErrors };

/** Đơn đã lưu với khoá này ở lần bấm trước (máy chủ lưu xong nhưng trình duyệt không nhận được trả lời). */
async function savedBefore(input: OrderInput, key: string): Promise<CreateResult | null> {
  const [row] = await (await getDb()).query<{ id: number }>("SELECT id FROM orders WHERE client_key = $1", [key]);
  const old = row ? await getOrder(row.id) : null;
  if (!old) return null;
  const content = (o: { discount: number; paid: number; note?: string | null; lines: OrderInput["lines"] }, customerId: number | null) =>
    JSON.stringify([customerId, o.discount, o.paid, o.note?.trim() || "", o.lines.map((l) => [l.sku, Math.round(l.quantity * 1000), l.unitPrice])]);
  const same = content(old, old.customer.id) === content(input, input.customerId) && (!old.paid || old.method === (input.method ?? null));
  if (same && !old.cancelledAt) return { ok: true, id: old.id, warnings: [], again: true };
  // đã sửa sau lần bấm trước: không lặng lẽ bỏ phần sửa, cũng không tự ghi thêm một đơn
  const saved = `Lần bấm trước đã lưu thành phiếu ${receiptCode(old.id)}`;
  return { ok: false, errors: { saved: old.cancelledAt ? `${saved}, phiếu đó đã huỷ. Bấm nút lần nữa là lưu thành đơn mới.` : `${saved}, chưa có phần sửa sau đó. Phiếu đó sai thì mở Đơn hàng để huỷ. Bấm nút lần nữa là lưu thêm một đơn.` } };
}

/**
 * Lưu đơn trong một transaction: đơn, các dòng, trừ tồn, khoản trả ngay (cùng created_at với đơn).
 * Bán vượt tồn vẫn lưu, trả cảnh báo. `key`: gửi lại cùng khoá thì trả về đơn đã lưu, không ghi lần hai.
 */
export async function createOrder(input: OrderInput, products: Product[], user: string | null, now = new Date(), key: string | null = null): Promise<CreateResult> {
  const before = key ? await savedBefore(input, key) : null;
  if (before) return before;
  const errors = validateOrder(input);
  const bySku = new Map(products.map((p) => [p.sku, p]));
  const lines = input.lines.flatMap((line, i) => {
    const product = bySku.get(line.sku);
    if (!product) errors[`line-${i}-quantity`] ??= "Mặt hàng này không còn trong danh sách.";
    return product ? [{ ...line, product }] : [];
  });
  const db = await getDb();
  const customer = input.customerId ? await getCustomer(input.customerId) : null;
  if (input.customerId && !customer) errors.customer = "Không tìm thấy khách này.";
  if (customer?.walkIn) Object.assign(errors, { ...validateOrder(input, true), ...errors });
  if (!customer || Object.keys(errors).length) return { ok: false, errors };

  const { subtotal, total } = orderTotals(input.lines, input.discount, input.paid);
  const createdAt = now.toISOString();
  const stock = await stockMap();
  const warnings = lines.flatMap((line) => {
    const have = stock[line.sku] ?? 0;
    return line.quantity > have ? [`${line.product.name}: bán ${line.quantity}, kho chỉ còn ${have}.`] : [];
  });

  const id = await db.transaction(async (tx) => {
    // hai lần gửi cùng khoá chạy song song: lần sau chờ lần trước ghi xong rồi không chèn được dòng nào
    const [order] = await tx.query<{ id: number }>(
      `INSERT INTO orders (customer_id, created_at, subtotal, discount, total, paid, note, created_by, client_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (client_key) DO NOTHING RETURNING id`,
      [customer.id, createdAt, subtotal, input.discount, total, input.paid, input.note?.trim() || null, user, key],
    );
    if (!order) return null;
    const orderId = order.id;
    for (const [i, { product, ...line }] of lines.entries()) {
      await tx.query(
        "INSERT INTO order_items (order_id, line, sku, name, unit, quantity, unit_price, amount) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
        [orderId, i + 1, line.sku, product.name, product.unit, line.quantity, line.unitPrice, Math.round(line.quantity * line.unitPrice)],
      );
      await addMove(tx, { sku: line.sku, quantity: -line.quantity, kind: "ban", orderId, user, at: createdAt });
    }
    if (input.paid > 0) {
      await tx.query("INSERT INTO payments (customer_id, order_id, amount, note, created_at, created_by, method) VALUES ($1, $2, $3, $4, $5, $6, $7)", [
        customer.id,
        orderId,
        input.paid,
        "Trả khi mua",
        createdAt,
        user,
        input.method ?? null,
      ]);
    }
    return orderId;
  });
  if (id !== null) return { ok: true, id, warnings };
  const saved = key ? await savedBefore(input, key) : null;
  if (!saved) throw new Error("Không tạo được đơn");
  return saved;
}
