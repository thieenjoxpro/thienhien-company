import type { Product } from "@/lib/schema";
import { site } from "@/lib/site.config";

type Priced = Pick<Product, "priceFrom" | "showPrice">;

/** Dấu chỉ có lúc kiểm kiểu, không nằm trong dữ liệu. */
declare const checked: unique symbol;

/** Sản phẩm đã qua withShownPrice. Thẻ hàng chỉ nhận kiểu này: quên lọc giá ở máy chủ thì typecheck báo ngay. */
export type Shown<T> = T & { readonly [checked]: true };

/** Giá được phép cho khách thấy: tắt giá toàn site hoặc tắt riêng mẫu đó thì null ("Liên hệ báo giá"). */
export const shownPrice = ({ priceFrom, showPrice }: Priced) => (site.showPrice && showPrice ? priceFrom : null);

/**
 * Bản của sản phẩm để truyền vào component client: props nằm nguyên trong mã trang nên giá đang tắt
 * phải bỏ từ máy chủ, giấu lúc vẽ thì ai xem mã nguồn vẫn đọc được. Trình duyệt cũng không biết chủ xưởng đã tắt giá
 * ở trang quản lý (site.showPrice bên đó là giá trị lúc build), nên thẻ hàng không tự quyết được.
 */
export const withShownPrice = <T extends Priced>(product: T) => ({ ...product, priceFrom: shownPrice(product) }) as Shown<T>;
