"use server";

// Server action của sổ chi tiêu: ghi một khoản, huỷ khoản ghi nhầm.
import { formatPrice } from "@thien-hien/shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { failed, formValues, type FormState } from "@/lib/admin/form";
import { EXPENSE_CATEGORIES, isExpenseCategory } from "@/lib/sales/expenses";
import { cleanKey } from "@/lib/sales/client-key";
import { parseMoney } from "@/lib/sales/money";
import { logAction } from "@/lib/server/audit";
import { addExpense, cancelExpense } from "@/lib/server/sales/expenses";
import { isDay } from "@/lib/server/sales/sql";
import { assertSales } from "@/lib/server/sales/user";

const AGAIN = "Lần bấm trước đã ghi một khoản chi rồi, chưa có phần sửa sau đó. Khoản đó nằm trong danh sách của tháng chi, sai thì huỷ ở đó. Bấm lưu lần nữa là ghi thêm một khoản.";

export async function addExpenseAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await assertSales();
  const values = formValues(formData);
  const amount = parseMoney(values.amount ?? "");
  const errors: Record<string, string> = {};
  if (!isExpenseCategory(values.category)) errors.category = "Chọn một nhóm chi.";
  if (amount <= 0) errors.amount = "Nhập số tiền đã chi, lớn hơn 0.";
  if (!isDay(values.on)) errors.on = "Chọn ngày chi.";
  if (Object.keys(errors).length || !isExpenseCategory(values.category) || !isDay(values.on)) return failed(errors, values);
  const note = values.note?.trim().slice(0, 200) || null;
  const { how, id } = await addExpense({ on: values.on, category: values.category, amount, note }, user, cleanKey(values.khoa));
  if (how === "moi") await logAction("chi.luu", { target: EXPENSE_CATEGORIES[values.category], detail: [formatPrice(amount), note].filter(Boolean).join(", "), user });
  revalidatePath("/", "layout"); // kể cả khi báo lại: khoản đã ghi lần trước phải hiện trong danh sách để đối chiếu
  if (how === "khac") return failed({ form: AGAIN }, { ...values, khoa: "" });
  redirect(`/chi-tieu?thang=${values.on.slice(0, 7)}&luu=${id}`);
}

export async function cancelExpenseAction(formData: FormData): Promise<void> {
  const user = await assertSales();
  const id = Number(formData.get("id"));
  const amount = Number.isInteger(id) ? await cancelExpense(id, user) : null;
  if (amount !== null) await logAction("chi.huy", { target: `Khoản số ${id}`, detail: formatPrice(amount), user });
  revalidatePath("/", "layout");
  redirect(`/chi-tieu?thang=${encodeURIComponent(String(formData.get("thang") ?? ""))}&huy=1`);
}
