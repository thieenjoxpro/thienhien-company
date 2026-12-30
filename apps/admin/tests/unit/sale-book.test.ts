import { describe, expect, it } from "vitest";
import { activeState, bookReducer, draftOf, newBook, type BookAction, type SaleBook } from "../../src/lib/sales/sale-book";
import { emptySale } from "../../src/lib/sales/sale-state";

const run = (...actions: BookAction[]): SaleBook => actions.reduce(bookReducer, newBook());
const add = (sku: string): BookAction => ({ type: "add", sku, price: 1000 });
const skus = (book: SaleBook) => activeState(book).lines.map((l) => l.sku);
const filled = { ...emptySale, customerId: 5 };

describe("nhiều đơn mở cùng lúc", () => {
  it("thao tác bán hàng chỉ chạm đơn đang mở", () => {
    const book = run(add("A"), { type: "open" }, add("B"));
    expect(skus(book)).toEqual(["B"]);
    expect(skus(bookReducer(book, { type: "switch", id: 1 }))).toEqual(["A"]);
  });

  it("số của đơn mới là số nhỏ nhất chưa dùng, xếp theo thứ tự", () => {
    const book = run(add("A"), { type: "open" }, add("B"), { type: "open" }, { type: "close", id: 2 }, { type: "open" });
    expect(book.tabs.map((t) => t.id)).toEqual([1, 2, 3]);
    expect(book.active).toBe(2);
  });

  it("bỏ đơn đang mở thì sang đơn liền trước; bỏ đơn cuối cùng thì còn một đơn trống", () => {
    const two = run(add("A"), { type: "open" }, add("B"));
    const left = bookReducer(two, { type: "close", id: 2 });
    expect(left.active).toBe(1);
    expect(skus(left)).toEqual(["A"]);
    expect(bookReducer(two, { type: "close", id: 1 }).active).toBe(2); // bỏ đơn khác thì vẫn ở đơn đang làm
    expect(bookReducer(left, { type: "close", id: 1 })).toEqual(newBook());
  });

  it("mở đơn có sẵn nội dung: dùng đơn đang trống, không thì thêm đơn; đơn y hệt đang mở thì chuyển sang nó", () => {
    expect(run({ type: "open", state: filled }).tabs).toEqual([{ id: 1, state: filled }]);
    const beside = run(add("A"), { type: "open", state: filled });
    expect(beside.tabs).toHaveLength(2);
    expect(beside.active).toBe(2);
    const again = [{ type: "switch", id: 1 }, { type: "open", state: filled }].reduce((b, a) => bookReducer(b, a as BookAction), beside);
    expect(again).toEqual(beside);
  });

  it("nháp chỉ giữ đơn có nội dung", () => {
    expect(draftOf(newBook())).toBeNull();
    expect(draftOf(run(add("A"), { type: "open" }))).toMatchObject({ active: 1, tabs: [{ id: 1 }] });
  });

  it("mở lại đơn y hệt thì dùng đơn đang có, kể cả khi đơn đó đã mang khoá của một lần chốt hỏng", () => {
    const book = run({ type: "open", state: filled }, { type: "key", key: "k1" });
    const again = bookReducer(book, { type: "open", state: filled });
    expect(again.tabs).toHaveLength(book.tabs.length);
    expect(activeState(again).key).toBe("k1");
    expect(activeState(bookReducer(again, { type: "key" }))).toEqual(filled);
  });
});
