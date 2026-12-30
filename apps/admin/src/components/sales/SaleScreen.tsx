"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "catalogue/cn";
import { Button } from "@/components/ui/Button";
import { draftKey } from "@/lib/sales/draft";
import type { BookAction } from "@/lib/sales/sale-book";
import { hasContent, type SaleState } from "@/lib/sales/sale-state";
import { suggestPrice, type SaleCustomer, type SaleProduct } from "@/lib/sales/types";
import { CounterBar } from "./CounterBar";
import { CounterPart } from "./CounterPart";
import { CustomerPicker } from "./CustomerPicker";
import { NewProductForm } from "./NewProductForm";
import { PaymentBox } from "./PaymentBox";
import { ProductSearch } from "./ProductSearch";
import { SaleBar } from "./SaleBar";
import { SaleCart } from "./SaleCart";
import { SaleTabs } from "./SaleTabs";
import { useNewProduct } from "./use-new-product";
import { useCustomerContext, useSaleBook } from "./use-sale";
import { useSubmit } from "./use-submit";

interface Props {
  /** Máy đang bật chữ lớn. */
  large: boolean;
  products: SaleProduct[];
  customers: SaleCustomer[];
  frequent: SaleCustomer[];
  top: SaleProduct[];
  user: string;
  /** Tạo lại từ đơn cũ (?tu=) hoặc bán cho một khách (?khach=). */
  initial: SaleState | null;
  links?: ReactNode;
  notice?: ReactNode;
}

const STATUS = "flex flex-wrap items-center justify-between gap-3 rounded-input bg-booked-tint px-4 py-2 font-semibold text-booked wrap-anywhere";

/** Màn bán hàng kiểu quầy: trái là hàng của đơn, phải là khách, tiền và nút chốt. Một màn, không hộp thoại, không bước. */
export function SaleScreen({ large, products: listed, customers: initialCustomers, frequent, top, user, initial, links, notice }: Props) {
  const { book, state, dispatch, restored, dropped, drop, undo, finish } = useSaleBook(draftKey(user), initial);
  const [customers, setCustomers] = useState(initialCustomers);
  const [current, setCurrent] = useState<string | null>(null);
  const picked = useRef<number | null>(null); // khách vừa chọn, đang chờ tải giá đã bán cho họ
  const context = useCustomerContext(state.customerId);
  const customer = customers.find((c) => c.id === state.customerId) ?? null;
  const { errors, saving, failure, submit, reset } = useSubmit(state, customer?.walkIn ?? false, dispatch, finish);
  const priceOf = (p: SaleProduct) => suggestPrice(p, customer?.kind ?? null, context?.lastPrices ?? {});
  const add = (p: SaleProduct) => {
    setCurrent(p.sku);
    dispatch({ type: "add", sku: p.sku, price: priceOf(p) });
  };
  const { products, draftName, saved, cart, open, close, finish: addNew } = useNewProduct(listed, add);
  const bySku = new Map(products.map((p) => [p.sku, p]));

  // Chọn hàng trước, chọn khách sau: có giá của khách rồi thì điền lại các dòng người bán chưa tự gõ giá
  useEffect(() => {
    if (!context || !customer || picked.current !== customer.id) return;
    picked.current = null;
    const prices = new Map(products.map((p) => [p.sku, suggestPrice(p, customer.kind, context.lastPrices)]));
    dispatch({ type: "suggest", priceOf: (sku) => prices.get(sku) ?? null });
  }, [context, customer, products, dispatch]);

  const move = (action: BookAction | (() => void)) => {
    reset();
    close();
    setCurrent(null);
    if (typeof action === "function") action();
    else dispatch(action);
  };
  const pick = (c: SaleCustomer) => {
    if (!customers.some((x) => x.id === c.id)) setCustomers([...customers, c]);
    picked.current = c.id;
    dispatch({ type: "customer", id: c.id, paidMode: c.kind === "le" ? "full" : "none" });
  };
  const repeat = () => {
    const lines = (context?.lastOrder?.lines ?? []).flatMap((l) => {
      const p = bySku.get(l.sku);
      return p ? [{ sku: l.sku, quantity: l.quantity, price: priceOf(p) }] : [];
    });
    dispatch({ type: "replace", lines });
  };

  return (
    <div className={cn("min-h-dvh bg-surface text-sale", large && "large-type")}>
      <CounterBar
        large={large}
        links={links}
        search={<ProductSearch products={products} priceOf={priceOf} onAdd={add} onNew={open} />}
        tabs={<SaleTabs book={book} locked={saving} onSwitch={(id) => move({ type: "switch", id })} onOpen={() => move({ type: "open" })} />}
      />
      <main id="noi-dung" className="flex flex-col gap-4 p-4 lg:counter-main">
        {notice}
        <div className="flex flex-col gap-4 lg:counter-panes">
          <section ref={cart} aria-label="Hàng" className="@container flex flex-col gap-4 rounded-card bg-ground p-3 lift-card max-lg:order-2 lg:p-4">
            {draftName !== null ? (
              <NewProductForm key={draftName} initialName={draftName} onSaved={(p) => addNew(p, true)} onUse={(p) => addNew(p, false)} onCancel={close} />
            ) : saved ? (
              <p role="status" className={STATUS}>
                Đã lưu hàng mới {saved.name}, mã {saved.sku}.
              </p>
            ) : dropped ? (
              <div role="status" className={STATUS}>
                Đã bỏ Đơn {dropped.id}.
                <Button variant="secondary" icon="undo" fit onClick={() => move(undo)}>
                  Lấy lại đơn này
                </Button>
              </div>
            ) : restored ? (
              <p role="status" className={STATUS}>
                Đang tiếp tục đơn chưa xong.
              </p>
            ) : null}
            <SaleCart
              state={state}
              products={bySku}
              top={top}
              lastPrices={customer && !customer.walkIn && context ? context.lastPrices : {}}
              current={current}
              errors={errors}
              priceOf={priceOf}
              dispatch={dispatch}
              onAdd={add}
              onNew={draftName === null ? () => open() : null}
              onTouch={setCurrent}
              onDrop={hasContent(state) || book.tabs.length > 1 ? () => move(drop) : null}
            />
          </section>
          <div className="max-lg:contents lg:flex lg:min-h-0 lg:flex-col lg:rounded-card lg:bg-ground lg:lift-card">
            <div key={book.active} className="max-lg:contents lg:relative lg:flex lg:min-h-0 lg:grow lg:flex-col lg:gap-4 lg:overflow-y-auto lg:p-4">
              <CounterPart id="buoc-khach" title="Khách" aside={<p className="text-meta text-ink-muted">Người bán: {user}</p>} className="max-lg:order-1">
                <CustomerPicker customers={customers} frequent={frequent} selected={customer} context={context} error={errors.customer} onPick={pick} onClear={() => dispatch({ type: "customer", id: null })} onRepeat={repeat} />
              </CounterPart>
              <CounterPart id="buoc-tien" title="Tiền" quiet className="max-lg:order-3 lg:border-t lg:border-line lg:pt-4">
                <PaymentBox state={state} errors={errors} hasLedger={customer !== null && !customer.walkIn} dispatch={dispatch} />
              </CounterPart>
            </div>
            <SaleBar customerName={customer?.name ?? null} state={state} saving={saving} failure={failure} onSubmit={submit} />
          </div>
        </div>
        <div aria-hidden="true" className="h-40 lg:hidden" />
      </main>
    </div>
  );
}
