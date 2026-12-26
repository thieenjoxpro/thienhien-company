// Lưu hàng thêm nhanh ở màn bán hàng (luật ở lib/admin/quick-product.ts).
import type { Product } from "catalogue/schema";
import type { Result } from "@/lib/admin/form";
import { groupOf, quickProduct, withOther, type QuickInput } from "@/lib/admin/quick-product";
import { changeCategories, changeProducts, loadCategories, loadProducts } from "@/lib/admin/repo";
import { findByName, OTHER_GROUP } from "@/lib/admin/standards";
import type { OrderErrors } from "@/lib/sales/order";
import type { SaleProduct } from "@/lib/sales/types";
import { stockMap } from "./stock";

type Saved = { ok: true; product: SaleProduct } | { ok: false; errors: OrderErrors; existing: SaleProduct | null };

const forSale = async (p: Product): Promise<SaleProduct> => ({ sku: p.sku, name: p.name, unit: p.unit, price: p.priceFrom, stock: (await stockMap())[p.sku] ?? null });

/**
 * Kiểm trước, rồi kiểm và cấp mã lại trong lúc khoá danh sách: hai quầy cùng thêm thì không trùng mã, không mất món nào.
 * Tên đã có (bấm hai lần, mạng rớt sau khi lưu) thì trả luôn mặt hàng đó để người bán dùng.
 */
export async function saveQuickProduct(input: QuickInput): Promise<Saved> {
  const categories = await loadCategories();
  const done: { result: Result<Product>; twin?: Product | undefined } = { result: { ok: false, errors: {} } };
  const attempt = (products: Product[]) => {
    done.result = quickProduct(input, products, categories);
    done.twin = findByName(products, input.name);
    return done.result.ok ? [...products, done.result.data] : products;
  };
  attempt(await loadProducts());
  if (done.result.ok) {
    if (groupOf(input.name, categories) === OTHER_GROUP) await changeCategories(withOther);
    await changeProducts(attempt);
  }
  if (done.result.ok) return { ok: true, product: await forSale(done.result.data) };
  return { ok: false, errors: done.result.errors, existing: done.twin ? await forSale(done.twin) : null };
}
