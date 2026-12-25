import { imageDirs } from "@/lib/admin/files";
import { serveImage } from "catalogue/server/uploads";

export const dynamic = "force-dynamic";

// Ảnh trên trang quản lý: cùng đường dẫn với trang khách, đọc từ thư mục dùng chung. Không cần đăng nhập vì ảnh vốn công khai.
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  return serveImage(imageDirs(), "workshop", (await params).file);
}
