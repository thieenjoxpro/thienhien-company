// Quy chuẩn mặt hàng của xưởng: mã, tên, cách viết vật liệu và bề mặt.
// - Mã: TH- rồi 2 chữ nhóm và 2 đến 3 chữ số, ví dụ TH-PN07. Để trống thì cấp số kế tiếp của nhóm.
// - Tên không trùng nhau: phiếu bán hàng chỉ in tên, trùng tên là không phân biệt được hàng.
// - Vật liệu, bề mặt: gõ "thep ct3" hay "THÉP CT3" đều về đúng cách viết đang dùng; loại chưa có thì thêm mới.
import { normalizeVietnamese } from "@thien-hien/shared";
import type { Category, Product } from "catalogue/schema";

const same = (a: string, b: string) => normalizeVietnamese(a) === normalizeVietnamese(b);
export const sameName = same;

const nameKeys = new WeakMap<Product, string>();
const nameKey = (p: Product): string => {
  const key = nameKeys.get(p) ?? normalizeVietnamese(p.name);
  nameKeys.set(p, key);
  return key;
};

/** Mặt hàng cùng tên, không kể dấu và hoa thường. Nhớ tên đã bỏ dấu: nhập 1000 dòng thì mỗi tên chỉ bỏ dấu một lần. */
export function findByName(products: Product[], name: string): Product | undefined {
  const key = normalizeVietnamese(name);
  return products.find((p) => nameKey(p) === key);
}

const unique = (values: (string | undefined)[]) => [...new Set(values.filter((v): v is string => Boolean(v)))].toSorted((a, b) => a.localeCompare(b, "vi"));
export const knownMaterials = (products: Product[]) => unique(products.map((p) => p.filters.material));
export const knownFinishes = (products: Product[]) => unique(products.map((p) => p.filters.finish));

export function standardSpelling(value: string | undefined, known: string[]): string {
  const text = value?.trim().replace(/\s+/g, " ") ?? "";
  return known.find((k) => same(k, text)) ?? text;
}

/** Nhóm của hàng thêm nhanh ở màn bán hàng mà tên không nói rõ nhóm. Chưa có thì tạo khi cần (quick-product.ts). */
export const OTHER_GROUP = "hang-khac";

/** Chữ nhóm trong mã của bốn nhóm hàng chính và "Hàng khác", dùng khi nhóm chưa có mẫu nào. */
const PREFIX: Record<string, string> = { pano: "PN", "ban-le": "BL", ton: "TN", "mam-cau-thang": "MC", "hang-khac": "HK" };

const parts = (sku: string) => /^TH-([A-Z]{2})(\d{2,3})$/.exec(sku);

/** Mã kế tiếp của nhóm: theo chữ nhóm mà các mẫu cùng nhóm đang dùng nhiều nhất. Nhóm lạ chưa có mẫu thì trả rỗng. */
export function nextSku(categorySlug: string, products: Product[], categories: Category[], reserved: string[] = []): string {
  const topOf = (slug: string) => categories.find((c) => c.slug === slug)?.parentSlug ?? slug;
  const top = topOf(categorySlug);
  const used = new Map<string, number>();
  for (const p of products) {
    const prefix = topOf(p.categorySlug) === top ? parts(p.sku)?.[1] : undefined;
    if (prefix) used.set(prefix, (used.get(prefix) ?? 0) + 1);
  }
  const prefix = [...used].toSorted((a, b) => b[1] - a[1])[0]?.[0] ?? PREFIX[top];
  if (!prefix) return "";
  const numbers = [...products.map((p) => p.sku), ...reserved].map(parts).filter((m) => m?.[1] === prefix);
  const next = Math.max(0, ...numbers.map((m) => Number(m?.[2]))) + 1;
  return `TH-${prefix}${String(next).padStart(2, "0")}`;
}
