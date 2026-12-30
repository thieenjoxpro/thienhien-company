"use client";

import { useState, type ComponentProps } from "react";
import { Input } from "./Field";

type Props = Omit<ComponentProps<typeof Input>, "type" | "onChange"> & {
  /** Câu báo khi file không dùng được, null là được. */
  check: (file: File) => string | null;
  /** File vừa chọn đã qua check, null là ô đang trống. */
  onFile?: (file: File | null) => void;
};

/** Ô chọn file, kiểm ngay lúc vừa chọn. File không dùng được thì bỏ khỏi ô luôn, lỡ bấm lưu cũng không gửi đi. */
export function FileInput({ check, onFile, error, ...rest }: Props) {
  const [problem, setProblem] = useState<string | null>(); // undefined: chưa chọn lại, vẫn là lỗi máy chủ trả về
  return (
    <Input
      {...rest}
      type="file"
      error={problem === undefined ? error : (problem ?? undefined)}
      onChange={(event) => {
        const file = event.target.files?.[0] ?? null;
        const found = file ? check(file) : null;
        if (found) event.target.value = "";
        event.target.setCustomValidity(found && !rest.required ? found : "");
        setProblem(found);
        onFile?.(found ? null : file);
      }}
      // File không bắt buộc mà vừa bị bỏ: lần bấm lưu kế tiếp đứng lại để nhắc, nếu không máy báo đã lưu trong khi chưa có
      // file nào. Trình duyệt chỉ gọi tới đây khi form không đặt noValidate.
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
