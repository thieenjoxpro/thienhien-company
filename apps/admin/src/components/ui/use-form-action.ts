"use client";

import { unstable_rethrow } from "next/navigation";
import { useActionState, useRef } from "react";
import { failed, formValues, type FormState } from "@/lib/admin/form";
import { newKey } from "@/lib/sales/client-key";

const LOST = "Chưa rõ đã lưu chưa. Kiểm tra mạng rồi bấm lại, hoặc tải lại trang để đăng nhập.";

/**
 * useActionState cho mọi form: mất mạng hay hết phiên thì báo ngay trong form (errors.form) và giữ nguyên chữ đã gõ,
 * không rơi ra trang lỗi. Mỗi lần gửi kèm một khoá ở trường `khoa`; bấm lại sau lỗi mạng thì khoá không đổi, nên
 * action nào ghi thêm tiền sẽ nhận ra lần gửi cũ. Máy chủ đã trả lời thì lần sau là khoá mới, trừ khi nó gửi khoá về.
 */
export function useFormAction(action: (prev: FormState, data: FormData) => Promise<FormState>) {
  const key = useRef<string | null>(null);
  return useActionState<FormState, FormData>(async (prev, data) => {
    const sent = key.current ?? newKey();
    key.current = null;
    data.set("khoa", sent);
    try {
      const next = await action(prev, data);
      key.current = next?.values.khoa || null;
      return next;
    } catch (error) {
      unstable_rethrow(error); // lưu xong thì Next chuyển trang bằng cách ném lỗi riêng
      key.current = sent;
      return failed({ form: LOST }, formValues(data));
    }
  }, null);
}
