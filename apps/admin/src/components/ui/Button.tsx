import { cloneElement, isValidElement, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from "react";
import { cn } from "catalogue/cn";
import { Icon, type IconName } from "./Icon";

// Đỏ đặc chỉ cho nút chính của trang; huỷ, xoá là nút viền chữ đỏ để không nhầm với nút lưu
const variants = {
  primary: "border-brand-red bg-brand-red text-on-ink hover:border-danger hover:bg-danger",
  secondary: "border-ink-subtle bg-ground text-brand-navy hover:bg-surface",
  danger: "border-ink-subtle bg-ground text-danger hover:border-danger hover:bg-danger-tint",
  zalo: "border-zalo bg-zalo text-on-ink hover:border-zalo-strong hover:bg-zalo-strong",
} as const;

const sizes = { md: "h-control rounded-input px-4 text-sale font-semibold", lg: "h-14 rounded-btn px-6 text-cta" } as const;

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant: keyof typeof variants;
  /** lg: nút chính của trang, cao 56px. */
  size?: keyof typeof sizes;
  icon?: IconName;
  /** Rộng vừa chữ cả trên điện thoại, cho nút nằm cùng hàng với ô nhập hay tên. Mặc định điện thoại rộng hết hàng. */
  fit?: boolean;
  /** Gắn kiểu nút lên phần tử con (<a> hoặc <Link>) thay vì render <button>. */
  asChild?: boolean;
}

export function Button({ variant, size = "md", icon, fit = false, asChild = false, className, children, type = "button", ...rest }: ButtonProps) {
  const classes = cn(
    "m-press inline-flex items-center justify-center gap-2 border whitespace-nowrap disabled:opacity-60",
    fit ? "w-auto shrink-0" : "w-full sm:w-auto",
    sizes[size],
    variants[variant],
    className,
  );
  const mark = icon ? <Icon name={icon} className="size-5" /> : null;
  if (asChild && isValidElement<{ className?: string; children?: ReactNode }>(children)) {
    const child = children as ReactElement<{ className?: string; children?: ReactNode }>;
    return cloneElement(child, { className: cn(classes, child.props.className) }, mark, child.props.children);
  }
  return (
    <button type={type} className={classes} {...rest}>
      {mark}
      {children}
    </button>
  );
}
