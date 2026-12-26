// Đọc, ghi dữ liệu và ảnh của trang khách (apps/catalogue). ADMIN_DATA_DIR, ADMIN_PUBLIC_DIR đổi thư mục khi test.
// pnpm dev: ghi thẳng vào src/data và public/ của apps/catalogue.
// Chế độ máy chủ (CATALOGUE_SERVER=1): dữ liệu vào database, ảnh vào UPLOAD_DIR (volume của Docker),
// tên file dữ liệu ("products.json") thành khoá của bảng content.
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { z } from "zod";
import { serverMode } from "catalogue/server/mode";

const catalogueDir = (path: string) => join(/* turbopackIgnore: true */ process.cwd(), "../catalogue", path);
const dataDir = () => process.env.ADMIN_DATA_DIR ?? catalogueDir("src/data");
/** Thư mục file tải lên của chế độ máy chủ (ảnh, và hoá đơn ở invoices/); hai ứng dụng phải trỏ UPLOAD_DIR về cùng một chỗ. */
export const uploadDir = () => process.env.UPLOAD_DIR ?? catalogueDir(".data/uploads");
const publicDir = () => process.env.ADMIN_PUBLIC_DIR ?? (serverMode() ? uploadDir() : catalogueDir("public"));
/** Nơi route /products/[file], /workshop/[file] tìm ảnh: ảnh tải lên trước, rồi ảnh đi kèm bản build của trang khách. */
export const imageDirs = () => [publicDir(), catalogueDir("public")];

export async function readData<T extends z.ZodType>(file: string, schema: T): Promise<z.infer<T>> {
  if (serverMode()) return schema.parse(await (await import("@/lib/server/db")).readContent(file));
  return schema.parse(JSON.parse(await readFile(join(/* turbopackIgnore: true */ dataDir(), file), "utf8")));
}

/** Ghi qua file tạm rồi đổi tên: dev server không bao giờ đọc phải file ghi dở. */
export async function writeData(file: string, data: unknown): Promise<void> {
  if (serverMode()) {
    await (await import("@/lib/server/db")).writeContent(file, data); // trang khách tự nạp lại (catalogue: src/lib/server/store.ts)
    return;
  }
  const path = join(/* turbopackIgnore: true */ dataDir(), file);
  await writeFile(`${path}.tmp`, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  await rename(`${path}.tmp`, path);
}

/**
 * Đọc bản đang lưu, đổi, ghi lại. Chế độ máy chủ làm trong một transaction có khoá: hai người ghi cùng lúc thì người sau
 * đổi trên bản người trước vừa ghi, không đè mất. `change` trả về đúng danh sách nhận vào thì không ghi gì.
 */
export async function changeData<T extends z.ZodType>(file: string, schema: T, change: (data: z.infer<T>) => z.infer<T>): Promise<void> {
  const run = (raw: unknown) => {
    const data = schema.parse(raw);
    const next = change(data);
    return next === data ? undefined : next;
  };
  if (serverMode()) return (await import("@/lib/server/db")).changeContent(file, run);
  const next = run(await readData(file, schema));
  if (next !== undefined) await writeData(file, next);
}

const IMAGE_TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };
const MAX_BYTES = 8 * 1024 * 1024;

/** Kiểm file ảnh tải lên; trả lời nhắn lỗi hoặc null. */
export function checkUpload(file: FormDataEntryValue | null): string | null {
  if (!(file instanceof File) || file.size === 0) return "Chọn một file ảnh.";
  if (!IMAGE_TYPES[file.type]) return "Ảnh phải là webp, jpg hoặc png.";
  if (file.size > MAX_BYTES) return "Ảnh nặng quá 8 MB.";
  return null;
}

/** Lưu ảnh vào public/<folder>/<tên>-<thời điểm>.<đuôi>; tên mới mỗi lần để cache ảnh của Next không giữ ảnh cũ. */
export async function saveUpload(folder: "products" | "workshop", name: string, file: File): Promise<string> {
  const src = `/${folder}/${name}-${Date.now().toString(36)}.${IMAGE_TYPES[file.type] ?? "webp"}`;
  const path = join(/* turbopackIgnore: true */ publicDir(), src);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, Buffer.from(await file.arrayBuffer()));
  return src;
}

export async function removePublic(src: string): Promise<void> {
  await rm(join(/* turbopackIgnore: true */ publicDir(), src), { force: true });
}

export async function renamePublic(from: string, to: string): Promise<void> {
  if (existsSync(join(/* turbopackIgnore: true */ publicDir(), from))) await rename(join(/* turbopackIgnore: true */ publicDir(), from), join(/* turbopackIgnore: true */ publicDir(), to));
}

export function dataFileExists(file: string): boolean {
  return existsSync(join(/* turbopackIgnore: true */ dataDir(), file));
}
