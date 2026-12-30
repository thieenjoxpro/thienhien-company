// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SaleScreen } from "../../src/components/sales/SaleScreen";
import { emptySale, type SaleState } from "../../src/lib/sales/sale-state";
import type { CustomerContext, SaleCustomer, SaleProduct } from "../../src/lib/sales/types";

const server = vi.hoisted(() => ({
  context: { debt: 1_200_000, lastPrices: { "TH-BL03": 17_000 }, lastOrder: { id: 9, createdAt: "2026-11-20T03:00:00Z", lines: [{ sku: "TH-BL03", quantity: 5, unitPrice: 17_000 }, { sku: "TH-PN04", quantity: 2, unitPrice: 115_000 }] } } as CustomerContext,
  submit: vi.fn(),
  push: vi.fn(),
  addProduct: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: server.push }), usePathname: () => "/ban-hang" }));
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));
vi.mock("../../src/actions/sales", () => ({
  loadCustomerContext: vi.fn(async () => server.context),
  submitOrder: server.submit,
  addCustomer: vi.fn(),
  addProduct: server.addProduct,
}));

const products: SaleProduct[] = [
  { sku: "TH-BL03", name: "Bản lề cối 16 ly", unit: "cái", price: 18_000, stock: 100 },
  { sku: "TH-PN04", name: "Pano dập trống đồng", unit: "tấm", price: 120_000, stock: 1 },
  { sku: "TH-TN02", name: "Tôn phẳng 1 ly", unit: "tấm", price: 520_000, stock: 50 },
];
const walkIn: SaleCustomer = { id: 1, name: "Khách lẻ", phone: null, kind: "le", walkIn: true };
const hung: SaleCustomer = { id: 2, name: "Anh Hùng", phone: "0901 234 567", kind: "si", walkIn: false };

const show = (initial: SaleState | null = null) =>
  render(<SaleScreen large={false} products={products} customers={[walkIn, hung]} frequent={[walkIn, hung]} top={products} user="chu-xuong" initial={initial} />);

/** Có `initial` là vào bằng địa chỉ ?tu= hoặc ?khach=, như trang thật. */
const renderScreen = (initial: SaleState | null = null) => {
  window.history.replaceState(null, "", initial ? "/ban-hang?tu=9" : "/ban-hang");
  return show(initial);
};

const KEY = "th-ban-hang-nhap:chu-xuong";
const cart = () => screen.getByRole("list", { name: "Hàng trong đơn" });
/** Dòng của một mặt hàng trong đơn. */
const row = (name: string) => within(within(cart()).getByText(name).closest("li") as HTMLElement);
/** Cả câu có số tiền: số tiền nằm trong thẻ riêng nên getByText chỉ khớp phần chữ đứng trước. */
const sentence = (label: string, scope: Pick<typeof screen, "getByText"> = screen) => scope.getByText(label).textContent;
const tile = (name: string) => fireEvent.click(within(screen.getByRole("list", { name: "Mặt hàng hay bán" })).getByText(name));
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

const flush = () => act(async () => {});

