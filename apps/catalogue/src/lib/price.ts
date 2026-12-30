import type { Product } from "@/lib/schema";
import { site } from "@/lib/site.config";

type Priced = Pick<Product, "priceFrom" | "showPrice">;

/** Giá được phép cho khách thấy: tắt giá toàn site hoặc tắt riêng mẫu đó thì null ("Liên hệ báo giá"). */
export const shownPrice = ({ priceFrom, showPrice }: Priced) => (site.showPrice && showPrice ? priceFrom : null);

/**
 * Bản của sản phẩm để truyền vào component client: props nằm nguyên trong mã trang nên giá đang tắt
 * phải bỏ từ máy chủ, giấu lúc vẽ thì ai xem mã nguồn vẫn đọc được.
 */
export const withShownPrice = <T extends Priced>(product: T): T => ({ ...product, priceFrom: shownPrice(product) });
