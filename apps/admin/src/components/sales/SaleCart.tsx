"use client";

import { formatPrice } from "@thien-hien/shared";
import type { Dispatch } from "react";
import { Button } from "@/components/ui/Button";
import { Field, control } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import type { OrderErrors } from "@/lib/sales/order";
import type { SaleAction, SaleState } from "@/lib/sales/sale-state";
import type { CustomerContext, SaleProduct } from "@/lib/sales/types";
import { chosenText, PickButton } from "./PickButton";
import { SaleLineRow } from "./SaleLineRow";

interface Props {
  state: SaleState;
  products: Map<string, SaleProduct>;
  top: SaleProduct[];
  /** Giá đã bán cho khách này theo mã hàng; rỗng khi chưa chọn khách hoặc là khách vãng lai. */
  lastPrices: CustomerContext["lastPrices"];
  /** Mặt hàng vừa thêm hoặc vừa đổi số. */
  current: string | null;
  errors: OrderErrors;
  priceOf: (product: SaleProduct) => number;
  dispatch: Dispatch<SaleAction>;
  onAdd: (product: SaleProduct) => void;
  onTouch: (sku: string) => void;
  /** Bỏ cả đơn; null khi đơn đang trống và là đơn duy nhất. */
  onDrop: (() => void) | null;
}

/** Khung trái: các dòng của đơn (mới nhất trên cùng), hàng hay bán, ghi chú. */
export function SaleCart({ state, products, top, lastPrices, current, errors, priceOf, dispatch, onAdd, onTouch, onDrop }: Props) {
  return (
    <>
      <TopProducts top={top} state={state} priceOf={priceOf} onAdd={onAdd} />
      {state.lines.length ? (
        <div className="flex flex-col gap-2 lg:min-h-0 lg:grow">
          <div aria-hidden="true" className="hidden border-x border-ground px-3 text-meta font-semibold text-ink-muted @3xl:sale-cols">
            <span>Số</span>
            <span>Hàng</span>
            <span className="text-center">Số lượng</span>
            <span className="num-end">Đơn giá</span>
            <span className="num-end">Thành tiền</span>
          </div>
          <ol aria-label="Hàng trong đơn" className="relative flex flex-col gap-2 lg:min-h-0 lg:grow lg:overflow-y-auto">
            {state.lines
              .map((line, index) => (
                <SaleLineRow
                  key={line.sku}
                  index={index}
                  line={line}
                  product={products.get(line.sku)}
                  lastPrice={lastPrices[line.sku]}
                  current={line.sku === current}
                  errors={errors}
                  onQuantity={(text) => {
                    onTouch(line.sku);
                    dispatch({ type: "quantity", index, text });
                  }}
                  onStep={(delta) => {
                    onTouch(line.sku);
                    dispatch({ type: "step", index, delta });
                  }}
                  onPrice={(text) => {
                    onTouch(line.sku);
                    dispatch({ type: "price", index, text });
                  }}
                  onRemove={() => dispatch({ type: "remove", index })}
                />
              ))
              .toReversed()}
          </ol>
        </div>
      ) : (
        <div data-error={errors.lines ? "" : undefined} className="flex flex-col items-center justify-center gap-3 py-6 text-center lg:min-h-0 lg:grow">
          <span className="flex size-14 items-center justify-center rounded-full bg-booked-tint text-booked">
            <Icon name="shopping-cart" />
          </span>
          {errors.lines ? <p className="font-semibold text-danger">{errors.lines}</p> : null}
          <p>Đơn đang trống. Chạm một mặt hàng hay bán, hoặc gõ tên vào ô Tìm hàng.</p>
        </div>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:order-2">
        <Field label="Ghi chú" layout="side" className="sm:grow">
          {(a11y) => <input {...a11y} autoComplete="off" placeholder="In trên phiếu" value={state.note} onChange={(event) => dispatch({ type: "note", text: event.target.value })} className={control(undefined, "side")} />}
        </Field>
        {onDrop ? (
          <Button variant="danger" icon="trash" onClick={onDrop}>
            Bỏ đơn này
          </Button>
        ) : null}
      </div>
    </>
  );
}

/** Hàng hay bán: chạm một lần thêm 1, chạm lại cộng 1. Luôn đứng yên một chỗ để chạm liên tiếp không trúng nhầm. */
function TopProducts({ top, state, priceOf, onAdd }: Pick<Props, "top" | "state" | "priceOf" | "onAdd">) {
  if (!top.length) return null;
  return (
    <div className="flex flex-col gap-2 lg:order-1">
      <p className="text-meta font-semibold text-ink-muted">Hàng hay bán</p>
      <ul className="grid grid-cols-2 gap-3 counter-tiles sm:grid-cols-4" aria-label="Mặt hàng hay bán">
        {top.map((p) => {
          const badge = chosenText(p, state.lines);
          return (
            <li key={p.sku}>
              <PickButton title={p.name} note={badge ? null : priceOf(p) > 0 ? formatPrice(priceOf(p)) : p.sku} badge={badge} onClick={() => onAdd(p)} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
