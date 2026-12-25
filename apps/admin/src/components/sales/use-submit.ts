"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { submitOrder } from "@/actions/sales";
import { validateOrder, type OrderErrors } from "@/lib/sales/order";
import { toOrderInput, type SaleState } from "@/lib/sales/sale-state";

/** Chốt đơn: kiểm trước ở trình duyệt, gửi máy chủ, lỗi hiện cạnh ô từ lần bấm đầu tiên cho tới khi sửa. */
export function useSubmit(state: SaleState, walkIn: boolean, finish: () => void) {
  const router = useRouter();
  const [tried, setTried] = useState(false);
  const [serverErrors, setServerErrors] = useState<OrderErrors>({});
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const input = toOrderInput(state);
  const errors: OrderErrors = tried ? { ...validateOrder(input, walkIn), ...serverErrors } : {};

  useEffect(() => setServerErrors({}), [state]);

  const submit = async () => {
    setTried(true);
    if (Object.keys(validateOrder(input, walkIn)).length) return scrollToError();
    setSaving(true);
    setFailure(null);
    try {
      const result = await submitOrder(input);
      if (!result.ok) {
        setSaving(false);
        setServerErrors(result.errors);
        return scrollToError();
      }
      // lưu xong: nút giữ "Đang lưu" tới khi sang màn phiếu, không bấm lần hai được
      finish();
      router.push(`/don-hang/${result.id}?moi=1`);
    } catch {
      setSaving(false);
      setFailure("Chưa lưu được đơn. Kiểm tra mạng hoặc đăng nhập lại, rồi bấm lại. Đơn vẫn còn trên màn hình.");
    }
  };
  /** Sang đơn khác: lỗi của đơn trước không đi theo. */
  const reset = () => {
    setTried(false);
    setServerErrors({});
    setFailure(null);
  };
  return { errors, saving, failure, submit, reset };
}

/** Cuộn tới lỗi đầu tiên và đặt con trỏ vào ô đó. */
function scrollToError() {
  window.requestAnimationFrame(() => {
    const first = document.querySelector<HTMLElement>("[data-error]");
    first?.scrollIntoView({ block: "center" });
    first?.querySelector<HTMLElement>("input, button")?.focus({ preventScroll: true });
  });
}
