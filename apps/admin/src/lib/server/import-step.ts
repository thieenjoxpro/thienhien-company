// Hai bước của mọi lần nhập Excel, cùng nằm trong một server action:
// 1. Gửi file: đọc, tính trước từng dòng, chưa ghi gì.
// 2. Gửi lại bảng đã đọc: tính lại từ đầu trên dữ liệu lúc đó. Khác bản vừa xem thì cho xem lại, giống thì mới ghi.
import { createHash } from "node:crypto";
import { z } from "zod";
import type { PlanRow, SheetKind, Table } from "@/lib/admin/import-columns";
import { MAX_ROWS, readTable } from "./import-sheet";

interface Failed {
  ok: false;
  message: string;
}
export type ImportState = null | Failed | { ok: true; rows: PlanRow[]; unchanged: number; ignored: string[]; notes: string[]; table: string; seal: string; message: string | null };

const TableSchema = z.object({
  headers: z.array(z.string()).max(60),
  rows: z.array(z.object({ line: z.number().int(), cells: z.array(z.union([z.string(), z.number(), z.boolean(), z.null()])).max(60) })).max(MAX_ROWS),
});

/** Bảng từ file vừa chọn, hoặc bảng đã đọc ở bước 1 gửi lại. */
export async function sentTable(formData: FormData, kind: SheetKind): Promise<{ table: Table } | { error: string }> {
  const sent = formData.get("table");
  if (typeof sent !== "string") return readTable(formData.get("file"), kind);
  try {
    return { table: TableSchema.parse(JSON.parse(sent)) };
  } catch {
    return { error: "Bảng gửi lên không đọc được. Chọn lại file." };
  }
}

/** Trả màn xem trước; null nghĩa là người dùng đã xem đúng bản này và không còn dòng sai, ghi được. */
export function toReview(formData: FormData, table: Table, plan: { rows: PlanRow[]; ignored: string[]; notes?: string[] }, stale: string): ImportState {
  const rows = plan.rows.filter((row) => row.status !== "nguyen");
  const seal = createHash("sha256").update(JSON.stringify(rows)).digest("hex");
  const seen = formData.get("seal");
  const writable = rows.some((row) => row.status === "moi" || row.status === "sua") && !rows.some((row) => row.status === "loi");
  if (seen === seal && writable) return null;
  const message = typeof seen === "string" ? `${stale} vừa có người sửa. Xem lại rồi bấm nhập lần nữa.` : null;
  return { ok: true, rows, unchanged: plan.rows.length - rows.length, ignored: plan.ignored, notes: plan.notes ?? [], table: JSON.stringify(table), seal, message };
}
