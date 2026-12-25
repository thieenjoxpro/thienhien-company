"use server";

// Server action của trang Tài khoản: tạo, đổi mật khẩu, tắt, bật lại.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { failed, formValues, type FormState } from "@/lib/admin/form";
import { logAction } from "@/lib/server/audit";
import { assertSales } from "@/lib/server/sales/user";
import { currentSession } from "@/lib/server/session";
import { createUser, listUsers, passwordError, setDisabled, setPassword } from "@/lib/server/users";

const find = async (id: unknown) => (await listUsers()).find((u) => u.id === Number(id));

export async function createUserAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await assertSales();
  const { username = "", password = "" } = formValues(formData);
  const name = username.trim().toLowerCase();
  const errors = await createUser(name, password);
  if (errors) return failed(errors, { username }); // không gửi mật khẩu ngược về trang
  await logAction("tai-khoan.tao", { target: name, user });
  revalidatePath("/", "layout");
  redirect("/tai-khoan?tk=1");
}

export async function setPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await assertSales();
  const { id, password = "" } = formValues(formData);
  const account = await find(id);
  const error = account ? passwordError(password) : "Không thấy tài khoản này.";
  if (error || !account) return failed({ password: error ?? "" }, {});
  await setPassword(account.id, password, (await currentSession())?.tokenHash);
  await logAction("tai-khoan.mat-khau", { target: account.username, user });
  revalidatePath("/", "layout");
  redirect(`/tai-khoan/${account.id}?mk=1`);
}

export async function toggleUserAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await assertSales();
  const { id, intent } = formValues(formData);
  const account = await find(id);
  if (!account) return failed({ toggle: "Không thấy tài khoản này." }, {});
  const disable = intent === "tat";
  if (disable && account.username === user) return failed({ toggle: "Không tự tắt tài khoản mình đang dùng được. Nhờ người khác tắt." }, {});
  if (!(await setDisabled(account.id, disable))) return failed({ toggle: "Đây là tài khoản cuối cùng còn bật nên không tắt được." }, {});
  await logAction(disable ? "tai-khoan.tat" : "tai-khoan.bat", { target: account.username, user });
  revalidatePath("/", "layout");
  redirect(`/tai-khoan/${account.id}?${disable ? "tat" : "bat"}=1`);
}
