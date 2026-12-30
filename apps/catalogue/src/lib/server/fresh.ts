import { connection } from "next/server";
import { liveData, serverMode } from "./mode";

/**
 * Gọi ở đầu mọi khung trang. Chế độ máy chủ: render theo yêu cầu từ bản dữ liệu trong bộ nhớ, để sửa ở trang quản lý
 * là lên trong vài giây và HTML dựng sẵn lúc build (từ JSON) không bao giờ che dữ liệu trong database.
 * Bản thường không làm gì, trang vẫn dựng sẵn lúc build.
 */
export async function freshData(): Promise<void> {
  if (!serverMode()) return;
  await connection();
  if (liveData()) await (await import("./store")).ensureStore();
}
