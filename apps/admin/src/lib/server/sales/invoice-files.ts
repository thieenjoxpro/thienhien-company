// File PDF hoá đơn: nằm trong UPLOAD_DIR/invoices (cùng volume với ảnh nên được sao lưu chung).
// Không route công khai nào phục vụ thư mục này; chỉ /api/hoa-don/[id] đọc, sau khi kiểm đăng nhập.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { uploadDir } from "@/lib/admin/files";
import { pdfProblem } from "@/lib/admin/upload-file";

const folder = () => join(/* turbopackIgnore: true */ uploadDir(), "invoices");

/** Đọc và kiểm file tải lên: phải thật sự là PDF (xem 4 byte đầu, không tin đuôi file). */
export async function readInvoicePdf(file: FormDataEntryValue | null): Promise<{ body: Buffer | null; error?: string }> {
  if (!(file instanceof File) || file.size === 0) return { body: null };
  const problem = pdfProblem(file);
  if (problem) return { body: null, error: problem };
  const body = Buffer.from(await file.arrayBuffer());
  return body.subarray(0, 4).toString("latin1") === "%PDF" ? { body } : { body: null, error: "File phải là PDF." };
}

export async function storeInvoicePdf(orderId: number, body: Buffer): Promise<string> {
  const name = `${orderId}-${Date.now().toString(36)}.pdf`;
  await mkdir(folder(), { recursive: true });
  await writeFile(join(/* turbopackIgnore: true */ folder(), name), body);
  return name;
}

export const loadInvoicePdf = (name: string): Promise<Buffer | null> => readFile(join(/* turbopackIgnore: true */ folder(), name)).catch(() => null);
