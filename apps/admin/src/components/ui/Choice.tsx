import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { cn } from "catalogue/cn";
import { Icon } from "./Icon";

// Chọn một trong vài nhãn ngắn: đang chọn là nền navy, chữ trắng, có dấu tick
const BOX = "flex min-h-14 items-center justify-center gap-2 rounded-input border px-4 text-sale font-semibold";
const OFF = "border-ink-subtle bg-ground text-ink";
const ON = "border-brand-navy bg-brand-navy text-on-ink hover:bg-booked";

export const choice = (active: boolean) => cn(BOX, active ? ON : cn(OFF, "hover:bg-surface"));

interface ChoiceButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active: boolean;
  children: ReactNode;
}

export function ChoiceButton({ active, className, children, ...rest }: ChoiceButtonProps) {
  return (
    <button type="button" aria-pressed={active} className={cn(choice(active), className)} {...rest}>
      {active ? <Icon name="check" className="size-5" /> : null}
      {children}
    </button>
  );
}

/** Lựa chọn nằm trong form: radio gốc của trình duyệt, cả ô là vùng bấm. */
export function ChoiceRadio({ children, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return (
    <label className={cn(BOX, OFF, "cursor-pointer has-checked:border-brand-navy has-checked:bg-brand-navy has-checked:text-on-ink")}>
      <input type="radio" className="size-5" {...rest} />
      {children}
    </label>
  );
}
