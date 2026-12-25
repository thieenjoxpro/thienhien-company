import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";

const TASKS: { href: string; icon: IconName; title: string; note: string }[] = [
  { href: "/ban-hang", icon: "shopping-cart", title: "Bán hàng", note: "Làm đơn mới, in phiếu" },
  { href: "/cong-no", icon: "wallet", title: "Thu nợ", note: "Ai đang nợ, ghi tiền khách trả" },
  { href: "/don-hang", icon: "receipt-text", title: "Xem đơn cũ", note: "Tìm đơn, in lại phiếu" },
  { href: "/khach-hang", icon: "users", title: "Khách hàng", note: "Tìm khách, gọi điện" },
  { href: "/kho/nhap", icon: "warehouse", title: "Nhập kho", note: "Ghi hàng xưởng vừa làm hoặc mua về" },
  { href: "/kho", icon: "package", title: "Xem hàng trong kho", note: "Còn bao nhiêu, thiếu món nào" },
];

/** Trang chủ ở chế độ chữ lớn: sáu việc hay làm, mỗi việc một ô to, chạm là tới. */
export function BigTasks() {
  return (
    <nav aria-label="Việc hay làm">
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {TASKS.map((task) => (
          <li key={task.href}>
            <Link href={task.href} className="flex h-full items-center gap-4 rounded-card bg-ground p-5 lift-card hover:bg-booked-tint">
              <span className="flex size-16 shrink-0 items-center justify-center rounded-input bg-brand-navy text-on-ink">
                <Icon name={task.icon} className="size-8" />
              </span>
              <span className="min-w-0">
                <span className="block text-heading text-brand-navy">{task.title}</span>
                <span className="block text-meta text-ink-muted">{task.note}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
