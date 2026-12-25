"use server";

// Server action của trang đơn và sổ nợ: huỷ đơn, thu nợ.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { formatPrice } from "@thien-hien/shared";
import { failed, formValues, type FormState } from "@/lib/admin/form";
import { parseMoney } from "@/lib/sales/money";
import { PAY_METHOD, receiptCode } from "@/lib/sales/order";
import { logAction } from "@/lib/server/audit";
import { addPayment } from "@/lib/server/sales/ledger";
import { getCustomer } from "@/lib/server/sales/customers";
import { cancelOrder } from "@/lib/server/sales/orders";
import { assertSales } from "@/lib/server/sales/user";

export async function cancelOrderAction(formData: FormData): Promise<void> {
  const user = await assertSales();
  const id = Number(formData.get("id"));
  if (Number.isInteger(id) && (await cancelOrder(id, user))) await logAction("don.huy", { target: receiptCode(id), user });
  revalidatePath("/", "layout");
  redirect(`/don-hang/${id}`);
}

export async function addPaymentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await assertSales();
  const values = formValues(formData);
  const amount = parseMoney(values.amount ?? "");
  if (amount <= 0) return failed({ amount: "Nhập số tiền khách trả, lớn hơn 0." }, values);
  const id = Number(values.customerId);
  const method = values.method === "chuyen-khoan" ? "chuyen-khoan" : "tien-mat";
  await addPayment(id, amount, values.note?.trim() || "Trả nợ", new Date(), user, method);
  await logAction("no.thu", { target: (await getCustomer(id))?.name, detail: `${formatPrice(amount)}, ${PAY_METHOD[method].toLowerCase()}`, user });
  revalidatePath("/", "layout");
  redirect(`/khach-hang/${id}?thu=1`);
}
