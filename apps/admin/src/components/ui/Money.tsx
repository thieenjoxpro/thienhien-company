import { formatPrice } from "@thien-hien/shared";
import { cn } from "catalogue/cn";

/** Số tiền trong một câu: luôn nằm trọn trên một dòng, chữ "đ" không rớt xuống dòng dưới. */
export function Money({ value, className }: { value: number; className?: string }) {
  return <span className={cn("whitespace-nowrap tabular-nums", className)}>{formatPrice(value)}</span>;
}
