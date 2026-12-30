"use server";

// Server action của trang đơn và sổ nợ: huỷ đơn, thu nợ, huỷ khoản thu ghi nhầm.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { formatPrice } from "@thien-hien/shared";
import { failed, formValues, type FormState } from "@/lib/admin/form";
import { cleanKey } from "@/lib/sales/client-key";
import { debtsBack, withFilter } from "@/lib/sales/list-filter";
import { parseMoney } from "@/lib/sales/money";
import { PAY_METHOD, receiptCode } from "@/lib/sales/order";
import { logAction } from "@/lib/server/audit";
import { addPayment, cancelPayment } from "@/lib/server/sales/ledger";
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
  const { how, id: paymentId } = await addPayment(id, amount, values.note?.trim() || "Trả nợ", new Date(), user, method, cleanKey(values.khoa));
  if (how === "moi") await logAction("no.thu", { target: (await getCustomer(id))?.name, detail: `${formatPrice(amount)}, ${PAY_METHOD[method].toLowerCase()}`, user });
  revalidatePath("/", "layout"); // kể cả khi báo lại: khoản đã ghi lần trước phải hiện trong sổ nợ để đối chiếu
  if (how === "khac")
    return failed({ form: "Lần bấm trước đã ghi một khoản trả rồi, chưa có phần sửa sau đó. Khoản đó nằm ở cuối sổ nợ, sai thì huỷ ở đó. Bấm lưu lần nữa là ghi thêm một khoản." }, { ...values, khoa: "" });
  redirect(withFilter(`/khach-hang/${id}`, { thu: String(paymentId), tu: debtsBack(values.tu) ?? "" }));
}

export async function cancelPaymentAction(formData: FormData): Promise<void> {
  const user = await assertSales();
  const id = Number(formData.get("id"));
  const payment = Number.isInteger(id) ? await cancelPayment(id, user) : null;
  if (payment) await logAction("no.huy", { target: (await getCustomer(payment.customerId))?.name, detail: formatPrice(payment.amount), user });
  revalidatePath("/", "layout");
  const back = debtsBack(String(formData.get("tu") ?? "")) ?? "";
  redirect(`${withFilter(`/khach-hang/${Number(formData.get("customerId"))}`, { [payment ? "huy" : "xem"]: "1", tu: back })}#so-no`);
}
