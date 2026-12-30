export interface QuoteLine {
  sku: string;
  name: string;
  /** Thông số chính, ví dụ "Ø16 × 100 mm". */
  spec: string;
  qty: number;
  unit: string;
}

/**
 * Tin nhắn hỏi giá dán vào Zalo. Dòng Ghi chú chỉ có khi khách điền.
 *
 * Chào xưởng Thiện Hiền, em cần báo giá sỉ:
 * 1. TH-BL03 Bản lề cối 16 ly (Ø16 × 100 mm), SL: 50 cái
 * Ghi chú: giao Bình Chánh
 *
 * Trang quản lý đọc ngược tin này thành đơn (apps/admin, paste-order.ts): đổi cách viết thì test bên đó báo.
 * Thông số nằm trong ngoặc vì bên đó tách món ở dấu phẩy đứng trước chữ số.
 */
export function buildQuoteMessage(shop: string, lines: QuoteLine[], note = ""): string {
  const rows = lines.map(({ sku, name, spec, qty, unit }, index) => `${index + 1}. ${sku} ${name}${spec ? ` (${spec})` : ""}, SL: ${qty} ${unit}`);
  const trimmed = note.trim();
  return [`Chào xưởng ${shop}, em cần báo giá sỉ:`, ...rows, ...(trimmed ? [`Ghi chú: ${trimmed}`] : [])].join("\n");
}
