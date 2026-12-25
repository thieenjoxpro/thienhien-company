"use server";

// Nhập mặt hàng từ Excel, hai bước trong một action:
// 1. Gửi file: đọc, tính trước từng dòng, chưa ghi gì.
// 2. Gửi lại bảng đã đọc: tính lại từ đầu trên dữ liệu lúc đó. Khác bản vừa xem thì cho xem lại, giống thì ghi một lần.
import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { writeData } from "@/lib/admin/files";
import { assertAdmin } from "@/lib/admin/guard";
import type { Table } from "@/lib/admin/import-columns";
import { planImport, type PlanRow } from "@/lib/admin/import-plan";
import { loadCategories, loadProducts } from "@/lib/admin/repo";
import { logAction } from "@/lib/server/audit";
import { MAX_ROWS, readTable } from "@/lib/server/product-sheet";
import { salesEnabled } from "@/lib/server/sales/customers";
import { usedSkus } from "@/lib/server/sales/stock-moves";

export type ImportState =
  | null
  | { ok: false; message: string }
  | { ok: true; rows: PlanRow[]; unchanged: number; ignored: string[]; table: string; seal: string; message: string | null };

const TableSchema = z.object({
  headers: z.array(z.string()).max(60),
  rows: z.array(z.object({ line: z.number().int(), cells: z.array(z.union([z.string(), z.number(), z.boolean(), z.null()])).max(60) })).max(MAX_ROWS),
});

function parseTable(text: string): Table | null {
  try {
    return TableSchema.parse(JSON.parse(text));
  } catch {
    return null;
  }
}

export async function importProducts(_prev: ImportState, formData: FormData): Promise<ImportState> {
  await assertAdmin();
  const sent = formData.get("table");
  const read = typeof sent === "string" ? { table: parseTable(sent) } : await readTable(formData.get("file"));
  if ("error" in read) return { ok: false, message: read.error };
  if (!read.table) return { ok: false, message: "Bảng gửi lên không đọc được. Chọn lại file." };

  const [products, categories, used] = await Promise.all([loadProducts(), loadCategories(), salesEnabled() ? usedSkus() : new Set<string>()]);
  const plan = planImport(read.table, { products, categories, used });
  if (!plan.ok) return plan;
  const rows = plan.rows.filter((row) => row.status !== "nguyen");
  const seal = createHash("sha256").update(JSON.stringify(rows)).digest("hex");
  const seen = formData.get("seal");
  if (seen !== seal || !rows.length || rows.some((row) => row.status === "loi")) {
    const message = typeof seen === "string" ? "Danh sách sản phẩm vừa có người sửa. Xem lại rồi bấm nhập lần nữa." : null;
    return { ok: true, rows, unchanged: plan.rows.length - rows.length, ignored: plan.ignored, table: JSON.stringify(read.table), seal, message };
  }
  await writeData("products.json", plan.products);
  await logAction("san-pham.excel", { detail: `${rows.length} mặt hàng` });
  revalidatePath("/", "layout");
  redirect(`/san-pham?excel=${rows.length}`);
}
