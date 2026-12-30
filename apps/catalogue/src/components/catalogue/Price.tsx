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
  if (price === null) return <p className={large ? "font-display text-price" : "text-base font-semibold text-link"}>Liên hệ báo giá</p>;
  return (
    <p className="flex flex-wrap items-baseline gap-1">
      <span className="text-label text-ink-muted">{large ? "Giá lẻ từ" : "từ"}</span>
      <span className={cn("font-display", large ? "text-price-lg" : "text-price")}>{formatNumber(price)}đ</span>
      <span className="text-label text-ink-muted">/{unit}</span>
    </p>
  );
}
