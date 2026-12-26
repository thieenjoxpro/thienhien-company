// Đọc dữ liệu thật (file khi dev, database ở chế độ máy chủ) mỗi lần gọi, để trang quản lý luôn thấy bản vừa ghi.
// Page và layout render song song: kiểm quyền ở đây nữa để không trang nào đọc dữ liệu khi chưa được phép.
import { z } from "zod";
import { PolicySchema } from "catalogue/policy-schema";
import { CategorySchema, ProductSchema, type Category, type Product } from "catalogue/schema";
import { ShowcaseSetSchema } from "catalogue/showcase-schema";
import { SiteDataSchema } from "catalogue/site-schema";
import { changeData, readData } from "./files";
import { requireAdmin } from "./guard";

async function load<T extends z.ZodType>(file: string, schema: T) {
  await requireAdmin();
  return readData(file, schema);
}

export const loadProducts = () => load("products.json", z.array(ProductSchema));
export const loadCategories = () => load("categories.json", z.array(CategorySchema));
export const loadPolicies = () => load("policies.json", z.array(PolicySchema));
export const loadShowcase = () => load("showcase.json", z.array(ShowcaseSetSchema));
export const loadSite = () => load("site.json", SiteDataSchema);

/** Đổi danh sách trên bản mới nhất, có khoá (changeData). Trả về đúng danh sách nhận vào thì không ghi. */
export async function changeProducts(change: (products: Product[]) => Product[]): Promise<void> {
  await requireAdmin();
  await changeData("products.json", z.array(ProductSchema), change);
}

export async function changeCategories(change: (categories: Category[]) => Category[]): Promise<void> {
  await requireAdmin();
  await changeData("categories.json", z.array(CategorySchema), change);
}
