import type { Product } from "catalogue/schema";
import type { PickProduct } from "@/components/admin/ShowcasePicker";

/** Đúng những gì ô chọn mẫu cần, để không gửi cả danh sách sản phẩm xuống trình duyệt. */
export const pickProducts = (products: Product[]): PickProduct[] =>
  products.map(({ sku, name, images, showOnWeb }) => ({ sku, name, image: images[0] ?? null, hidden: !showOnWeb || images.length === 0 }));
