"use server";

// Server action của hoá đơn: đánh dấu đơn cần hoá đơn, ghi số và file PDF, bỏ hoá đơn ghi nhầm.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { failed, formValues, type FormState } from "@/lib/admin/form";
import { parseMoney } from "@/lib/sales/money";
import { receiptCode } from "@/lib/sales/order";
import { logAction } from "@/lib/server/audit";
import { readInvoicePdf, storeInvoicePdf } from "@/lib/server/sales/invoice-files";
import { removeInvoice, saveInvoice, setInvoiceWanted } from "@/lib/server/sales/invoices";
import { isDay } from "@/lib/server/sales/sql";
import { assertSales } from "@/lib/server/sales/user";

const done = (orderId: number) => {
  revalidatePath("/", "layout");
  redirect(`/don-hang/${orderId}#hoa-don`);
};

export async function wantInvoiceAction(formData: FormData): Promise<void> {
  await assertSales();
  const orderId = Number(formData.get("orderId"));
  if (Number.isInteger(orderId)) await setInvoiceWanted(orderId, formData.get("wanted") === "1");
  done(orderId);
}

export async function saveInvoiceAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await assertSales();
  const values = formValues(formData);
  const errors: Record<string, string> = {};
  const orderId = Number(values.orderId);
  const number = values.number?.trim().slice(0, 40) ?? "";
  const amount = parseMoney(values.amount ?? "");
  if (!number) errors.number = "Nhập số hoá đơn.";
  if (!isDay(values.issuedOn)) errors.issuedOn = "Chọn ngày trên hoá đơn.";
  if (amount <= 0) errors.amount = "Nhập số tiền trên hoá đơn.";
  const pdf = await readInvoicePdf(formData.get("file"));
  if (pdf.error) errors.file = pdf.error;
  if (Object.keys(errors).length) return failed(errors, values);
  const file = pdf.body ? await storeInvoicePdf(orderId, pdf.body) : null;
  const saved = await saveInvoice({ orderId, number, issuedOn: values.issuedOn ?? "", amount, file }, user);
  if (!saved) return failed({ number: "Đơn này đã huỷ hoặc đã có hoá đơn. Tải lại trang để xem." }, values);
  await logAction("hoa-don.luu", { target: receiptCode(orderId), detail: `Số ${number}`, user });
  done(orderId);
  return null;
}

export async function removeInvoiceAction(formData: FormData): Promise<void> {
  const user = await assertSales();
  const id = Number(formData.get("id"));
  if (Number.isInteger(id)) await removeInvoice(id, user);
  await logAction("hoa-don.bo", { target: receiptCode(Number(formData.get("orderId"))), user });
  done(Number(formData.get("orderId")));
}
