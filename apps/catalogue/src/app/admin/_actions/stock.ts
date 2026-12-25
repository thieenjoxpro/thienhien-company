"use server";

// Server action của kho: nhập nhiều mặt hàng một lần, đếm lại, đặt mức tồn tối thiểu.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { failed, formValues, type FormState } from "@/lib/admin/form";
import { loadProducts } from "@/lib/admin/repo";
import { parseQuantity } from "@/lib/sales/money";
import { countStock, receiveStock, setMinimum } from "@/lib/server/sales/stock-moves";
import { assertSales } from "@/lib/server/sales/user";

const WRONG = "Số lượng chưa đúng. Ví dụ: 120 hoặc 12,5.";

/** Ô số lượng đặt tên q-<mã>; ô để trống là không nhập mặt hàng đó. */
export async function receiveStockAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await assertSales();
  const values = formValues(formData);
  const known = new Set((await loadProducts()).map((p) => p.sku));
  const errors: Record<string, string> = {};
  const lines = Object.entries(values).flatMap(([key, text]) => {
    const sku = key.startsWith("q-") ? key.slice(2) : "";
    if (!text.trim() || !known.has(sku)) return [];
    const quantity = parseQuantity(text);
    if (!(quantity > 0)) errors[key] = WRONG;
    return [{ sku, quantity }];
  });
  if (!lines.length) errors.form = "Chưa nhập số lượng cho mặt hàng nào.";
  if (Object.keys(errors).length) return failed(errors, values);
  await receiveStock(lines, values.source === "mua-ve" ? "mua-ve" : "xuong-lam", values.note?.trim().slice(0, 200) || null, user);
  revalidatePath("/admin", "layout");
  redirect(values.back === "one" && lines[0] ? `/admin/kho/${lines[0].sku}?nhap=1` : `/admin/kho?nhap=${lines.length}`);
}

export async function countStockAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await assertSales();
  const values = formValues(formData);
  const sku = values.sku ?? "";
  const counted = parseQuantity(values.counted ?? "");
  if (!Number.isFinite(counted)) return failed({ counted: WRONG }, values);
  if (!(await loadProducts()).some((p) => p.sku === sku)) return failed({ counted: "Không thấy mặt hàng này." }, values);
  await countStock(sku, counted, user);
  revalidatePath("/admin", "layout");
  redirect(`/admin/kho/${sku}?dem=1`);
}

export async function setMinimumAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await assertSales();
  const values = formValues(formData);
  const sku = values.sku ?? "";
  const minimum = values.minimum?.trim() ? parseQuantity(values.minimum) : 0;
  if (!Number.isFinite(minimum)) return failed({ minimum: WRONG }, values);
  if (!(await loadProducts()).some((p) => p.sku === sku)) return failed({ minimum: "Không thấy mặt hàng này." }, values);
  await setMinimum(sku, minimum);
  revalidatePath("/admin", "layout");
  redirect(`/admin/kho/${sku}?muc=1`);
}
