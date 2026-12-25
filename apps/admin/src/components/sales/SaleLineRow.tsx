"use client";

import { formatNumber, formatPrice } from "@thien-hien/shared";
import { cn } from "catalogue/cn";
import { Button } from "@/components/ui/Button";
import { Field, control } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Status";
import { parseMoney, parseQuantity } from "@/lib/sales/money";
import { lineAmount } from "@/lib/sales/order";
import type { SaleLine } from "@/lib/sales/sale-state";
import type { SaleProduct } from "@/lib/sales/types";
import { MoneyInput } from "./MoneyInput";

interface Props {
  index: number;
  line: SaleLine;
  product: SaleProduct | undefined;
  lastPrice: number | undefined;
  errors: Record<string, string>;
  onQuantity: (text: string) => void;
  onStep: (delta: 1 | -1) => void;
  onPrice: (text: string) => void;
  onRemove: () => void;
}

const stepClass = "flex size-14 shrink-0 items-center justify-center rounded-input border border-ink-subtle bg-ground text-sale-total font-bold text-brand-navy hover:bg-surface active:bg-surface";

export function SaleLineRow({ index, line, product, lastPrice, errors, onQuantity, onStep, onPrice, onRemove }: Props) {
  const quantity = parseQuantity(line.quantity);
  const amount = lineAmount(quantity, parseMoney(line.price));
  const quantityError = errors[`line-${index}-quantity`];
  const over = product && Number.isFinite(quantity) && quantity > product.stock;
  const name = product?.name ?? line.sku;

  return (
    <li className="flex flex-col gap-4 py-6 first:pt-0 last:pb-0">
      <LineHead index={index} name={name} onRemove={onRemove} />
      <div className="grid gap-4 md:grid-cols-2 md:gap-6">
        <Field label="Số lượng" error={quantityError}>
          {(a11y) => (
            <div className="flex items-center gap-3">
              <button type="button" className={stepClass} onClick={() => onStep(-1)} aria-label={`Bớt 1 ${product?.unit ?? ""}`}>
                −
              </button>
              <input
                {...a11y}
                inputMode="decimal"
                autoComplete="off"
                value={line.quantity}
                onChange={(event) => onQuantity(event.target.value)}
                className={cn(control(quantityError), "w-24 min-w-0 px-3 text-center text-sale-lg font-semibold tabular-nums")}
              />
              <button type="button" className={stepClass} onClick={() => onStep(1)} aria-label={`Thêm 1 ${product?.unit ?? ""}`}>
                +
              </button>
              <span>{product?.unit}</span>
            </div>
          )}
        </Field>
        <MoneyInput
          label="Đơn giá"
          value={line.price}
          onChange={onPrice}
          error={errors[`line-${index}-price`]}
          words={false}
          hint={lastPrice !== undefined ? `Lần trước bán: ${formatPrice(lastPrice)}` : product?.price ? `Giá bảng: ${formatPrice(product.price)}` : "Chưa có giá bảng, nhập đơn giá."}
        />
      </div>
      {over ? (
        <Alert tone="warning">
          {product.stock > 0 ? `Kho chỉ còn ${formatNumber(product.stock)} ${product.unit}.` : "Kho đã hết hàng này."} Vẫn bán được, nhớ nhập thêm hàng.
        </Alert>
      ) : null}
      <p className="text-sale-lg font-semibold tabular-nums">Thành tiền: {formatPrice(amount)}</p>
    </li>
  );
}

/** Đầu của một dòng hàng, dùng chung cho đơn bán và phiếu nhập kho: số thứ tự, tên, nút xoá dòng. */
export function LineHead({ index, name, onRemove }: { index: number; name: string; onRemove: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="min-w-0 grow basis-36 text-sale-lg font-semibold wrap-anywhere">
        {index + 1}. {name}
      </p>
      <Button variant="danger" icon="x" fit onClick={onRemove} aria-label={`Xoá dòng ${name}`}>
        Xoá dòng
      </Button>
    </div>
  );
}
