"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { loadCustomerContext } from "@/actions/sales";
import { newKey } from "@/lib/sales/client-key";
import { readDraft, writeDraft } from "@/lib/sales/draft";
import { activeState, bookReducer, newBook, type SaleTab } from "@/lib/sales/sale-book";
import { hasContent, type SaleState } from "@/lib/sales/sale-state";
import type { CustomerContext } from "@/lib/sales/types";

/**
 * Các đơn đang mở, có tự lưu nháp: mở lại trang thì khôi phục (restored = true để báo), mỗi lần đổi thì ghi
 * localStorage sau 500ms. `initial` (tạo lại từ đơn cũ, bán cho khách này) mở thành đơn mới cạnh các đơn dở.
 * Đơn vừa có nội dung là có khoá của lần chốt.
 */
export function useSaleBook(key: string, initial: SaleState | null) {
  const [book, dispatch] = useReducer(bookReducer, initial, (state) => newBook(state ?? undefined));
  const [restored, setRestored] = useState(false);
  const [dropped, setDropped] = useState<SaleTab | null>(null);
  const ready = useRef(false);
  const done = useRef(false); // đơn đã lưu: hẹn giờ ghi nháp còn treo không được ghi lại

  // Đứng trước chỗ đọc nháp: lần chạy đầu bỏ qua, để đơn đọc từ nháp giữ khoá cũ của nó
  useEffect(() => {
    const active = activeState(book);
    if (ready.current && !done.current && !active.key && hasContent(active)) dispatch({ type: "key", key: newKey() });
  }, [book]);

  useEffect(() => {
    if (ready.current) return;
    ready.current = true;
    const draft = readDraft(key);
    // Bấm Quay lại từ màn phiếu: trang dựng lại với `initial` cũ mà địa chỉ đã bỏ ?tu=. Đơn đó đã chốt rồi, không mở lần nữa
    const asked = initial && window.location.search ? initial : null;
    if (draft || !asked) dispatch({ type: "load", book: draft ?? newBook() });
    if (draft && !asked) setRestored(true);
    if (!asked) return;
    dispatch({ type: "open", state: asked });
    // Bỏ ?tu=, ?khach= khỏi địa chỉ: tải lại trang thì tiếp tục đơn đang sửa, không mở thêm đơn nữa
    window.history.replaceState(null, "", window.location.pathname);
  }, [key, initial]);

  useEffect(() => {
    if (!ready.current || done.current) return;
    const timer = window.setTimeout(() => {
      if (!done.current) writeDraft(key, book);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [key, book]);

  const without = () => bookReducer(book, { type: "close", id: book.active });
  /** Bỏ đơn đang mở, giữ lại bản vừa bỏ để lấy lại được. */
  const drop = () => {
    setDropped(book.tabs.find((t) => t.id === book.active) ?? null);
    setRestored(false);
    writeDraft(key, without());
    dispatch({ type: "close", id: book.active });
  };
  const undo = () => {
    if (dropped) dispatch({ type: "open", state: dropped.state });
    setDropped(null);
  };
  /** Đơn đang mở đã lưu xong: xoá nháp của nó, các đơn khác còn nguyên. */
  const finish = () => {
    done.current = true;
    writeDraft(key, without());
  };
  return { book, state: activeState(book), dispatch, restored, dropped, drop, undo, finish };
}

/** Nợ cũ, giá lần trước, đơn gần nhất của khách đang chọn; null khi đang tải hoặc chưa chọn khách. */
export function useCustomerContext(customerId: number | null): CustomerContext | null {
  const [loaded, setLoaded] = useState<{ id: number; context: CustomerContext } | null>(null);
  useEffect(() => {
    if (!customerId) return;
    let live = true;
    loadCustomerContext(customerId).then(
      (context) => live && setLoaded({ id: customerId, context }),
      () => live && setLoaded({ id: customerId, context: { debt: 0, lastPrices: {}, lastOrder: null } }),
    );
    return () => {
      live = false;
    };
  }, [customerId]);
  return loaded && loaded.id === customerId ? loaded.context : null;
}
