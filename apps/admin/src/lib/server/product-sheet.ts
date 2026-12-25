// File Excel mặt hàng: danh sách đang có đúng các cột nhập được, kiêm file mẫu trống.
import { COLUMNS, type Cell } from "@/lib/admin/import-columns";
import { valuesOf } from "@/lib/admin/product-form";
import { knownFinishes, knownMaterials } from "@/lib/admin/standards";
import type { Category, Product } from "catalogue/schema";
import { importTemplate } from "./import-sheet";

const NUMERIC = new Set(["diameterMm", "widthMm", "lengthMm", "thicknessMm", "weightKg", "priceFrom"]);

function cellsOf(product: Product, categories: Category[]): Cell[] {
  const values = valuesOf(product);
  return COLUMNS.map(({ key }) => {
    if (key === "category") return categories.find((c) => c.slug === product.categorySlug)?.name ?? product.categorySlug;
    if (key === "showOnWeb") return product.showOnWeb ? "Có" : "Không";
    const text = values[key] ?? "";
    return text && NUMERIC.has(key) ? Number(text.replace(",", ".")) : text || null;
  });
}

/** `products` rỗng thì thành file mẫu trống. */
export const productSheet = (products: Product[], all: Product[], categories: Category[]): Promise<Buffer> =>
  importTemplate({
    name: "Hàng hoá",
    columns: COLUMNS,
    rows: products.map((product) => cellsOf(product, categories)),
    notes: [
      ["Khi nhập lại", "Ô trống thì giữ như cũ. Mẫu không có trong file thì để yên, không bị xoá."],
      ["Sửa kích thước", "Ghi lại đủ đường kính, khổ ngang, dài: một ô có số thì ô trống còn lại coi như không có."],
    ],
    choices: [
      { key: "category", title: "Danh mục", items: categories.map((c) => c.name), strict: true },
      { key: "unit", title: "Đơn vị tính", items: ["cái", "bộ", "tấm", "mét", "kg"], strict: true },
      // Vật liệu, bề mặt: gợi ý thôi, vẫn cho gõ loại mới
      { key: "material", title: "Vật liệu đang dùng", items: knownMaterials(all), strict: false },
      { key: "finish", title: "Bề mặt đang dùng", items: knownFinishes(all), strict: false },
      { key: "showOnWeb", title: "Hiện trên web", items: ["Có", "Không"], strict: true },
    ],
  });
