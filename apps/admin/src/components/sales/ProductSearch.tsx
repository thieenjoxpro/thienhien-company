"use client";

import { formatNumber, formatPrice } from "@thien-hien/shared";
import { useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { findProducts } from "@/lib/sales/search";
import type { SaleProduct } from "@/lib/sales/types";

interface Props {
  products: SaleProduct[];
  priceOf: (product: SaleProduct) => number;
  onAdd: (product: SaleProduct) => void;
  /** Không có trong danh sách: mở form thêm hàng mới, kèm chữ vừa gõ. */
  onNew: (typed: string) => void;
}

/** Ô tìm hàng ở đầu màn: gõ tên không dấu hoặc mã, chạm để thêm, phím Enter thêm kết quả trên cùng, không có kết quả thì mở form hàng mới. */
export function ProductSearch({ products, priceOf, onAdd, onNew }: Props) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const found = findProducts(products, query);
  const add = (product: SaleProduct) => {
    onAdd(product);
    setQuery("");
    // có chuột thì gõ tiếp được ngay; điện thoại thì không, để bàn phím khỏi che đơn
    if (window.matchMedia("(pointer: fine)").matches) input.current?.focus();
  };
  const create = () => {
    onNew(query);
    setQuery("");
  };

  return (
    <div className="relative text-ink">
      <label className="flex h-12 items-center gap-2 rounded-input bg-ground pl-4 text-brand-navy search-box">
        <Icon name="search" className="size-5" />
        <span className="font-semibold whitespace-nowrap">Tìm hàng</span>
        <input
          ref={input}
          type="search"
          autoComplete="off"
          placeholder="Tên hoặc mã"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && query.trim()) {
              event.preventDefault(); // form vừa mở nhận con trỏ ngay: phím Enter này không được bấm luôn nút lưu của nó
              if (found[0]) add(found[0]);
              else create();
            }
            if (event.key === "Escape") setQuery("");
          }}
          className="h-full min-w-0 grow rounded-input bg-ground px-3 text-field text-ink"
        />
      </label>
      {query.trim() ? (
        <div className="absolute inset-x-0 top-full z-10 mt-2 rounded-input border border-ink-subtle bg-ground p-2 lift-card">
          {found.length ? (
            <ul aria-label="Mặt hàng tìm được" className="counter-hits">
              {found.map((p) => (
                <li key={p.sku}>
                  <button type="button" onClick={() => add(p)} className="flex min-h-14 w-full items-center justify-between gap-4 rounded-input px-3 py-2 text-left hover:bg-surface active:bg-surface">
                    <span className="min-w-0">
                      <span className="block font-semibold wrap-anywhere">{p.name}</span>
                      <span className="block text-meta text-ink-muted">
                        {p.sku} · {p.stock === null ? "chưa nhập kho" : `kho còn ${formatNumber(p.stock)} ${p.unit}`}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">{priceOf(p) > 0 ? formatPrice(priceOf(p)) : "Chưa có giá"}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-3">Không thấy mặt hàng nào như vậy.</p>
          )}
          <button type="button" onClick={create} className="mt-2 flex min-h-14 w-full items-center gap-2 rounded-input border border-ink-subtle px-3 py-2 text-left font-semibold text-brand-navy hover:bg-surface active:bg-surface">
            <Icon name="plus" className="size-5 shrink-0" />
            <span className="wrap-anywhere">Thêm hàng mới “{query.trim()}”</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