describe("màn bán hàng", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    server.submit.mockReset();
    server.push.mockReset();
    window.requestAnimationFrame = (cb) => (cb(0), 0);
    Element.prototype.scrollIntoView = vi.fn();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("chọn khách từ lưới khách quen: hiện tên to, nợ cũ, nút Bán giống lần trước", async () => {
    renderScreen();
    fireEvent.click(within(screen.getByRole("list", { name: "Khách hay mua" })).getByText("Anh Hùng"));
    await flush();
    expect(screen.getByText("Nợ cũ: 1.200.000 đ")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Bán giống lần trước" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Đổi khách" })).toBeTruthy();
  });

  it("Bán giống lần trước điền đúng dòng, giá theo giá gợi ý, hiện giá lần trước", async () => {
    renderScreen();
    fireEvent.click(screen.getByText("Anh Hùng"));
    await flush();
    fireEvent.click(screen.getByRole("button", { name: "Bán giống lần trước" }));
    // dòng mới nhất nằm trên cùng, số thứ tự vẫn theo lúc thêm
    expect(within(cart()).getAllByRole("listitem").map((li) => li.textContent?.slice(0, 1))).toEqual(["2", "1"]);
    const hinge = row("Bản lề cối 16 ly");
    expect(hinge.getByLabelText("Số lượng")).toHaveProperty("value", "5");
    expect(hinge.getByLabelText("Đơn giá")).toHaveProperty("value", "17.000");
    expect(sentence("Lần trước:", hinge)).toBe("Lần trước: 17.000 đ");
    // pano không có trong lastPrices của khách: dùng giá bảng
    const pano = row("Pano dập trống đồng");
    expect(pano.getByLabelText("Đơn giá")).toHaveProperty("value", "120.000");
    // pano bán 2 tấm, kho còn 1: cảnh báo vàng, không chặn
    expect(pano.getByText("Kho chỉ còn 1 tấm")).toBeTruthy();
  });

  it("nút cộng trừ đổi số lượng và thành tiền ngay", () => {
    renderScreen();
    fireEvent.click(within(screen.getByRole("list", { name: "Mặt hàng hay bán" })).getByText("Bản lề cối 16 ly"));
    fireEvent.click(screen.getByRole("button", { name: "Thêm 1 cái" }));
    fireEvent.click(screen.getByRole("button", { name: "Thêm 1 cái" }));
    expect(screen.getByLabelText("Số lượng")).toHaveProperty("value", "3");
    fireEvent.click(screen.getByRole("button", { name: "Bớt 1 cái" }));
    expect(screen.getByLabelText("Số lượng")).toHaveProperty("value", "2");
    expect(row("Bản lề cối 16 ly").getByText("36.000 đ")).toBeTruthy();
  });

  it("số bằng chữ hiện ngay dưới ô tiền và dưới tổng tiền", () => {
    renderScreen();
    fireEvent.click(screen.getByText("Khách lẻ"));
    fireEvent.click(screen.getByText("Tôn phẳng 1 ly"));
    fireEvent.change(screen.getByLabelText("Giảm giá"), { target: { value: "20000", selectionStart: 5 } });
    expect(screen.getByLabelText("Giảm giá")).toHaveProperty("value", "20.000");
    expect(screen.getByText("Hai mươi nghìn đồng")).toBeTruthy();
    expect(screen.getAllByText("Năm trăm nghìn đồng").length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByRole("button", { name: "Chưa trả" }));
    expect(sentence("Còn nợ thêm:")).toBe("Còn nợ thêm: 500.000 đ");
  });

  it("tự lưu nháp và khôi phục khi mở lại, có nút Bỏ đơn này", async () => {
    const first = renderScreen();
    fireEvent.click(screen.getByText("Khách lẻ"));
    fireEvent.click(screen.getByText("Tôn phẳng 1 ly"));
    await act(async () => vi.advanceTimersByTime(600));
    first.unmount();
    expect(window.localStorage.getItem(KEY)).toContain("TH-TN02");
    renderScreen();
    await flush();
    expect(screen.getByText("Đang tiếp tục đơn chưa xong.")).toBeTruthy();
    expect(within(screen.getByRole("list", { name: "Hàng trong đơn" })).getByText(/Tôn phẳng 1 ly/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Bỏ đơn này" }));
    expect(screen.queryByRole("list", { name: "Hàng trong đơn" })).toBeNull();
    expect(window.localStorage.getItem(KEY)).toBeNull(); // xoá ngay, không đợi hẹn giờ
    // bỏ nhầm thì lấy lại được, không cần hỏi trước khi bỏ
    press("Lấy lại đơn này");
    expect(row("Tôn phẳng 1 ly").getByLabelText("Số lượng")).toHaveProperty("value", "1");
  });

  it("nháp kiểu cũ (một đơn) vẫn mở lại được", () => {
    window.localStorage.setItem(KEY, JSON.stringify({ v: 1, state: { customerId: 1, lines: [{ sku: "TH-TN02", quantity: "2", price: "520.000" }], discount: "", paidMode: "full", paid: "", note: "" } }));
    renderScreen();
    expect(screen.getByText("Đang tiếp tục đơn chưa xong.")).toBeTruthy();
    expect(row("Tôn phẳng 1 ly").getByLabelText("Số lượng")).toHaveProperty("value", "2");
  });

  it("nhiều đơn cùng lúc: mỗi đơn giữ hàng, khách và lỗi riêng; chốt một đơn thì đơn kia còn nguyên", async () => {
    server.submit.mockResolvedValue({ ok: true, id: 8, warnings: [] });
    renderScreen();
    tile("Tôn phẳng 1 ly");
    press("Xong, in phiếu"); // thiếu khách: Đơn 1 có lỗi
    expect(screen.getByText("Chưa chọn khách.")).toBeTruthy();
    press("Thêm đơn");
    expect(screen.getByRole("button", { name: "Đơn 2" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByText("Chưa chọn khách.")).toBeNull();
    expect(screen.queryByRole("list", { name: "Hàng trong đơn" })).toBeNull();
    fireEvent.click(screen.getByText("Khách lẻ"));
    tile("Bản lề cối 16 ly");
    press("Đơn 1");
    expect(within(cart()).queryByText("Bản lề cối 16 ly")).toBeNull();
    expect(row("Tôn phẳng 1 ly")).toBeTruthy();
    press("Đơn 2");
    press("Xong, in phiếu");
    await flush();
    await act(async () => vi.advanceTimersByTime(600));
    expect(server.submit).toHaveBeenCalledWith(expect.objectContaining({ lines: [{ sku: "TH-BL03", quantity: 1, unitPrice: 18_000 }] }), expect.any(String));
    const draft = window.localStorage.getItem(KEY);
    expect(draft).toContain("TH-TN02");
    expect(draft).not.toContain("TH-BL03");
  });

  it("tạo lại từ đơn cũ khi đang có đơn dở: mở thành đơn mới, không đè nháp", () => {
    window.localStorage.setItem(KEY, JSON.stringify({ v: 2, book: { active: 1, tabs: [{ id: 1, state: { ...emptySale, customerId: 1, lines: [{ sku: "TH-TN02", quantity: "2", price: "520.000" }] } }] } }));
    renderScreen({ ...emptySale, customerId: 2, lines: [{ sku: "TH-PN04", quantity: "3", price: "120.000" }] });
    expect(row("Pano dập trống đồng").getByLabelText("Số lượng")).toHaveProperty("value", "3");
    press("Đơn 1");
    expect(row("Tôn phẳng 1 ly").getByLabelText("Số lượng")).toHaveProperty("value", "2");
  });

  it("chọn hàng trước, chọn khách sau: điền lại giá của khách, giá người bán tự gõ thì giữ", async () => {
    renderScreen();
    tile("Bản lề cối 16 ly");
    tile("Tôn phẳng 1 ly");
    expect(row("Bản lề cối 16 ly").getByLabelText("Đơn giá")).toHaveProperty("value", "18.000");
    fireEvent.change(row("Tôn phẳng 1 ly").getByLabelText("Đơn giá"), { target: { value: "500000", selectionStart: 6 } });
    fireEvent.click(screen.getByText("Anh Hùng"));
    await flush();
    expect(row("Bản lề cối 16 ly").getByLabelText("Đơn giá")).toHaveProperty("value", "17.000");
    expect(row("Tôn phẳng 1 ly").getByLabelText("Đơn giá")).toHaveProperty("value", "500.000");
  });

  it("khách đưa tờ chẵn: hiện tiền thừa, đơn chỉ ghi đúng tổng; khách sỉ được chọn trừ vào nợ", async () => {
    server.submit.mockResolvedValue({ ok: false, errors: {} });
    renderScreen();
    fireEvent.click(screen.getByText("Khách lẻ"));
    tile("Bản lề cối 16 ly");
    press("50.000");
    expect(sentence("Tiền thừa trả khách:")).toBe("Tiền thừa trả khách: 32.000 đ");
    expect(screen.queryByRole("button", { name: "Trừ vào nợ" })).toBeNull(); // khách vãng lai không có sổ nợ
    press("Xong, in phiếu");
    await flush();
    expect(server.submit).toHaveBeenLastCalledWith(expect.objectContaining({ paid: 18_000, method: "tien-mat" }), expect.any(String));
    press("Đổi khách");
    fireEvent.click(screen.getByText("Anh Hùng"));
    await flush();
    press("50.000"); // giá của khách này là 17.000
    press("Trừ vào nợ");
    expect(sentence("Trừ vào nợ:")).toBe("Trừ vào nợ: 33.000 đ");
    press("Chuyển khoản");
    expect(screen.queryByRole("button", { name: "50.000" })).toBeNull();
    press("Xong, in phiếu");
    await flush();
    expect(server.submit).toHaveBeenLastCalledWith(expect.objectContaining({ paid: 50_000, method: "chuyen-khoan" }), expect.any(String));
  });

  it("ô Tìm hàng: Enter thêm kết quả trên cùng, gõ đúng mã thì ra đúng mặt hàng đó", () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });
    renderScreen();
    const search = screen.getByLabelText("Tìm hàng");
    fireEvent.change(search, { target: { value: "th-tn02" } });
    fireEvent.keyDown(search, { key: "Enter" });
    expect(row("Tôn phẳng 1 ly").getByLabelText("Số lượng")).toHaveProperty("value", "1");
    expect(search).toHaveProperty("value", "");
    expect(document.activeElement).toBe(search);
    fireEvent.change(search, { target: { value: "khong co gi" } });
    expect(screen.getByText("Không thấy mặt hàng nào như vậy.")).toBeTruthy();
  });

  it("hàng chưa có: Enter mở form kèm tên vừa gõ, lưu xong vào đơn đúng giá và con trỏ ở ô số lượng", async () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });
    server.addProduct.mockResolvedValueOnce({ ok: false, errors: { price: "Nhập đơn giá." }, existing: null });
    renderScreen();
    const search = screen.getByLabelText("Tìm hàng");
    fireEvent.change(search, { target: { value: "keo dán ron" } });
    fireEvent.keyDown(search, { key: "Enter" });
    expect(screen.getByLabelText("Tên hàng")).toHaveProperty("value", "Keo dán ron");
    expect(document.activeElement).toBe(screen.getByLabelText("Đơn giá"));
    press("Lưu và thêm vào đơn");
    await flush();
    expect(screen.getByText("Nhập đơn giá.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Đơn giá"), { target: { value: "15000", selectionStart: 5 } });
    expect(screen.queryByText("Nhập đơn giá.")).toBeNull();
    fireEvent.click(screen.getByLabelText("kg"));
    server.addProduct.mockResolvedValueOnce({ ok: true, product: { sku: "TH-HK01", name: "Keo dán ron", unit: "kg", price: 15_000, stock: null } });
    press("Lưu và thêm vào đơn");
    await flush();
    expect(server.addProduct).toHaveBeenLastCalledWith({ name: "Keo dán ron", price: 15_000, unit: "kg" });
    expect(screen.queryByLabelText("Tên hàng")).toBeNull();
    expect(screen.getByText("Đã lưu hàng mới Keo dán ron, mã TH-HK01.")).toBeTruthy();
    const line = row("Keo dán ron");
    expect(line.getByLabelText("Đơn giá")).toHaveProperty("value", "15.000");
    expect(line.getByText("Chưa nhập kho")).toBeTruthy();
    expect(document.activeElement).toBe(line.getByLabelText("Số lượng"));
    // lần sau tìm là thấy
    fireEvent.change(search, { target: { value: "keo" } });
    expect(within(screen.getByRole("list", { name: "Mặt hàng tìm được" })).getByText("Keo dán ron")).toBeTruthy();
  });

  it("tên đã có thì dùng luôn mặt hàng đó; mạng rớt thì báo và giữ nguyên chữ đã gõ", async () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: false });
    renderScreen();
    press("Thêm hàng mới");
    fireEvent.change(screen.getByLabelText("Tên hàng"), { target: { value: "tôn phẳng 1 ly" } });
    server.addProduct.mockRejectedValueOnce(new Error("mạng"));
    press("Lưu và thêm vào đơn");
    await flush();
    expect(screen.getByRole("alert").textContent).toContain("Chưa lưu được");
    expect(screen.getByLabelText("Tên hàng")).toHaveProperty("value", "tôn phẳng 1 ly");
    server.addProduct.mockResolvedValueOnce({ ok: false, errors: { name: "Đã có mặt hàng tên này, mã TH-TN02." }, existing: products[2] });
    press("Lưu và thêm vào đơn");
    await flush();
    fireEvent.click(screen.getByText("Dùng Tôn phẳng 1 ly"));
    expect(row("Tôn phẳng 1 ly").getByLabelText("Đơn giá")).toHaveProperty("value", "520.000");
    expect(screen.queryByLabelText("Tên hàng")).toBeNull();
  });

  it("lỗi hiện cạnh trường, không tự mất, hết khi đã sửa; không gọi máy chủ khi còn lỗi", async () => {
    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Xong, in phiếu" }));
    await flush();
    expect(screen.getByText("Chưa chọn khách.")).toBeTruthy();
    expect(screen.getByText("Chưa chọn hàng nào.")).toBeTruthy();
    expect(server.submit).not.toHaveBeenCalled();
    await act(async () => vi.advanceTimersByTime(10_000));
    expect(screen.getByText("Chưa chọn hàng nào.")).toBeTruthy();
    fireEvent.click(screen.getByText("Khách lẻ"));
    expect(screen.queryByText("Chưa chọn khách.")).toBeNull();
    fireEvent.click(screen.getByText("Bản lề cối 16 ly"));
    fireEvent.change(screen.getByLabelText("Số lượng"), { target: { value: "0" } });
    expect(screen.getByText("Số lượng phải lớn hơn 0.")).toBeTruthy();
  });

  it("lưu xong: nút chốt vẫn khoá (không lưu trùng), hẹn giờ nháp còn treo không ghi lại nháp", async () => {
    server.submit.mockResolvedValue({ ok: true, id: 7, warnings: [] });
    renderScreen();
    fireEvent.click(screen.getByText("Khách lẻ"));
    fireEvent.click(screen.getByText("Bản lề cối 16 ly"));
    // bấm chốt ngay, chưa đủ 500ms của nháp
    fireEvent.click(screen.getByRole("button", { name: "Xong, in phiếu" }));
    await flush();
    await act(async () => vi.advanceTimersByTime(600));
    expect(screen.getByRole("button", { name: "Đang lưu" })).toHaveProperty("disabled", true);
    fireEvent.click(screen.getByRole("button", { name: "Đang lưu" }));
    await flush();
    expect(server.submit).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem(KEY)).toBeNull();
  });

  it("máy chủ không trả lời: báo lỗi nằm yên, đơn còn nguyên, bấm lại được", async () => {
    server.submit.mockRejectedValue(new Error("mất mạng"));
    renderScreen();
    fireEvent.click(screen.getByText("Khách lẻ"));
    fireEvent.click(screen.getByText("Bản lề cối 16 ly"));
    fireEvent.click(screen.getByRole("button", { name: "Xong, in phiếu" }));
    await flush();
    expect(screen.getByRole("alert").textContent).toContain("Chưa rõ đơn đã lưu chưa");
    expect(screen.getByRole("button", { name: "Xong, in phiếu" })).toHaveProperty("disabled", false);
    expect(within(screen.getByRole("list", { name: "Hàng trong đơn" })).getByText(/Bản lề cối 16 ly/)).toBeTruthy();
  });

  it("mất trả lời của máy chủ: bấm lại, kể cả sau khi tải lại trang, vẫn gửi đúng khoá cũ", async () => {
    server.submit.mockRejectedValue(new Error("mất mạng"));
    renderScreen();
    tile("Bản lề cối 16 ly");
    fireEvent.click(screen.getByText("Khách lẻ"));
    press("Xong, in phiếu");
    await flush();
    press("Xong, in phiếu");
    await flush();
    await act(async () => vi.advanceTimersByTime(600));
    cleanup();
    renderScreen();
    await flush();
    press("Xong, in phiếu");
    await flush();
    const keys = server.submit.mock.calls.map((call) => call[1] as string);
    expect(keys).toHaveLength(3);
    expect(new Set(keys).size).toBe(1);
  });

  it("mở cùng một đơn dở ở hai tab: hai tab gửi cùng khoá, máy chủ chỉ ghi một đơn và màn phiếu nói rõ", async () => {
    server.submit.mockResolvedValue({ ok: true, id: 7, warnings: [], again: true });
    renderScreen();
    fireEvent.click(screen.getByText("Khách lẻ"));
    tile("Tôn phẳng 1 ly");
    await act(async () => vi.advanceTimersByTime(600));
    const draft = window.localStorage.getItem(KEY) ?? "";
    cleanup(); // tab thứ nhất
    for (let tab = 1; tab <= 2; tab += 1) {
      window.localStorage.setItem(KEY, draft);
      renderScreen();
      await flush();
      press("Xong, in phiếu");
      await flush();
      cleanup();
    }
    const keys = server.submit.mock.calls.map((call) => call[1] as string);
    expect(keys).toHaveLength(2);
    expect(new Set(keys).size).toBe(1);
    expect(draft).toContain(keys[0]);
    expect(server.push).toHaveBeenLastCalledWith("/don-hang/7?moi=1&lai=1");
  });

  it("tạo lại từ đơn cũ, chốt xong rồi bấm Quay lại: không mở đơn vừa chốt thêm lần nữa", async () => {
    server.submit.mockResolvedValue({ ok: true, id: 7, warnings: [] });
    const old: SaleState = { ...emptySale, customerId: 1, lines: [{ sku: "TH-PN04", quantity: "3", price: "120.000" }] };
    const first = renderScreen(old);
    await flush();
    expect(window.location.search).toBe("");
    press("Xong, in phiếu");
    await flush();
    first.unmount();
    show(old); // trình duyệt dựng lại trang với dữ liệu cũ, địa chỉ đã bỏ ?tu=
    await flush();
    expect(screen.queryByRole("list", { name: "Hàng trong đơn" })).toBeNull();
  });

  it("máy chủ báo lần trước đã lưu nhưng nội dung khác: nói rõ số phiếu, bấm nữa là khoá mới", async () => {
    server.submit.mockResolvedValue({ ok: false, errors: { saved: "Lần bấm trước đã lưu thành phiếu PH000009, chưa có phần sửa sau đó." } });
    renderScreen();
    tile("Bản lề cối 16 ly");
    fireEvent.click(screen.getByText("Khách lẻ"));
    press("Xong, in phiếu");
    await flush();
    expect(screen.getByRole("alert").textContent).toContain("PH000009");
    press("Xong, in phiếu");
    await flush();
    const [first, second] = server.submit.mock.calls.map((call) => call[1] as string);
    expect(first).not.toBe(second);
  });

  it("khách vãng lai trả thiếu thì báo cạnh ô Khách trả, không gửi", async () => {
    renderScreen();
    fireEvent.click(screen.getByText("Khách lẻ"));
    fireEvent.click(screen.getByText("Bản lề cối 16 ly"));
    fireEvent.click(screen.getByRole("button", { name: "Chưa trả" }));
    fireEvent.click(screen.getByRole("button", { name: "Xong, in phiếu" }));
    await flush();
    expect(screen.getByText(/Khách vãng lai phải trả đủ/)).toBeTruthy();
    expect(server.submit).not.toHaveBeenCalled();
  });

  it("lưu xong thì sang màn phiếu và xoá nháp", async () => {
    server.submit.mockResolvedValue({ ok: true, id: 42, warnings: [] });
    renderScreen();
    fireEvent.click(screen.getByText("Khách lẻ"));
    fireEvent.click(screen.getByText("Bản lề cối 16 ly"));
    await act(async () => vi.advanceTimersByTime(600));
    fireEvent.click(screen.getByRole("button", { name: "Xong, in phiếu" }));
    await flush();
    expect(server.submit).toHaveBeenCalledWith({ customerId: 1, lines: [{ sku: "TH-BL03", quantity: 1, unitPrice: 18_000 }], discount: 0, paid: 18_000, method: "tien-mat", note: "" }, expect.stringMatching(/^[0-9a-f]{32}$/));
    expect(server.push).toHaveBeenCalledWith("/don-hang/42?moi=1");
    expect(window.localStorage.getItem(KEY)).toBeNull();
  });
});
