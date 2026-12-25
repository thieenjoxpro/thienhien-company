import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { cn } from "catalogue/cn";
import { Icon } from "./Icon";

// Chọn một trong vài nhãn ngắn: đang chọn là nền navy, chữ trắng, có dấu tick
const BOX = "flex items-center justify-center gap-2 rounded-input border text-sale font-semibold";
const SIZE = { md: "min-h-choice px-4", sm: "min-h-control px-3" } as const;
const OFF = "border-ink-subtle bg-ground text-ink";
const ON = "border-brand-navy bg-brand-navy text-on-ink hover:bg-booked";

/** sm: cao bằng nút phụ, cho hàng nút nhỏ cạnh ô nhập ở màn bán hàng. */
export const choice = (active: boolean, size: keyof typeof SIZE = "md") => cn(BOX, SIZE[size], active ? ON : cn(OFF, "hover:bg-surface"));

interface ChoiceButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active: boolean;
  size?: keyof typeof SIZE;
  children: ReactNode;
}

export function ChoiceButton({ active, size, className, children, ...rest }: ChoiceButtonProps) {
  return (
    <button type="button" aria-pressed={active} className={cn(choice(active, size), className)} {...rest}>
      {active ? <Icon name="check" className="size-5" /> : null}
      {children}
    </button>
  );
}

/** Lựa chọn nằm trong form: radio gốc của trình duyệt, cả ô là vùng bấm. */
export function ChoiceRadio({ children, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return (
    <label className={cn(BOX, SIZE.md, OFF, "cursor-pointer has-checked:border-brand-navy has-checked:bg-brand-navy has-checked:text-on-ink")}>
      <input type="radio" className="size-5" {...rest} />
      {children}
    </label>
  );
}
