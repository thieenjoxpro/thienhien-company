import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/cn";

interface PriceProps {
  /** Giá đã qua shownPrice ở máy chủ: null là đang tắt giá hoặc chưa có giá. */
  price: number | null;
  unit: string;
  /** Trang chi tiết: số cỡ price-lg. */
  large?: boolean;
}

/**
 * "từ 18.000đ /cái": số condensed đậm, "từ" và đơn vị nhỏ màu phụ. Không có giá để hiện thì
 * "Liên hệ báo giá" (design V2).
 */
export function Price({ price, unit, large = false }: PriceProps) {
  // Ở thẻ hàng cả thẻ là link nên chữ màu link; ở trang chi tiết dòng này không bấm được, để màu phụ
  if (price === null) return <p className={large ? "font-display text-price text-ink-muted" : "text-base font-semibold text-link"}>Liên hệ báo giá</p>;
  // Thẻ ở màn hình 360px: chữ phụ 13px thì "từ 520.000đ /tấm" thiếu 1px, đơn vị rớt xuống dòng
  const note = cn("text-label text-ink-muted", !large && "max-sm:text-tag");
  return (
    <p className="flex flex-wrap items-baseline gap-1">
      <span className={note}>{large ? "Giá lẻ từ" : "từ"}</span>
      <span className={cn("font-display", large ? "text-price-lg" : "text-price")}>{formatNumber(price)}đ</span>
      <span className={note}>/{unit}</span>
    </p>
  );
}
