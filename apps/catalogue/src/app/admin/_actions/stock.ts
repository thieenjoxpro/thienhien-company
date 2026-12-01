"use server";

// Server action của kho: lưu phiếu nhập, huỷ phiếu nhập. Máy chủ tự tính tổng, tên, đơn vị.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertAdmin } from "@/lib/admin/guard";
import { loadProducts } from "@/lib/admin/repo";
import type { ReceiptErrors, StockReceiptInput } from "@/lib/sales/stock-receipt";
import { salesEnabled } from "@/lib/server/sales/customers";
import { cancelStockReceipt, createStockReceipt } from "@/lib/server/sales/stock-receipts";
import { currentUser } from "@/lib/server/sales/user";

async function guard() {
  await assertAdmin();
  if (!salesEnabled()) throw new Error("Kho cần database (DATABASE_URL)");
}

export type SubmitReceiptResult = { ok: true; id: number } | { ok: false; errors: ReceiptErrors };

export async function submitStockReceipt(input: StockReceiptInput): Promise<SubmitReceiptResult> {
  await guard();
  // chỉ nhận đúng các trường cần, kiểu số
  const clean: StockReceiptInput = {
    supplier: typeof input.supplier === "string" ? input.supplier.slice(0, 200) : "",
    note: typeof input.note === "string" ? input.note.slice(0, 400) : "",
    lines: (Array.isArray(input.lines) ? input.lines : []).slice(0, 200).map((l) => ({ sku: String(l.sku), quantity: Number(l.quantity), unitCost: Number(l.unitCost) })),
  };
  const result = await createStockReceipt(clean, await loadProducts(), await currentUser());
  if (result.ok) revalidatePath("/admin", "layout");
  return result;
}

export async function cancelStockReceiptAction(formData: FormData): Promise<void> {
  await guard();
  const id = Number(formData.get("id"));
  if (Number.isInteger(id)) await cancelStockReceipt(id);
  revalidatePath("/admin", "layout");
  redirect(`/admin/kho/phieu-nhap/${id}`);
}
