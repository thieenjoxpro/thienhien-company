import { formatNumber } from "@thien-hien/shared";
import { cn } from "catalogue/cn";
import { Icon } from "@/components/ui/Icon";
import { parseQuantity } from "@/lib/sales/money";
import type { SaleLine } from "@/lib/sales/sale-state";
import type { SaleProduct } from "@/lib/sales/types";

// Ô chọn to trong lưới khách quen và lưới mặt hàng: chạm một lần là chọn. Cao tối thiểu 72px, chữ 18px trở lên.
interface Props {
  title: string;
  note?: string | null;
  /** Có thì ô đang được chọn: số đã lấy, ví dụ "3 cái". */
  badge?: string | null;
  onClick: () => void;
}

export function PickButton({ title, note, badge, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-full min-h-16 w-full flex-col items-start rounded-input border px-4 py-3 text-left text-sale",
        note || badge ? "justify-start" : "justify-center",
        badge ? "border-brand-navy bg-booked-tint" : "border-ink-subtle bg-ground hover:bg-surface active:bg-surface",
      )}
    >
      <span className="font-semibold wrap-anywhere">{title}</span>
      {note ? <span className="text-meta text-ink-muted">{note}</span> : null}
      {badge ? (
        <span className={cn("inline-flex items-center gap-1 rounded-full bg-brand-navy px-3 font-semibold whitespace-nowrap text-on-ink", note && "mt-2")}>
          <Icon name="check" className="size-4" />
          <span className="sr-only">Đã chọn </span>
          {badge}
        </span>
      ) : null}
    </button>
  );
}

/** Số đã lấy của một mặt hàng, ghi trên ô của nó: "3 cái"; null là chưa lấy. */
export function chosenText({ sku, unit }: SaleProduct, lines: SaleLine[]): string | null {
  const line = lines.find((l) => l.sku === sku);
  if (!line) return null;
  const quantity = parseQuantity(line.quantity);
  return Number.isNaN(quantity) ? "Đã chọn" : `${formatNumber(quantity)} ${unit}`;
}
