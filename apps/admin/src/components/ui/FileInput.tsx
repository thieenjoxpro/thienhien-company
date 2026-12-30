"use client";

import { useState, type ComponentProps } from "react";
import { Input } from "./Field";

type Props = Omit<ComponentProps<typeof Input>, "type" | "onChange" | "onInvalid"> & {
  /** Câu báo khi file không dùng được, null là được. */
  check: (file: File) => string | null;
};

/**
 * Ô chọn file, kiểm ngay lúc vừa chọn. File không dùng được thì bỏ khỏi ô luôn, không gửi đi. Ô không bắt buộc thì còn
 * chặn lần bấm lưu kế tiếp để nhắc: nếu không, máy báo đã lưu trong khi chưa có file nào. Form chứa ô này không đặt noValidate.
 */
export function FileInput({ check, error, ...rest }: Props) {
  const [problem, setProblem] = useState<string | null>(); // undefined: chưa chọn lại, vẫn là lỗi máy chủ trả về
  return (
    <Input
      {...rest}
      type="file"
      error={problem === undefined ? error : (problem ?? undefined)}
      onChange={(event) => {
        const input = event.target;
        const file = input.files?.[0];
        const found = file ? check(file) : null;
        if (found) input.value = "";
        input.setCustomValidity(found && !rest.required ? found : "");
        setProblem(found);
      }}
      onInvalid={(event) => {
        const input = event.currentTarget;
        if (!input.validity.customError) return;
        event.preventDefault(); // lời nhắc hiện ngay dưới ô, không cần bong bóng của trình duyệt
        setProblem(`${input.validationMessage} Vẫn muốn lưu mà không có file này thì bấm lưu lần nữa.`);
        input.setCustomValidity("");
        input.focus();
      }}
    />
  );
}
