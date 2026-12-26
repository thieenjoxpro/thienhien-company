"use client";

import { useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { SaleProduct } from "@/lib/sales/types";

/** Thêm mặt hàng chưa có ngay lúc bán: form đang mở hay đóng, các mặt hàng vừa thêm, và đưa hàng mới vào đơn. */
export function useNewProduct(listed: SaleProduct[], onAdd: (product: SaleProduct) => void) {
  const [added, setAdded] = useState<SaleProduct[]>([]);
  const [draftName, setDraftName] = useState<string | null>(null); // null: form đang đóng
  const [saved, setSaved] = useState<SaleProduct | null>(null);
  const cart = useRef<HTMLElement>(null);
  // Máy chủ nạp lại trang thì mặt hàng mới đã nằm trong danh sách gửi xuống
  const products = useMemo(() => [...listed, ...added.filter((p) => !listed.some((l) => l.sku === p.sku))], [listed, added]);

  /** `typed` là chữ ở ô Tìm hàng; đang gõ mã thì không lấy làm tên. */
  const open = (typed = "") => {
    const text = typed.trim();
    setSaved(null);
    setDraftName(/^th-?[a-z]{2}\d*$/i.test(text) ? "" : text.charAt(0).toUpperCase() + text.slice(1));
  };
  const close = () => {
    setSaved(null);
    setDraftName(null);
  };
  const finish = (product: SaleProduct, fresh: boolean) => {
    flushSync(() => {
      setAdded((list) => [...list.filter((p) => p.sku !== product.sku), product]);
      setSaved(fresh ? product : null);
      setDraftName(null);
      onAdd(product);
    });
    // Có chuột thì gõ luôn số lượng của dòng vừa thêm (dòng mới nằm trên cùng); điện thoại thì không bật bàn phím
    if (!fresh || !window.matchMedia("(pointer: fine)").matches) return;
    const quantity = cart.current?.querySelector<HTMLInputElement>("ol input");
    quantity?.focus();
    quantity?.select();
  };
  return { products, draftName, saved, cart, open, close, finish };
}
