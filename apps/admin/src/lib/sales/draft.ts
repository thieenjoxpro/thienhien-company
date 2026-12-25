// Nháp các đơn đang bán dở trong localStorage, mỗi người đăng nhập một khoá. Trình duyệt chặn bộ nhớ thì bỏ qua, không lỗi.
import { draftOf, newBook, type SaleBook } from "./sale-book";
import { emptySale, type SaleState } from "./sale-state";

const PREFIX = "th-ban-hang-nhap:";
const VERSION = 2;

export const draftKey = (user: string) => `${PREFIX}${user}`;

const valid = (state?: SaleState): state is SaleState => Array.isArray(state?.lines);

/** Bản 1 chỉ có một đơn ({ v: 1, state }): đọc thành sổ có một đơn. */
export function readDraft(key: string): SaleBook | null {
  try {
    const data = JSON.parse(window.localStorage.getItem(key) ?? "null") as { v?: number; state?: SaleState; book?: SaleBook } | null;
    if (data?.v === 1 && valid(data.state)) return draftOf(newBook({ ...emptySale, ...data.state }));
    if (data?.v !== VERSION || !data.book?.tabs.every((t) => valid(t.state))) return null;
    return draftOf({ ...data.book, tabs: data.book.tabs.map((t) => ({ ...t, state: { ...emptySale, ...t.state } })) });
  } catch {
    return null;
  }
}

/** Ghi các đơn có nội dung; không còn đơn nào thì xoá khoá. */
export function writeDraft(key: string, book: SaleBook): void {
  try {
    const draft = draftOf(book);
    if (draft) window.localStorage.setItem(key, JSON.stringify({ v: VERSION, book: draft }));
    else window.localStorage.removeItem(key);
  } catch {
    // bộ nhớ đầy hoặc bị chặn: nháp không lưu được, đơn vẫn bán được
  }
}
