import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { cn } from "catalogue/cn";
import { Icon } from "./Icon";

// Chọn một trong vài nhãn ngắn: đang chọn là nền navy, chữ trắng, có dấu tick.
// Dấu tick và khoảng cách của nó (24px) bù đúng phần lề bớt đi: chạm chọn thì ô giữ nguyên bề rộng, hàng nút không nhảy.
const BOX = "flex items-center justify-center gap-1 rounded-input border text-sale font-semibold whitespace-nowrap";
const SIZE = { md: "min-h-choice", sm: "min-h-control" } as const;
const PAD = { md: "px-6", sm: "px-5" } as const;
const PAD_ON = { md: "px-3", sm: "px-2" } as const;
const OFF = "border-ink-subtle bg-ground text-ink hover:bg-surface";
const ON = "border-brand-navy bg-brand-navy text-on-ink hover:bg-booked";

/** sm: cao bằng nút phụ, cho hàng nút nhỏ cạnh ô nhập ở màn bán hàng. */
export const choice = (active: boolean, size: keyof typeof SIZE = "md") => cn(BOX, SIZE[size], active ? PAD_ON[size] : PAD[size], active ? ON : OFF);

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

// Radio phủ kín ô nhưng trong suốt: bàn phím, trình đọc màn hình và phép thử vẫn bấm vào radio thật. Viền focus của nó
// cũng trong suốt nên ô bọc ngoài vẽ thay.
const RADIO =
  "group relative min-h-choice cursor-pointer border-ink-subtle bg-ground px-6 text-ink hover:bg-surface has-checked:border-brand-navy has-checked:bg-brand-navy has-checked:px-3 has-checked:text-on-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-navy";

/** Lựa chọn nằm trong form, nhìn giống ChoiceButton. Hàng ô chọn bọc bằng flex flex-wrap, mỗi ô `grow` để chia hết hàng. */
export function ChoiceRadio({ children, className, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return (
    <label className={cn(BOX, RADIO, className)}>
      <input type="radio" className="absolute inset-0 size-full cursor-pointer opacity-0" {...rest} />
      <Icon name="check" className="hidden size-5 group-has-checked:block" />
      {children}
    </label>
  );
}
