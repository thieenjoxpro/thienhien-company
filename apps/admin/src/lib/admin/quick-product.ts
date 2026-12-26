// Hàng thêm nhanh ngay lúc bán: người bán chỉ ghi tên, đơn giá, đơn vị tính. Hàm thuần, ghi ở lib/server/sales/quick-save.ts.
// - Vẫn là một mặt hàng bình thường qua productFromForm, nên bán, kho, Excel, tìm kiếm dùng được ngay.
// - Không ảnh, ẩn khỏi trang khách. Muốn đưa lên web thì điền thêm quy cách và ảnh ở trang Sản phẩm.
import { normalizeVietnamese } from "@thien-hien/shared";
import type { Category, Product } from "catalogue/schema";
import { validMoney } from "@/lib/sales/order";
import { slugify, type FieldErrors, type Result } from "./form";
import { productFromForm } from "./product-form";
import { findByName, nextSku, OTHER_GROUP } from "./standards";

export interface QuickInput {
  name: string;
  price: number;
  unit: string;
}

const OTHER: Category = { slug: OTHER_GROUP, name: "Hàng khác", parentSlug: null, description: "Hàng bán ở xưởng chưa xếp vào nhóm nào.", image: null, order: 99 };

export const withOther = (categories: Category[]): Category[] => (categories.some((c) => c.slug === OTHER_GROUP) ? categories : [...categories, OTHER]);

/** Nhóm có tên đứng đầu tên hàng ("Bản lề cối 22 ly" vào Bản lề cối), lấy tên dài nhất; không có thì Hàng khác. "Vít bắn tôn" không phải là tôn. */
export function groupOf(name: string, categories: Category[]): string {
  const text = `${normalizeVietnamese(name)} `;
  const match = categories.filter((c) => text.startsWith(`${normalizeVietnamese(c.name)} `)).toSorted((a, b) => b.name.length - a.name.length)[0];
  return match?.slug ?? OTHER_GROUP;
}

/** Lỗi theo ba ô của form: name, price, unit. */
export function quickProduct({ name, price, unit }: QuickInput, products: Product[], given: Category[]): Result<Product> {
  const categories = withOther(given);
  const categorySlug = groupOf(name, categories);
  const sku = nextSku(categorySlug, products, categories);
  const slug = slugify(name);
  const result = productFromForm(
    // Tên khác nhau vẫn có thể ra cùng đường dẫn ("1/2" và "1-2"): thêm mã vào đuôi
    { name, unit, categorySlug, sku, slug: products.some((p) => p.slug === slug) ? `${slug}-${sku.toLowerCase()}` : slug, priceFrom: String(price) },
    { products, categories, originalSku: null },
  );
  const errors: FieldErrors = {};
  if (price === 0 || Number.isNaN(price)) errors.price = "Nhập đơn giá.";
  else if (!validMoney(price)) errors.price = "Đơn giá chưa đúng.";
  if (!result.ok) {
    const { name: named, unit: measured, slug: path, sku: code } = result.errors;
    if (measured) errors.unit = measured;
    const twin = findByName(products, name);
    const taken = twin && `Đã có mặt hàng tên này, mã ${twin.sku}. Dùng mặt hàng đó, hoặc ghi thêm khổ, độ dày vào tên.`;
    const wrong = taken ?? named ?? (path && "Tên cần có chữ hoặc số.") ?? (code && "Chưa cấp được mã. Thêm mặt hàng này ở trang Sản phẩm.");
    if (wrong) errors.name = wrong;
  }
  return result.ok && !errors.price ? result : { ok: false, errors };
}
