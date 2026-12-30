import Link from "next/link";
import { ViewTransition } from "react";
import { QuoteToggle } from "@/components/quote/QuoteToggle";
import { Photo } from "@/components/ui/Photo";
import type { Shown } from "@/lib/price";
import type { Product } from "@/lib/schema";
import { Price } from "./Price";

/** Đủ dữ liệu cho một thẻ; danh sách "Mẫu vừa xem" lưu đúng chừng này trong trình duyệt. */
export type CardProduct = Shown<Pick<Product, "sku" | "slug" | "name" | "images" | "mainSpec" | "priceFrom" | "unit"> & { isNew?: boolean }>;

/** Link đi sâu vào trong (thẻ, ô danh mục): trang mới trượt từ phải sang (xem PageSlide). */
export const FORWARD = ["nav-forward"];

/** Tên view transition của ảnh sản phẩm, dùng chung giữa thẻ và ảnh chính trang chi tiết. */
export const photoTransition = (sku: string) => `anh-${sku}`;

/**
 * Thẻ sản phẩm: ô ảnh vuông nền photo, nhãn "Mới", mã (chữ phụ), tên, số đo in condensed màu ink vì người mua
 * dò mắt theo số đo, giá, nút thêm vào hỏi giá. Năm hàng của thẻ khớp vạch với lưới ở ProductGrid.
 * Sản phẩm chưa có ảnh thì không có thẻ.
 */
export function ProductCard({
  product,
  sizes,
  morph = false,
}: {
  product: CardProduct;
  sizes: string;
  /** Đặt tên view transition cho ảnh để bấm vào thì ảnh biến sang ảnh trang chi tiết (xem ProductGrid). */
  morph?: boolean;
}) {
  const [image] = product.images;
  if (!image) return null;
  const href = `/san-pham/${product.slug}`;
  return (
    <article className="row-span-5 grid grid-rows-subgrid gap-0 overflow-hidden rounded-card border border-line bg-ground hover:border-ink">
      <Link href={href} transitionTypes={FORWARD} tabIndex={-1} aria-hidden className="relative block">
        {morph ? (
          <ViewTransition name={photoTransition(product.sku)}>
            <Photo src={image.src} alt="" ratio="1/1" sizes={sizes} className="m-zoom" />
          </ViewTransition>
        ) : (
          <Photo src={image.src} alt="" ratio="1/1" sizes={sizes} className="m-zoom" />
        )}
        {product.isNew ? <span className="absolute top-2 left-2 rounded-tag bg-accent px-2 py-1 text-tag font-bold text-on-accent">Mới</span> : null}
      </Link>
      <div className="row-span-4 grid grid-rows-subgrid gap-0 p-3 lg:px-4">
        <div>
          <p className="text-tag font-medium text-ink-muted">Mã {product.sku}</p>
          <h3 className="mt-1 text-base font-semibold">
            {/* Vùng chạm 44px cho tên một dòng: đệm trên dưới rồi kéo lề lại để không chừa khoảng trống */}
            <Link href={href} transitionTypes={FORWARD} className="-my-3 block py-3 hover:text-link">
              {product.name}
            </Link>
          </h3>
        </div>
        <p className="pt-1 font-display text-lead leading-6 text-balance">{product.mainSpec}</p>
        <div className="pt-2">
          <Price price={product.priceFrom} unit={product.unit} />
        </div>
        <QuoteToggle sku={product.sku} name={product.name} />
      </div>
    </article>
  );
}
