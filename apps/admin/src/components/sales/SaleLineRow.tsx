"use client";

import { formatNumber, formatPrice } from "@thien-hien/shared";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "catalogue/cn";
import { Button } from "@/components/ui/Button";
import { Field, control } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Money } from "@/components/ui/Money";
import { parseMoney, parseQuantity } from "@/lib/sales/money";
import { lineAmount, type OrderErrors } from "@/lib/sales/order";
import type { SaleLine } from "@/lib/sales/sale-state";
import type { SaleProduct } from "@/lib/sales/types";
import { MoneyInput } from "./MoneyInput";

interface Props {
  index: number;
  line: SaleLine;
  product: SaleProduct | undefined;
  /** Giá đã bán cho khách này lần trước. */
  lastPrice: number | undefined;
  /** Dòng vừa thêm hoặc vừa đổi số: có viền navy. */
  current: boolean;
  errors: OrderErrors;
  onQuantity: (text: string) => void;
  onStep: (delta: 1 | -1) => void;
  onPrice: (text: string) => void;
  onRemove: () => void;
}

const STEP = "flex size-control shrink-0 items-center justify-center rounded-input border border-ink-subtle bg-ground text-heading text-brand-navy hover:bg-surface active:bg-surface";

/** Dòng phụ về giá: giá đã bán cho khách này lần trước, không có thì giá bảng khi đang bán khác giá bảng. */
function priceNote(price: number, listPrice: number | null | undefined, lastPrice: number | undefined): ReactNode {
  if (lastPrice !== undefined) return <>Lần trước: <Money value={lastPrice} /></>;
  if (!listPrice) return "Chưa có giá bảng";
  return price === listPrice ? null : <>Giá bảng: <Money value={listPrice} /></>;
}

/** Một dòng của đơn. Khung đủ rộng (@3xl) thì thẳng cột như bảng, hẹp thì tên ở trên, số lượng và đơn giá ở dưới. */
export function SaleLineRow({ index, line, product, lastPrice, current, errors, onQuantity, onStep, onPrice, onRemove }: Props) {
  const row = useRef<HTMLLIElement>(null);
  const quantity = parseQuantity(line.quantity);
  const price = parseMoney(line.price);
  const quantityError = errors[`line-${index}-quantity`];
  const stock = product?.stock ?? null;
  const over = stock !== null && Number.isFinite(quantity) && quantity > stock;
  const name = product?.name ?? line.sku;
  const unit = product?.unit ?? "";
  const note = priceNote(price, product?.price, lastPrice);

  // Đơn dài thì khung tự cuộn tới dòng vừa đổi. Điện thoại cuộn cả trang nên đứng yên, không giật ô đang chạm
  useEffect(() => {
    const list = row.current?.parentElement;
    if (current && list && list.scrollHeight > list.clientHeight) row.current?.scrollIntoView({ block: "nearest" });
  }, [current, line.quantity]);

  return (
    <li ref={row} className={cn("flex flex-wrap items-start gap-2 rounded-input border px-3 py-2 @3xl:sale-cols", current ? "border-brand-navy" : "border-line")}>
      <span className="hidden text-ink-muted tabular-nums @3xl:block">{index + 1}</span>
      <div className="min-w-0 grow basis-1/2">
        <p className="font-semibold wrap-anywhere">
          <span className="@3xl:hidden">{index + 1}. </span>
          <span>{name}</span>
        </p>
        <p className="flex flex-wrap gap-x-3 text-meta text-ink-muted">
          <span>{product ? `${line.sku}, ${unit}` : line.sku}</span>
          {note ? <span>{note}</span> : null}
          {product && stock === null ? <span>Chưa nhập kho</span> : null}
          {over ? (
            <span className="inline-flex items-center gap-1 font-semibold text-warning">
              <Icon name="triangle-alert" className="size-5" />
              {stock > 0 ? `Kho chỉ còn ${formatNumber(stock)} ${unit}` : "Kho đã hết"}
            </span>
          ) : null}
        </p>
      </div>
      {/* hẹp: số lượng và đơn giá chung một hàng, điện thoại nhỏ quá thì đơn giá tự xuống hàng */}
      <div className="order-1 flex w-full flex-wrap gap-2 @3xl:contents">
        <Field label="Số lượng" layout="column" error={quantityError} className="grow basis-40">
          {(a11y) => (
            <div className="flex items-center gap-1">
              <button type="button" className={STEP} onClick={() => onStep(-1)} aria-label={`Bớt 1 ${unit}`}>
                −
              </button>
              <input
                {...a11y}
                inputMode="decimal"
                autoComplete="off"
                value={line.quantity}
                onChange={(event) => onQuantity(event.target.value)}
                className={cn(control(quantityError, "column"), "min-w-0 pr-1 pl-1 text-center font-semibold tabular-nums")}
              />
              <button type="button" className={STEP} onClick={() => onStep(1)} aria-label={`Thêm 1 ${unit}`}>
                +
              </button>
            </div>
          )}
        </Field>
        <MoneyInput label="Đơn giá" layout="column" value={line.price} onChange={onPrice} error={errors[`line-${index}-price`]} words={false} className="grow basis-32" />
      </div>
      <p className="order-1 flex w-full justify-between gap-3 font-bold tabular-nums @3xl:order-none @3xl:w-auto @3xl:justify-end">
        <span className="@3xl:sr-only">Thành tiền</span>
        <span>{formatPrice(lineAmount(quantity, price))}</span>
      </p>
      <Button variant="danger" icon="trash" fit onClick={onRemove} aria-label={`Xoá dòng ${name}`}>
        Xoá
      </Button>
    </li>
  );
}
