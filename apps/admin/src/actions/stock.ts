"use server";

// Server action của kho: lưu phiếu nhập (tay hoặc theo đơn vừa bán), huỷ phiếu nhập, đếm lại, đặt mức tồn tối thiểu. Máy chủ tự tính tổng, tên, đơn vị.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { failed, formValues, type FormState } from "@/lib/admin/form";
import { loadProducts } from "@/lib/admin/repo";
import { cleanKey } from "@/lib/sales/client-key";
import { parseQuantity, quantityText } from "@/lib/sales/money";
import { receiptCode } from "@/lib/sales/order";
import { stockReceiptCode, type ReceiptErrors, type StockReceiptInput } from "@/lib/sales/stock-receipt";
import { logAction } from "@/lib/server/audit";
import { receiveForOrder } from "@/lib/server/sales/order-stock";
import { countStock, setMinimum } from "@/lib/server/sales/stock-moves";
import { createStockReceipt } from "@/lib/server/sales/stock-receipt-save";
import { cancelStockReceipt } from "@/lib/server/sales/stock-receipts";
import { assertSales } from "@/lib/server/sales/user";

const WRONG = "Số lượng chưa đúng. Ví dụ: 120 hoặc 12,5.";
const itemPath = (sku: string) => `/kho/mat-hang/${encodeURIComponent(sku)}`;

/** `again`: phiếu đã lưu từ lần bấm trước, lần này không ghi gì. */
export type SubmitReceiptResult = { ok: true; id: number; again?: true } | { ok: false; errors: ReceiptErrors };

/** `key`: khoá của phiếu, gửi lại y nguyên khi bấm lại sau lỗi mạng. */
export async function submitStockReceipt(input: StockReceiptInput, key?: string): Promise<SubmitReceiptResult> {
  const user = await assertSales();
  // chỉ nhận đúng các trường cần, kiểu số
  const clean: StockReceiptInput = {
    source: input.source === "mua-ve" ? "mua-ve" : "xuong-lam",
    supplier: typeof input.supplier === "string" ? input.supplier.slice(0, 200) : "",
    note: typeof input.note === "string" ? input.note.slice(0, 400) : "",
    lines: (Array.isArray(input.lines) ? input.lines : []).slice(0, 200).map((l) => ({ sku: String(l.sku), quantity: Number(l.quantity), unitCost: Number(l.unitCost) })),
  };
  const result = await createStockReceipt(clean, await loadProducts(), user, { key: cleanKey(key) });
  if (result.ok && !result.again) await logAction("kho.nhap", { target: stockReceiptCode(result.id), detail: `${clean.lines.length} mặt hàng`, user });
  if (result.ok) revalidatePath("/", "layout"); // lần bấm trước mất trả lời thì trình duyệt chưa được báo làm mới
  return result;
}

/** "Nhập hàng xưởng làm" ở trang phiếu: nhập đúng phần đơn còn thiếu. */
export async function receiveForOrderAction(formData: FormData): Promise<void> {
  const user = await assertSales();
  const orderId = Number(formData.get("id"));
  const receipt = await receiveForOrder(orderId, await loadProducts(), user);
  if (receipt) await logAction("kho.nhap", { target: stockReceiptCode(receipt.id), detail: `${receipt.count} mặt hàng, theo đơn ${receiptCode(orderId)}`, user });
  revalidatePath("/", "layout");
  redirect(`/don-hang/${orderId}?moi=1${receipt ? `&nhap=${receipt.id}` : ""}`);
}

export async function cancelStockReceiptAction(formData: FormData): Promise<void> {
  const user = await assertSales();
  const id = Number(formData.get("id"));
  if (Number.isInteger(id) && (await cancelStockReceipt(id, user))) await logAction("kho.huy-nhap", { target: stockReceiptCode(id), user });
  revalidatePath("/", "layout");
  redirect(`/kho/phieu-nhap/${id}`);
}

export async function countStockAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await assertSales();
  const values = formValues(formData);
  const sku = values.sku ?? "";
  const counted = parseQuantity(values.counted ?? "");
  if (!Number.isFinite(counted)) return failed({ counted: WRONG }, values);
  if (!(await loadProducts()).some((p) => p.sku === sku)) return failed({ counted: "Không thấy mặt hàng này." }, values);
  const diff = await countStock(sku, counted, user, cleanKey(values.khoa));
  if (diff !== null) await logAction("kho.dem", { target: sku, detail: `Đếm được ${quantityText(counted)}, chênh ${quantityText(diff)}`, user });
  revalidatePath("/", "layout");
  redirect(`${itemPath(sku)}?dem=1`);
}

export async function setMinimumAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await assertSales();
  const values = formValues(formData);
  const sku = values.sku ?? "";
  const minimum = values.minimum?.trim() ? parseQuantity(values.minimum) : 0;
  if (!Number.isFinite(minimum)) return failed({ minimum: WRONG }, values);
  if (!(await loadProducts()).some((p) => p.sku === sku)) return failed({ minimum: "Không thấy mặt hàng này." }, values);
  await setMinimum(sku, minimum);
  revalidatePath("/", "layout");
  redirect(`${itemPath(sku)}?muc=1`);
}
