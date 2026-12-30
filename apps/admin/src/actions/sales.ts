"use server";

// Server action của màn bán hàng. Mọi action kiểm phiên trước; máy chủ tự tính tổng tiền.
import { revalidatePath } from "next/cache";
import { formatPrice } from "@thien-hien/shared";
import type { QuickInput } from "@/lib/admin/quick-product";
import { loadProducts } from "@/lib/admin/repo";
import { cleanKey } from "@/lib/sales/client-key";
import { orderTotals, receiptCode, type OrderErrors, type OrderInput } from "@/lib/sales/order";
import type { CustomerContext, CustomerKind, SaleCustomer, SaleProduct } from "@/lib/sales/types";
import { logAction } from "@/lib/server/audit";
import { addCustomerOnce, checkCustomer } from "@/lib/server/sales/customer-save";
import { createOrder } from "@/lib/server/sales/order-save";
import { saveQuickProduct } from "@/lib/server/sales/quick-save";
import { customerContext } from "@/lib/server/sales/stock";
import { assertSales } from "@/lib/server/sales/user";

export async function loadCustomerContext(customerId: number): Promise<CustomerContext> {
  await assertSales();
  return customerContext(customerId);
}

/** `again`: đơn đã lưu từ lần bấm trước, lần này không ghi gì. */
export type SubmitResult = { ok: true; id: number; warnings: string[]; again?: true } | { ok: false; errors: OrderErrors };

/** `key`: khoá của lần chốt, gửi lại y nguyên khi bấm lại sau lỗi mạng. */
export async function submitOrder(input: OrderInput, key?: string): Promise<SubmitResult> {
  const user = await assertSales();
  // chỉ nhận đúng các trường cần, kiểu số; tổng tiền không nhận từ client
  const clean: OrderInput = {
    customerId: Number(input.customerId) || null,
    lines: (Array.isArray(input.lines) ? input.lines : []).slice(0, 200).map((l) => ({ sku: String(l.sku), quantity: Number(l.quantity), unitPrice: Number(l.unitPrice) })),
    discount: Number(input.discount) || 0,
    paid: Number(input.paid) || 0,
    method: input.method === "chuyen-khoan" ? "chuyen-khoan" : "tien-mat",
    note: typeof input.note === "string" ? input.note.slice(0, 200) : "",
  };
  const result = await createOrder(clean, await loadProducts(), user, new Date(), cleanKey(key));
  if (result.ok && !result.again) await logAction("don.tao", { target: receiptCode(result.id), detail: formatPrice(orderTotals(clean.lines, clean.discount, clean.paid).total), user });
  if (result.ok) revalidatePath("/", "layout"); // lần bấm trước mất trả lời thì trình duyệt chưa được báo làm mới
  return result;
}

export type NewProductResult = { ok: true; product: SaleProduct } | { ok: false; errors: OrderErrors; existing: SaleProduct | null };

/** Thêm mặt hàng chưa có ngay trên màn bán hàng: máy cấp mã, không ảnh, ẩn khỏi trang khách. */
export async function addProduct(input: QuickInput): Promise<NewProductResult> {
  const user = await assertSales();
  const result = await saveQuickProduct({ name: String(input.name ?? "").slice(0, 200), price: Number(input.price), unit: String(input.unit ?? "") });
  if (result.ok) {
    await logAction("san-pham.luu", { target: result.product.sku, detail: `Thêm nhanh khi bán: ${result.product.name}`, user });
    revalidatePath("/", "layout");
  }
  return result;
}

export type NewCustomerResult = { ok: true; customer: SaleCustomer } | { ok: false; errors: OrderErrors };

/** Thêm khách ngay trên màn bán hàng, không rời màn. `key`: khoá của lần thêm, gửi lại y nguyên khi bấm lại sau lỗi mạng. */
export async function addCustomer(input: { name: string; phone: string; kind: CustomerKind }, key?: string): Promise<NewCustomerResult> {
  const user = await assertSales();
  const data = { name: String(input.name ?? ""), phone: String(input.phone ?? "").trim() || null, address: null, kind: input.kind === "le" ? ("le" as const) : ("si" as const) };
  const errors = checkCustomer(data);
  if (Object.keys(errors).length) return { ok: false, errors };
  const { how, id } = await addCustomerOnce(data, cleanKey(key));
  if (how === "khac") return { ok: false, errors: { saved: "Lần bấm trước đã lưu khách này rồi, chưa có phần sửa sau đó. Muốn sửa thì vào trang Khách hàng. Bấm lưu lần nữa là thêm một khách nữa." } };
  if (how === "moi") await logAction("khach.luu", { target: data.name.trim(), detail: "Khách mới", user });
  return { ok: true, customer: { id, name: data.name.trim(), phone: data.phone, kind: data.kind, walkIn: false } };
}
