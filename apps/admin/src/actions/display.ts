"use server";

import { rememberType } from "@/lib/server/display";

/**
 * Đổi cỡ chữ của máy đang dùng. Không gọi assertAdmin như các action khác: trang đăng nhập cũng có nút này,
 * và việc duy nhất nó làm là đặt cookie cỡ chữ cho chính người bấm.
 */
export async function setTypeSize(form: FormData): Promise<void> {
  await rememberType(form.get("co-chu") === "lon");
}
