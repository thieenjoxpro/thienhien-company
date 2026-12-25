import { temporaryDb } from "catalogue/server/db";
import { serverMode } from "catalogue/server/mode";
import { signOut } from "@/app/dang-nhap/actions";
import { Icon } from "@/components/ui/Icon";
import { Alert } from "@/components/ui/Status";
import { publicUrl } from "@/lib/brand";

// Hai phần mà mọi khung của trang quản lý đều có: khung thường ((quan-ly)/layout.tsx) và khung màn bán hàng ((quay)/ban-hang).
const LINK = "flex min-h-11 items-center gap-2 font-semibold hover:underline";

/** Lối sang trang khách và nút đăng xuất. */
export function AdminLinks() {
  return (
    <>
      <a href={publicUrl()} className={LINK}>
        <Icon name="external-link" className="size-5" />
        Xem trang khách
      </a>
      {serverMode() ? (
        <form action={signOut}>
          <button type="submit" className={LINK}>
            <Icon name="log-out" className="size-5" />
            Đăng xuất
          </button>
        </form>
      ) : null}
    </>
  );
}

/** Nhắc khi database chỉ nằm trong bộ nhớ (bản xem thử). */
export function TemporaryNotice() {
  return temporaryDb() ? (
    <Alert tone="warning" className="print:hidden">
      Bản xem thử: dữ liệu nhập ở đây sẽ mất khi máy chủ khởi động lại. Đừng ghi đơn thật.
    </Alert>
  ) : null;
}
