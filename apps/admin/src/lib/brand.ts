/** Tên xưởng hiện trên khung trang quản lý và trên phiếu khi chưa có tên công ty. */
export const BRAND = "Thiện Hiền";

/** Địa chỉ đầy đủ trên trang khách, để mở từ trang quản lý. SITE_URL đặt lúc chạy (docker-compose.yml). */
export const publicUrl = (path = "/") => new URL(path, process.env.SITE_URL ?? "http://localhost:4310").toString();
