// Các đơn đang mở cùng lúc ở màn bán hàng ("Đơn 1", "Đơn 2"): hàm thuần để test, cũng là dạng lưu nháp.
import { emptySale, hasContent, saleReducer, type SaleAction, type SaleState } from "./sale-state";

export interface SaleTab {
  /** Số trên nhãn: "Đơn 1". */
  id: number;
  state: SaleState;
}

export interface SaleBook {
  tabs: SaleTab[]; // luôn có ít nhất một đơn
  active: number;
}

/** Nhiều hơn thì nhãn không còn đứng vừa một hàng và khó nhớ đơn nào của ai. */
export const MAX_TABS = 4;

export type BookAction = SaleAction | { type: "load"; book: SaleBook } | { type: "open"; state?: SaleState } | { type: "switch"; id: number } | { type: "close"; id: number };

export const newBook = (state: SaleState = emptySale): SaleBook => ({ tabs: [{ id: 1, state }], active: 1 });

export const activeState = (book: SaleBook): SaleState => book.tabs.find((t) => t.id === book.active)?.state ?? emptySale;

const setActive = (book: SaleBook, state: SaleState): SaleBook => ({ ...book, tabs: book.tabs.map((t) => (t.id === book.active ? { ...t, state } : t)) });

/** Nội dung của đơn, không tính khoá của lần chốt. */
const content = (state: SaleState) => JSON.stringify({ ...state, key: undefined });

/** Mở thêm đơn, lấy số nhỏ nhất chưa dùng. Đơn có sẵn nội dung thì dùng luôn đơn đang trống, và không mở lại đơn y hệt. */
function open(book: SaleBook, state?: SaleState): SaleBook {
  if (state) {
    const same = book.tabs.find((t) => content(t.state) === content(state));
    if (same) return { ...book, active: same.id };
    if (!hasContent(activeState(book))) return setActive(book, state);
  }
  let id = 1;
  while (book.tabs.some((t) => t.id === id)) id += 1;
  return { tabs: [...book.tabs, { id, state: state ?? emptySale }].toSorted((a, b) => a.id - b.id), active: id };
}

/** Bỏ một đơn, chuyển sang đơn liền trước. Bỏ đơn cuối cùng thì còn lại một đơn trống. */
function close(book: SaleBook, id: number): SaleBook {
  const index = book.tabs.findIndex((t) => t.id === id);
  const tabs = book.tabs.filter((t) => t.id !== id);
  const next = tabs[Math.max(0, index - 1)];
  if (!next) return newBook();
  return { tabs, active: book.active === id ? next.id : book.active };
}

export function bookReducer(book: SaleBook, action: BookAction): SaleBook {
  switch (action.type) {
    case "load":
      return action.book;
    case "open":
      return open(book, action.state);
    case "switch":
      return { ...book, active: action.id };
    case "close":
      return close(book, action.id);
    default:
      return setActive(book, saleReducer(activeState(book), action));
  }
}

/** Phần đáng giữ làm nháp: chỉ các đơn có nội dung; null là không còn gì để giữ. */
export function draftOf(book: SaleBook): SaleBook | null {
  const tabs = book.tabs.filter((t) => hasContent(t.state));
  const first = tabs[0];
  if (!first) return null;
  return { tabs, active: tabs.some((t) => t.id === book.active) ? book.active : first.id };
}
