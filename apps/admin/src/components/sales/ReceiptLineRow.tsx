"use client";

import { useId } from "react";
import { cn } from "catalogue/cn";
import { formatNumber, formatPrice } from "@thien-hien/shared";
import { parseQuantity } from "@/lib/sales/money";
import type { SaleLine } from "@/lib/sales/sale-state";
import type { ReceiptErrors } from "@/lib/sales/stock-receipt";
import type { SaleProduct } from "@/lib/sales/types";
import { MoneyInput } from "./MoneyInput";

interface RowProps {
  index: number;
  line: SaleLine;
  product: SaleProduct | undefined;
  /** Chỉ hàng mua về mới có ô giá nhập. */
  withCost: boolean;
  lastCost: number | undefined;
  errors: ReceiptErrors;
  onChange: (patch: Partial<SaleLine>) => void;
  onRemove: () => void;
}

/** Một dòng của phiếu nhập: số lượng nhập (kèm tồn trước, sau), giá nhập không bắt buộc. */
export function ReceiptLineRow({ index, line, product, withCost, lastCost, errors, onChange, onRemove }: RowProps) {
  const id = useId();
  const quantity = parseQuantity(line.quantity);
  const quantityError = errors[`line-${index}-quantity`];
  const name = product?.name ?? line.sku;
  const stock = product?.stock ?? 0;
  return (
    <li className="flex flex-col gap-4 border-b border-line py-6 first:pt-0 last:border-b-0">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="text-sale-lg font-semibold">
          {index + 1}. {name}
        </p>
        <button type="button" onClick={onRemove} className="min-h-12 rounded-btn border-2 border-ink-muted px-4 text-sale font-semibold" aria-label={`Xoá dòng ${name}`}>
          Xoá dòng
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div data-error={quantityError ? "" : undefined}>
          <label htmlFor={id} className="mb-2 block text-sale font-semibold">
            Số lượng nhập ({product?.unit ?? ""})
          </label>
          <input
            id={id}
            inputMode="decimal"
            autoComplete="off"
            value={line.quantity}
            onChange={(event) => onChange({ quantity: event.target.value.replace(/[^0-9.,]/g, "") })}
            aria-invalid={quantityError ? true : undefined}
            aria-describedby={`${id}-hint${quantityError ? ` ${id}-error` : ""}`}
            className={cn("h-14 w-40 rounded-btn border-2 bg-ground px-3 text-sale-lg font-semibold tabular-nums", quantityError ? "border-danger" : "border-ink-muted")}
          />
          <p id={`${id}-hint`} className="mt-2 text-sale text-ink-soft">
            {stock < 0 ? `Đang âm ${formatNumber(-stock)} vì bán vượt tồn` : `Đang có ${formatNumber(stock)}`}
            {Number.isFinite(quantity) && quantity > 0 ? `, nhập xong còn ${formatNumber(Math.round((stock + quantity) * 1000) / 1000)}` : ""}
          </p>
          {quantityError ? (
            <p id={`${id}-error`} className="mt-1 text-sale font-semibold text-danger">
              {quantityError}
            </p>
          ) : null}
        </div>
        {withCost ? (
          <MoneyInput
            label="Giá nhập mỗi đơn vị"
            value={line.price}
            onChange={(price) => onChange({ price })}
            error={errors[`line-${index}-cost`]}
            words={false}
            hint={lastCost !== undefined ? `Lần trước nhập: ${formatPrice(lastCost)}` : "Không biết giá thì để trống."}
          />
        ) : null}
      </div>
    </li>
  );
}
