"use server";

// Nhập từ Excel: mặt hàng, khách kèm nợ cũ, tồn đầu kỳ. Hai bước xem trước rồi ghi nằm ở lib/server/import-step.ts.
import { formatPrice } from "@thien-hien/shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertAdmin } from "@/lib/admin/guard";
import { PRODUCT_SHEET } from "@/lib/admin/import-columns";
import { planImport, type Plan } from "@/lib/admin/import-plan";
import { changeProducts, loadCategories, loadProducts } from "@/lib/admin/repo";
import { todayVN } from "@/lib/sales/dates";
import { logAction } from "@/lib/server/audit";
import { sentTable, toReview, type ImportState } from "@/lib/server/import-step";
import { salesEnabled } from "@/lib/server/sales/customers";
import { CUSTOMER_SHEET, importCustomers } from "@/lib/server/sales/import-customers";
import { importStock, STOCK_SHEET } from "@/lib/server/sales/import-stock";
import { usedSkus } from "@/lib/server/sales/stock-moves";
import { assertSales } from "@/lib/server/sales/user";

export async function importProducts(_prev: ImportState, formData: FormData): Promise<ImportState> {
  await assertAdmin();
  const sent = await sentTable(formData, PRODUCT_SHEET);
  if ("error" in sent) return { ok: false, message: sent.error };
  const [categories, used] = await Promise.all([loadCategories(), salesEnabled() ? usedSkus() : new Set<string>()]);
  const done: { plan: Plan; review: ImportState } = { plan: { ok: false, message: "" }, review: null };
  // Tính trong lúc khoá danh sách: màn bán hàng thêm hàng đúng lúc này thì hàng đó vẫn còn
  await changeProducts((products) => {
    const plan = (done.plan = planImport(sent.table, { products, categories, used }));
    if (!plan.ok) return products;
    done.review = toReview(formData, sent.table, plan, "Danh sách sản phẩm");
    return done.review ? products : plan.products;
  });
  if (!done.plan.ok) return done.plan;
  if (done.review) return done.review;
  const count = done.plan.rows.filter((row) => row.status !== "nguyen").length;
  await logAction("san-pham.excel", { detail: `${count} mặt hàng` });
  revalidatePath("/", "layout");
  redirect(`/san-pham?excel=${count}`);
}

export async function importCustomersAction(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const user = await assertSales();
  const sent = await sentTable(formData, CUSTOMER_SHEET);
  if ("error" in sent) return { ok: false, message: sent.error };
  let review: ImportState = null;
  const plan = await importCustomers(sent.table, todayVN(), (ready) => (review = toReview(formData, sent.table, ready, "Danh sách khách")) === null);
  if (!plan.ok) return plan;
  if (review) return review;
  const fresh = plan.writes.filter((write) => write.id === null);
  const debt = fresh.reduce((sum, write) => sum + (write.data.openingDebt ?? 0), 0);
  await logAction("khach.excel", { detail: `${fresh.length} khách mới, ${plan.writes.length - fresh.length} khách sửa${debt ? `, nợ cũ của khách mới ${formatPrice(debt)}` : ""}`, user });
  revalidatePath("/", "layout");
  redirect(`/khach-hang?excel=${plan.writes.length}`);
}

export async function importStockAction(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const user = await assertSales();
  const sent = await sentTable(formData, STOCK_SHEET);
  if ("error" in sent) return { ok: false, message: sent.error };
  let review: ImportState = null;
  const plan = await importStock(sent.table, await loadProducts(), user, (ready) => (review = toReview(formData, sent.table, ready, "Sổ kho")) === null);
  if (!plan.ok) return plan;
  if (review) return review;
  await logAction("kho.dau-ky", { detail: `${plan.writes.length} mặt hàng`, user });
  revalidatePath("/", "layout");
  redirect(`/kho?excel=${plan.writes.length}`);
}
