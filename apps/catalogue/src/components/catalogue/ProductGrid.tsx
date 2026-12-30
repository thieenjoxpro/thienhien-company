import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { CardProduct } from "./ProductCard";
import { ProductCard } from "./ProductCard";

const layouts = {
  /** Kệ ngang (trang chủ, cùng nhóm, mẫu vừa xem): 4 thẻ một hàng, điện thoại 2 hàng. */
  wide: { grid: "grid-cols-2 md:grid-cols-4", sizes: "(min-width: 1280px) 300px, (min-width: 768px) 25vw, 50vw" },
  /** Trang danh sách, cạnh cột lọc: 4 thẻ một hàng từ 1280px. */
  listing: { grid: "grid-cols-2 md:grid-cols-3 xl:grid-cols-4", sizes: "(min-width: 1024px) 220px, (min-width: 768px) 33vw, 50vw" },
} as const;

/**
 * Trang danh sách: hai hàng thẻ trên cùng nằm trong màn hình lúc mới mở nên đứng yên. Hiệu ứng chạy theo vị trí cuộn,
 * chưa cuộn thì ảnh kẹt ở trạng thái mờ. Hai hàng là 4, 6 hoặc 8 thẻ tuỳ số cột.
 */
const listingReveal = (index: number) => {
  if (index < 4) return null;
  if (index < 6) return "max-md:m-reveal";
  return index < 8 ? "max-xl:m-reveal" : "m-reveal";
};

interface ProductGridProps {
  products: CardProduct[];
  layout?: keyof typeof layouts;
  /** Ô cuối (ví dụ hộp "Không thấy mẫu cần tìm?"). */
  extra?: ReactNode;
  /**
   * Ảnh thẻ biến sang ảnh trang chi tiết khi bấm (view transition đặt tên theo mã). Chỉ bật cho lưới
   * mà mỗi mã xuất hiện một lần trên trang: hai phần tử cùng tên thì trình duyệt bỏ cả hiệu ứng.
   */
  morph?: boolean;
}

/**
 * Lưới thẻ sản phẩm. Mỗi thẻ chiếm 5 hàng của lưới (ảnh, mã và tên, số đo, giá, nút) và dùng chung vạch hàng
 * với thẻ bên cạnh: tên hay số đo của một thẻ xuống hai dòng thì cả hàng thẻ vẫn thẳng nhau.
 */
export function ProductGrid({ products, layout = "listing", extra, morph = false }: ProductGridProps) {
  const { grid, sizes } = layouts[layout];
  return (
    <ul className={cn("grid gap-3 lg:gap-4", grid)}>
      {products.map((product, index) => (
        <li key={product.sku} className={cn("row-span-5 grid grid-rows-subgrid", layout === "listing" ? listingReveal(index) : "m-reveal")}>
          <ProductCard product={product} sizes={sizes} morph={morph} />
        </li>
      ))}
      {extra ? <li className="m-reveal row-span-5">{extra}</li> : null}
    </ul>
  );
}
