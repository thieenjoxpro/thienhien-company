"use client";

import { docSoThanhChu } from "@thien-hien/shared";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "catalogue/cn";
import { Field, control } from "@/components/ui/Field";
import { formatMoneyInput, parseMoney } from "@/lib/sales/money";

interface Props {
  label: string;
  value: string;
  onChange: (text: string) => void;
  error?: string;
  /** Hiện số bằng chữ ngay dưới ô (mặc định bật). */
  words?: boolean;
  /** Dòng phụ thay cho số bằng chữ khi words tắt, ví dụ "Lần trước bán: 250.000 đ". */
  hint?: string;
  /** Nút nhanh cạnh ô ("000", "Trả đủ"). */
  children?: ReactNode;
  className?: string;
  name?: string;
}

/** Ô tiền: tự chèn dấu chấm khi gõ, con trỏ đứng yên đúng chỗ, số bằng chữ ngay dưới, lỗi nằm dưới ô tới khi sửa. */
export function MoneyInput({ label, value, onChange, error, words = true, hint, children, className, name }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (caret.current !== null && ref.current && document.activeElement === ref.current) {
      ref.current.setSelectionRange(caret.current, caret.current);
      caret.current = null;
    }
  }, [value]);

  const amount = parseMoney(value);
  // luôn chừa một dòng cho số bằng chữ: gõ số đầu tiên không làm các ô bên dưới nhảy xuống
  const below = words ? <span className="block min-h-7">{amount > 0 ? docSoThanhChu(amount) : null}</span> : hint;
  return (
    <Field label={label} error={error} hint={below} className={className}>
      {(a11y) => (
        <div className="flex flex-wrap items-stretch gap-3">
          <div className="relative min-w-0 grow basis-48">
            <input
              {...a11y}
              ref={ref}
              name={name}
              inputMode="numeric"
              autoComplete="off"
              value={value}
              onChange={(event) => {
                const next = formatMoneyInput(event.target.value, event.target.selectionStart ?? event.target.value.length);
                caret.current = next.caret;
                onChange(next.text);
              }}
              className={cn(control(error), "pr-12 text-sale-lg font-semibold tabular-nums")}
            />
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-ink-muted">
              đ
            </span>
          </div>
          {children}
        </div>
      )}
    </Field>
  );
}
