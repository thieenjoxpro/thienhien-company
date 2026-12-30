"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ComponentType } from "react";
import { useQuoteUi } from "@/lib/quote-ui";
import type { QuoteContact } from "./QuoteSend";

/**
 * Gắn một lần trong khung site. Đổi trang thì đóng popup (bấm tên mẫu trong popup để xem chi tiết).
 * Mã của popup (bảng, số lượng, gửi Zalo) chỉ tải khi khách mở lần đầu, không cộng vào JS của mọi trang; dùng
 * import() thường vì next/dynamic thêm khoảng 2 KB vào lượt đầu. Rớt mạng nên không tải được thì popup không mở,
 * trang vẫn dùng tiếp và bấm lại là thử lại.
 */
export function QuoteDialogHost({ contact }: { contact: QuoteContact }) {
  const open = useQuoteUi((state) => state.open);
  const setOpen = useQuoteUi((state) => state.setOpen);
  const pathname = usePathname();
  const [Dialog, setDialog] = useState<ComponentType<{ contact: QuoteContact }>>();
  useEffect(() => {
    if (!open || Dialog) return;
    import("./QuoteDialog").then(
      (module) => setDialog(() => module.default),
      () => setOpen(false),
    );
  }, [open, Dialog, setOpen]);
  useEffect(() => setOpen(false), [pathname, setOpen]);
  return Dialog ? <Dialog contact={contact} /> : null;
}
