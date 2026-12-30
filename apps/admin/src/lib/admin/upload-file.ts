// Luật của file tải lên, dùng chung cho trình duyệt (báo ngay lúc chọn) và máy chủ, nên không import thư viện của Node.
// Server action chỉ nhận tối đa 10 MB (next.config.ts): file lớn hơn không tới được chỗ báo lỗi của máy chủ, phải chặn ở trình duyệt.

/** Loại ảnh nhận vào và đuôi file khi lưu. */
export const IMAGE_TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };
const MAX_BYTES = 8 * 1024 * 1024;

type Picked = Pick<File, "type" | "size">;

export function imageProblem({ type, size }: Picked): string | null {
  if (!IMAGE_TYPES[type]) return "Chỉ nhận ảnh jpg, png hoặc webp. Ảnh loại khác thì gửi qua Zalo cho chính mình, lưu ảnh đó về rồi chọn lại.";
  if (size > MAX_BYTES) return "Ảnh này nặng quá 8 MB. Gửi ảnh qua Zalo cho chính mình, lưu ảnh đó về rồi chọn lại.";
  return null;
}

/** File PDF hoá đơn: có đúng là PDF hay không thì máy chủ xem trong file, trình duyệt chỉ biết cỡ. */
export const pdfProblem = ({ size }: Pick<Picked, "size">): string | null => (size > MAX_BYTES ? "File này nặng quá 8 MB. Tải lại bản PDF ở nơi phát hành hoá đơn rồi chọn lại." : null);

/** File Excel danh sách: file thật vài nghìn dòng cũng chưa tới 1 MB, nặng hơn mức này là chọn nhầm file. */
export const excelProblem = ({ size }: Pick<Picked, "size">): string | null => (size > 4 * 1024 * 1024 ? "File nặng quá 4 MB. Chia danh sách thành nhiều file rồi chọn lại." : null);
