"use client";

import { useState } from "react";
import { findProducts } from "@/lib/sales/search";
import type { SaleLine } from "@/lib/sales/sale-state";
import type { SaleProduct } from "@/lib/sales/types";
import { chosenText, PickButton } from "./PickButton";
import { SearchField } from "./SearchField";

interface Props {
  products: SaleProduct[];
  top: SaleProduct[];
  lines: SaleLine[];
  onAdd: (product: SaleProduct) => void;
}

/** Chọn hàng cho phiếu nhập kho, lưới mặt hàng và ô tìm: chạm một lần thêm 1, chạm lại cộng 1. */
export function ProductPicker({ products, top, lines, onAdd }: Props) {
  const [query, setQuery] = useState("");
  const found = findProducts(products, query);
  const tile = (p: SaleProduct) => (
    <li key={p.sku}>
      <PickButton title={p.name} note={`${p.sku} · tính theo ${p.unit}`} badge={chosenText(p, lines)} onClick={() => onAdd(p)} />
    </li>
  );

  return (
    <div className="flex flex-col gap-4">
      {top.length ? (
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Mặt hàng hay bán">
          {top.map(tile)}
        </ul>
      ) : null}
      <SearchField label="Tìm hàng khác (tên không dấu hoặc mã)" value={query} onChange={setQuery} />
      {query.trim() ? (
        found.length ? (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Mặt hàng tìm được">
            {found.map(tile)}
          </ul>
        ) : (
          <p>Không thấy mặt hàng nào như vậy.</p>
        )
      ) : null}
    </div>
  );
}
