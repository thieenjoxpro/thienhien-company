"use client";

import { useEffect, useRef, useState } from "react";
import type { SaleLine } from "@/lib/sales/sale-state";
import type { ReceiptSource } from "@/lib/sales/stock-receipt";

/** Phiếu nhập gửi đi mà không có trả lời, kèm khoá của lần gửi. */
export interface HeldReceipt {
  key: string;
  source: ReceiptSource;
  supplier: string;
  note: string;
  lines: SaleLine[];
}

const NAME = "th-phieu-nhap-do";
const here = () => window.location.pathname + window.location.search;

function read(): HeldReceipt | null {
  try {
    const data = JSON.parse(window.sessionStorage.getItem(NAME) ?? "null") as (HeldReceipt & { at?: string }) | null;
    return data?.at === here() && Array.isArray(data.lines) ? data : null;
  } catch {
    return null;
  }
}

/**
 * Giữ phiếu chưa rõ đã lưu chưa trong phiên của tab: tải lại trang hay đăng nhập lại thì `restore` nhận lại đủ chữ và khoá cũ,
 * bấm lưu tiếp không cộng kho hai lần. Chỉ giữ khi gửi hỏng, lưu được hoặc bỏ thì xoá.
 */
export function useHeldReceipt(restore: (receipt: HeldReceipt) => void) {
  const [held, setHeld] = useState(false);
  const ready = useRef(false);
  useEffect(() => {
    if (ready.current) return;
    ready.current = true;
    const receipt = read();
    if (!receipt) return;
    restore(receipt);
    setHeld(true);
  }, [restore]);
  const keep = (receipt: HeldReceipt | null) => {
    if (!receipt) setHeld(false);
    try {
      if (receipt) window.sessionStorage.setItem(NAME, JSON.stringify({ ...receipt, at: here() }));
      else window.sessionStorage.removeItem(NAME);
    } catch {
      // bộ nhớ bị chặn: không giữ được, phiếu vẫn lưu được khi có mạng lại
    }
  };
  return { held, keep };
}
