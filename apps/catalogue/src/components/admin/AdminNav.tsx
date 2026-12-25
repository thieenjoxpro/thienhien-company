"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const DAILY = [
  { href: "/admin", label: "Tổng quan" },
  { href: "/admin/ban-hang", label: "Bán hàng" },
  { href: "/admin/don-hang", label: "Đơn hàng" },
  { href: "/admin/khach-hang", label: "Khách hàng" },
  { href: "/admin/cong-no", label: "Công nợ" },
  { href: "/admin/kho", label: "Kho" },
  { href: "/admin/hoa-don", label: "Hoá đơn" },
];
const WEBSITE = [
  { href: "/admin/san-pham", label: "Sản phẩm" },
  { href: "/admin/danh-muc", label: "Danh mục" },
  { href: "/admin/chinh-sach", label: "Chính sách" },
  { href: "/admin/xuong", label: "Thông tin xưởng" },
];

const isCurrent = (path: string, href: string) => (href === "/admin" ? path === href : path === href || path.startsWith(`${href}/`));

function Group({ title, links, path, className }: { title: string; links: typeof DAILY; path: string; className?: string }) {
  return (
    <div className={cn("flex flex-col lg:flex-row lg:items-center lg:gap-6", className)}>
      <p className="py-2 text-small text-ink-muted lg:w-20">{title}</p>
      <ul className="flex flex-col lg:flex-row lg:gap-6">
        {links.map(({ href, label }) => {
          const current = isCurrent(path, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={cn("flex min-h-12 min-w-11 items-center border-b-2 text-sale hover:underline lg:min-h-11", current ? "border-accent font-semibold" : "border-line lg:border-ground")}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Menu quản trị: việc hằng ngày và phần trang web. Điện thoại gập trong nút "Mục khác" để chừa chỗ cho nội dung. */
export function AdminNav() {
  const path = usePathname();
  const here = [...DAILY, ...WEBSITE].find((link) => isCurrent(path, link.href))?.label ?? "Quản trị";
  const groups = (
    <>
      <Group title="Xưởng" links={DAILY} path={path} />
      <Group title="Trang web" links={WEBSITE} path={path} className="mt-3 lg:mt-0" />
    </>
  );
  return (
    <>
      {/* key: sang trang khác thì menu tự gập lại */}
      <details key={path} className="w-full lg:hidden">
        <summary className="flex min-h-12 cursor-pointer items-center justify-between rounded-btn border-2 border-ink px-4 text-sale font-semibold">
          <span>{here}</span>
          <span className="text-ink-soft">Mục khác</span>
        </summary>
        <nav aria-label="Khu quản trị" className="pt-2 pb-4">
          {groups}
        </nav>
      </details>
      <nav aria-label="Khu quản trị" className="hidden lg:block">
        {groups}
      </nav>
    </>
  );
}
