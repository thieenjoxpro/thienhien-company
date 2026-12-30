"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "catalogue/cn";
import { Icon, type IconName } from "@/components/ui/Icon";

interface NavLink {
  href: string;
  label: string;
  icon: IconName;
}

/** Việc hay làm: luôn nằm ngay trên menu. */
const DAILY: NavLink[] = [
  { href: "/", label: "Tổng quan", icon: "layout-dashboard" },
  { href: "/ban-hang", label: "Bán hàng", icon: "shopping-cart" },
  { href: "/don-hang", label: "Đơn hàng", icon: "receipt-text" },
  { href: "/khach-hang", label: "Khách hàng", icon: "users" },
  { href: "/cong-no", label: "Công nợ", icon: "wallet" },
  { href: "/kho", label: "Kho", icon: "warehouse" },
];

const GROUPS: { title: string; links: NavLink[] }[] = [
  {
    title: "Sổ sách",
    links: [
      { href: "/hoa-don", label: "Hoá đơn", icon: "file-text" },
      { href: "/so-tien", label: "Sổ tiền", icon: "coins" },
      { href: "/chi-tieu", label: "Chi tiêu", icon: "banknote" },
      { href: "/tong-ket", label: "Tổng kết tháng", icon: "chart-column" },
    ],
  },
  {
    title: "Trang khách",
    links: [
      { href: "/san-pham", label: "Sản phẩm", icon: "package" },
      { href: "/danh-muc", label: "Danh mục", icon: "folder-tree" },
      { href: "/trung-bay", label: "Trưng bày", icon: "layout-grid" },
      { href: "/chinh-sach", label: "Chính sách", icon: "scroll-text" },
      { href: "/xuong", label: "Thông tin xưởng", icon: "store" },
    ],
  },
  {
    title: "Người dùng",
    links: [
      { href: "/tai-khoan", label: "Tài khoản", icon: "user-cog" },
      { href: "/nhat-ky", label: "Nhật ký", icon: "history" },
    ],
  },
];

const ITEM = "flex min-h-control items-center gap-3 rounded-input px-3";

/**
 * Menu các trang, dùng chung cho khung thường và khung màn bán hàng. Mỗi lúc chỉ một nhóm mở (details cùng name),
 * nên menu trái vừa một màn laptop cao 800px ở cả hai cỡ chữ.
 */
export function AdminNav({ onPick }: { onPick?: () => void }) {
  const path = usePathname();
  const active = ({ href }: NavLink) => path === href || (href !== "/" && path.startsWith(`${href}/`));
  const list = (links: NavLink[]) => (
    <ul>
      {links.map((link) => (
        <li key={link.href}>
          <Link href={link.href} onClick={onPick} aria-current={active(link) ? "page" : undefined} className={cn(ITEM, active(link) ? "bg-brand-red font-semibold text-on-ink" : "hover:bg-surface")}>
            <Icon name={link.icon} />
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <nav aria-label="Khu quản trị">
      {list(DAILY)}
      <div className="mt-2 border-t border-line pt-2">
        {GROUPS.map((group) => (
          <details key={group.title} name="nhom-menu" open={group.links.some(active)} className="group">
            <summary className={cn(ITEM, "cursor-pointer justify-between font-semibold hover:bg-surface")}>
              {group.title}
              <Icon name="chevron-right" className="size-5 text-ink-muted group-open:hidden" />
              <Icon name="chevron-down" className="hidden size-5 text-ink-muted group-open:block" />
            </summary>
            {list(group.links)}
          </details>
        ))}
      </div>
    </nav>
  );
}
