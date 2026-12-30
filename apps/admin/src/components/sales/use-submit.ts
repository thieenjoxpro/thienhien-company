"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type Dispatch } from "react";
import { submitOrder } from "@/actions/sales";
import { scrollToError } from "@/components/ui/scroll-to-error";
import { newKey } from "@/lib/sales/client-key";
import { validateOrder, type OrderErrors } from "@/lib/sales/order";
import { toOrderInput, type SaleAction, type SaleState } from "@/lib/sales/sale-state";

/**
 * Chốt đơn: kiểm trước ở trình duyệt, gửi máy chủ, lỗi hiện cạnh ô từ lần bấm đầu tiên cho tới khi sửa.
 * Mỗi đơn gửi kèm một khoá, bấm lại sau lỗi mạng thì khoá không đổi: máy chủ nhận ra đơn đã lưu, không ghi lần hai, và màn phiếu nói rõ.
 */
export function useSubmit(state: SaleState, walkIn: boolean, dispatch: Dispatch<SaleAction>, finish: () => void) {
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
    const key = state.key ?? newKey();
    dispatch({ type: "key", key });
    try {
      const result = await submitOrder(input, key);
      if (!result.ok) {
        setSaving(false);
        if (result.errors.saved) {
          dispatch({ type: "key" }); // người bán đã biết đơn cũ có rồi: bấm nữa là cố ý lưu thêm
          return setFailure(result.errors.saved);
        }
        setServerErrors(result.errors);
        return scrollToError();
      }
      // lưu xong: nút giữ "Đang lưu" tới khi sang màn phiếu, không bấm lần hai được
      finish();
      router.push(`/don-hang/${result.id}?moi=1${result.again ? "&lai=1" : ""}`);
    } catch {
      setSaving(false);
      setFailure("Chưa rõ đơn đã lưu chưa. Kiểm tra mạng rồi bấm lại, máy không ghi hai lần. Vẫn không được thì tải lại trang, đơn còn nguyên.");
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
