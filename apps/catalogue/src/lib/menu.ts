import { getCategoryTree, getProductsByCategory } from "@/lib/catalog";
import type { Product } from "@/lib/schema";

export interface MenuGroup {
  slug: string;
  name: string;
  count: number;
  children: { slug: string; name: string }[];
}

/** Mẫu tick "Đưa lên trang chủ" ở trang quản lý đứng trước, rồi tới mẫu mới. */
export const featuredThenNewest = (a: Product, b: Product) =>
  Number(b.isFeatured) - Number(a.isFeatured) || b.updatedAt.localeCompare(a.updatedAt);

/** Nhóm hàng cấp 1 cho header, menu điện thoại và footer, kèm danh mục con. Vào cả component client nên không kèm sản phẩm. */
export async function getMenuGroups(): Promise<MenuGroup[]> {
  const tree = await getCategoryTree();
  return Promise.all(
    tree.map(async (node) => ({
      slug: node.slug,
      name: node.name,
      count: (await getProductsByCategory(node.slug)).length,
      children: node.children.map((child) => ({ slug: child.slug, name: child.name })),
    })),
  );
}
