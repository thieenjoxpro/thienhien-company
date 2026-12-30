// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FileInput } from "../../src/components/ui/FileInput";
import { pdfProblem } from "../../src/lib/admin/upload-file";

const HEAVY = /^File này nặng quá 8 MB\./;
const REMIND = /bấm lưu lần nữa\.$/;

function setup(required = false) {
  const submit = vi.fn((event: React.FormEvent) => event.preventDefault());
  render(
    <form onSubmit={submit}>
      <FileInput label="File PDF" name="file" required={required} check={pdfProblem} />
      <button type="submit">Lưu</button>
    </form>,
  );
  const input = screen.getByLabelText<HTMLInputElement>("File PDF");
  const pick = (size: number) => fireEvent.change(input, { target: { files: [{ name: "hoa-don.pdf", type: "application/pdf", size }] } });
  return { submit, input, pick, save: () => fireEvent.click(screen.getByRole("button", { name: "Lưu" })) };
}

describe("ô chọn file", () => {
  afterEach(cleanup);

  it("file không bắt buộc mà bị bỏ vì quá nặng: bấm lưu lần đầu thì nhắc, lần nữa mới gửi", () => {
    const { submit, input, pick, save } = setup();
    pick(9 * 1024 * 1024);
    expect(screen.getByText(HEAVY)).toBeTruthy();
    save();
    expect(submit).not.toHaveBeenCalled();
    expect(screen.getByText(REMIND)).toBeTruthy();
    expect(document.activeElement).toBe(input);
    save();
    expect(submit).toHaveBeenCalledTimes(1);
  });

  it("chọn lại file dùng được, hoặc không chọn file nào: gửi ngay", () => {
    const { submit, pick, save } = setup();
    save();
    expect(submit).toHaveBeenCalledTimes(1);
    pick(9 * 1024 * 1024);
    pick(1024);
    expect(screen.queryByText(HEAVY)).toBeNull();
    save();
    expect(submit).toHaveBeenCalledTimes(2);
  });

  it("file bắt buộc: bấm mấy lần cũng không gửi khi chưa có file", () => {
    const { submit, pick, save } = setup(true);
    pick(9 * 1024 * 1024);
    save();
    save();
    expect(submit).not.toHaveBeenCalled();
    expect(screen.queryByText(REMIND)).toBeNull();
  });
});
