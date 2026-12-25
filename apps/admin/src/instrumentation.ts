// Chạy một lần khi server khởi động. Chế độ máy chủ: mở database và chạy migration ngay, không để người đăng nhập
// đầu tiên phải chờ; lỗi thì thấy trong log lúc cập nhật. Database chưa sẵn sàng thì lần truy cập sau tự thử lại.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.CATALOGUE_SERVER !== "1" || !process.env.DATABASE_URL) return;
  const { getDb } = await import("@/lib/server/db");
  await getDb().catch((error: unknown) => console.error("Chưa mở được database:", error));
}
