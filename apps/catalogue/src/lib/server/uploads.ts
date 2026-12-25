// Phục vụ ảnh trang quản lý (apps/admin) tải lên ở chế độ máy chủ. Ảnh nằm trong UPLOAD_DIR (volume), không phải
// public/: next start chỉ phục vụ các file public/ có lúc build. Ảnh có sẵn trong public/ vẫn do Next phục vụ trước.
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const TYPES: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", png: "image/png" };

/** Tìm ảnh lần lượt trong các thư mục; không có thì 404. */
export async function serveImage(dirs: string[], folder: "products" | "workshop", file: string): Promise<Response> {
  const type = TYPES[file.split(".").at(-1) ?? ""];
  // Chỉ nhận tên file phẳng: chữ, số, gạch; không cho đi lên thư mục cha
  if (!type || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(file)) return new Response(null, { status: 404 });
  for (const dir of dirs) {
    try {
      const body = await readFile(join(/* turbopackIgnore: true */ dir, folder, file));
      // Tên file đổi mỗi lần tải lên (có dấu thời gian) nên cho cache dài
      return new Response(new Uint8Array(body), { headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" } });
    } catch {
      // không có ở thư mục này: tìm thư mục sau
    }
  }
  return new Response(null, { status: 404 });
}
