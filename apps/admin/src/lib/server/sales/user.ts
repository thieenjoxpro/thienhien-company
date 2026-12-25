// Tên người đang bán: tài khoản đăng nhập ở chế độ máy chủ; pnpm dev trên máy không có đăng nhập nên là "may-nay".
import { assertAdmin } from "@/lib/admin/guard";
import { serverMode } from "catalogue/server/mode";
import { salesEnabled } from "./customers";

export async function currentUser(): Promise<string> {
  if (!serverMode()) return "may-nay";
  return (await (await import("../session")).currentAdmin()) ?? "khach";
}

/** Đầu mọi server action của khu bán hàng: kiểm phiên, kiểm có database, trả tên người làm để ghi vào sổ. */
export async function assertSales(): Promise<string> {
  await assertAdmin();
  if (!salesEnabled()) throw new Error("Bán hàng cần database (DATABASE_URL)");
  return currentUser();
}
