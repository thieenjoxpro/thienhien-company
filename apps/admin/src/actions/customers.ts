"use server";

// Server action của hồ sơ khách: lưu thông tin, ghi chú chăm sóc, đánh dấu việc hẹn đã xong hoặc lấy lại.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { formatPrice } from "@thien-hien/shared";
import { failed, formValues, type FormState } from "@/lib/admin/form";
import { debtsBack, withFilter } from "@/lib/sales/list-filter";
import { parseMoney } from "@/lib/sales/money";
import { logAction } from "@/lib/server/audit";
import { checkCustomer, createCustomer, updateCustomer, type NewCustomer } from "@/lib/server/sales/customer-save";
import { getCustomer } from "@/lib/server/sales/customers";
import { addNote, setNoteDone } from "@/lib/server/sales/notes";
import { isDay } from "@/lib/server/sales/sql";
import { assertSales } from "@/lib/server/sales/user";

const customerFrom = (values: Record<string, string>): NewCustomer => ({
  name: values.name ?? "",
  phone: values.phone?.trim() || null,
  address: values.address?.trim() || null,
  kind: values.kind === "le" ? "le" : "si",
  company: values.company?.trim() || null,
  taxCode: values.taxCode?.replace(/\s/g, "") || null,
  area: values.area?.trim() || null,
  email: values.email?.trim() || null,
  note: values.note?.trim().slice(0, 500) || null,
  openingDebt: parseMoney(values.openingDebt ?? ""),
  openingOn: values.openingOn || null,
});

export async function saveCustomerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await assertSales();
  const values = formValues(formData);
  const data = customerFrom(values);
  const errors = checkCustomer(data);
  if (Object.keys(errors).length) return failed(errors, values);
  const id = Number(values.id);
  const existing = Number.isInteger(id) && id > 0;
  if (existing) await updateCustomer(id, data);
  const target = existing ? id : await createCustomer(data);
  await logAction("khach.luu", { target: data.name.trim(), detail: `${existing ? "Sửa hồ sơ" : "Khách mới"}${data.openingDebt ? `, nợ cũ ${formatPrice(data.openingDebt)}` : ""}`, user });
  revalidatePath("/", "layout");
  redirect(`/khach-hang/${target}?luu=1`);
}

export async function addNoteAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await assertSales();
  const values = formValues(formData);
  const errors: Record<string, string> = {};
  const body = values.body?.trim().slice(0, 500) ?? "";
  if (body.length < 2) errors.body = "Nhập nội dung cần nhớ.";
  if (values.remindOn && !isDay(values.remindOn)) errors.remindOn = "Ngày hẹn chưa đúng.";
  const id = Number(values.customerId);
  if (!Number.isInteger(id) || !(await getCustomer(id))) errors.body = "Không tìm thấy khách này.";
  if (Object.keys(errors).length) return failed(errors, values);
  await addNote(id, body, values.remindOn || null, user);
  revalidatePath("/", "layout");
  redirect(`${withFilter(`/khach-hang/${id}`, { ghi: "1", tu: debtsBack(values.tu) ?? "" })}#ghi-chu`);
}

/** Dùng ở cả Tổng quan và trang khách: ở lại trang đang xem. Trường `done` trống là lấy lại việc đã đánh dấu xong. */
export async function setNoteDoneAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await assertSales();
  const id = Number(formData.get("id"));
  if (Number.isInteger(id)) await setNoteDone(id, formData.get("done") === "1");
  revalidatePath("/", "layout");
  return null;
}
