"use client";

import { formatNumber, formatPrice } from "@thien-hien/shared";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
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
  const quantity = parseQuantity(line.quantity);
  const stock = product?.stock ?? 0;
  const now = stock < 0 ? `Đang âm ${formatNumber(-stock)} vì đã bán nhiều hơn số nhập` : `Đang có ${formatNumber(stock)}`;
  const after = Number.isFinite(quantity) && quantity > 0 ? `, nhập xong còn ${formatNumber(Math.round((stock + quantity) * 1000) / 1000)}` : "";
  return (
    <li className="flex flex-col gap-4 py-6 first:pt-0 last:pb-0">
      <LineHead index={index} name={product?.name ?? line.sku} onRemove={onRemove} />
      <div className="grid gap-4 md:grid-cols-2 md:gap-6">
        <Input
          label={`Số lượng nhập (${product?.unit ?? ""})`}
          inputMode="decimal"
          autoComplete="off"
          value={line.quantity}
          onChange={(event) => onChange({ quantity: event.target.value.replace(/[^0-9.,]/g, "") })}
          error={errors[`line-${index}-quantity`]}
          hint={`${now}${after}`}
        />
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

/** Đầu của một dòng: số thứ tự, tên, nút xoá dòng. */
function LineHead({ index, name, onRemove }: { index: number; name: string; onRemove: () => void }) {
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
