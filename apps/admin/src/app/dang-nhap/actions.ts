"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { serverMode } from "catalogue/server/mode";
import { logAction } from "@/lib/server/audit";
import { checkLogin, endSession, startSession } from "@/lib/server/session";
import { networkOf, throttled } from "@/lib/server/throttle";
import { accountName } from "@/lib/server/users";

export type LoginState = { error: string; username: string } | null;

export async function signIn(_: LoginState, form: FormData): Promise<LoginState> {
  if (!serverMode()) throw new Error("Đăng nhập chỉ có ở chế độ máy chủ");
  const username = String(form.get("username") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!username || !password) return { error: "Nhập tên đăng nhập và mật khẩu.", username };
  const network = networkOf((await headers()).get("x-forwarded-for"));
  if (throttled(username, network)) return { error: "Sai nhiều lần quá. Chờ 10 phút rồi thử lại.", username };
  const userId = await checkLogin(username, password, network);
  // Chỉ ghi tên có thật: người gõ nhầm mật khẩu vào ô tên thì mật khẩu không lọt vào nhật ký.
  // Ghi sau khi đã trả lời, để thời gian trả lời không cho biết tên nào có thật.
  after(async () => {
    const user = await accountName(username);
    if (user) await logAction(userId === null ? "dang-nhap.sai" : "dang-nhap.duoc", { user });
  });
  // Không nói rõ sai tên hay sai mật khẩu
  if (userId === null) return { error: "Tên đăng nhập hoặc mật khẩu không đúng.", username };
  await startSession(userId);
  redirect("/");
}

export async function signOut(): Promise<void> {
  if (serverMode()) await endSession();
  redirect("/dang-nhap");
}
