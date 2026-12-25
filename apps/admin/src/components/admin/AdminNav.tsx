"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "catalogue/cn";
import { Icon, type IconName } from "@/components/ui/Icon";

interface NavLink {
  href: string;
  label: string;
  icon: IconName;
  /** Việc hay làm: ở chế độ chữ lớn, chỉ các mục này nằm ngay trên menu. */
  daily?: boolean;
}

const GROUPS: { title: string; links: NavLink[] }[] = [
  {
    title: "Xưởng",
    links: [
      { href: "/", label: "Tổng quan", icon: "layout-dashboard", daily: true },
      { href: "/ban-hang", label: "Bán hàng", icon: "shopping-cart", daily: true },
      { href: "/don-hang", label: "Đơn hàng", icon: "receipt-text", daily: true },
      { href: "/khach-hang", label: "Khách hàng", icon: "users", daily: true },
      { href: "/cong-no", label: "Công nợ", icon: "wallet", daily: true },
      { href: "/kho", label: "Kho", icon: "warehouse", daily: true },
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

const ALL = GROUPS.flatMap((group) => group.links);
const ITEM = "flex min-h-control items-center gap-3 rounded-input px-3";

/** Menu các trang, dùng chung cho khung thường và khung màn bán hàng. Chữ lớn: các mục ít dùng gom vào "Mục khác". */
export function AdminNav({ large, onPick }: { large: boolean; onPick?: () => void }) {
  const path = usePathname();
  const active = (href: string) => path === href || (href !== "/" && path.startsWith(`${href}/`));
  const list = (links: NavLink[]) => (
    <ul>
      {links.map(({ href, label, icon }) => (
        <li key={href}>
          <Link href={href} onClick={onPick} aria-current={active(href) ? "page" : undefined} className={cn(ITEM, active(href) ? "bg-brand-red font-semibold text-on-ink" : "hover:bg-surface")}>
            <Icon name={icon} />
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
  const rest = ALL.filter((link) => !link.daily);
  return (
    <nav aria-label="Khu quản trị" className="flex flex-col gap-4">
      {large ? (
        <>
          {list(ALL.filter((link) => link.daily))}
          <details open={rest.some((link) => active(link.href))} className="border-t border-line pt-2">
            <summary className={cn(ITEM, "cursor-pointer font-semibold hover:bg-surface")}>
              <Icon name="menu" />
              Mục khác
            </summary>
            {list(rest)}
          </details>
        </>
      ) : (
        GROUPS.map((group) => (
          <div key={group.title}>
            <p className="px-3 pb-1 text-meta font-semibold text-ink-muted">{group.title}</p>
            {list(group.links)}
          </div>
        ))
      )}
    </nav>
  );
}
