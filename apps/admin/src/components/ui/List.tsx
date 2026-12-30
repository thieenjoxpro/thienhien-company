import Link from "next/link";
import { Children, type ReactNode } from "react";
import { cn } from "catalogue/cn";
import { Icon, type IconName } from "./Icon";

interface ListProps {
  label?: string;
  /** Tên các cột, hiện khi danh sách đủ rộng để thành bảng. Số cột phải bằng 1 + số Cell của mỗi Row. */
  head?: string[];
  children: ReactNode;
}

/** Danh sách trong một thẻ. Đủ rộng thì các dòng thẳng cột như bảng, hẹp (điện thoại, nửa trang) thì xếp dòng. */
export function List({ label, head, children }: ListProps) {
  return (
    <div className="@container overflow-hidden rounded-card bg-ground lift-card">
      <div className="@4xl:list-grid">
        {head ? (
          <div aria-hidden="true" className="hidden border-b border-line px-5 py-3 text-meta font-semibold text-ink-muted @4xl:list-row">
            {head.map((name, i) => (
              <span key={name} className={i ? "pl-8 text-end" : undefined}>
                {name}
              </span>
            ))}
          </div>
        ) : null}
        <ul aria-label={label} className="divide-y divide-line-soft @4xl:list-row">
          {children}
        </ul>
      </div>
    </div>
  );
}

interface RowProps {
  title: ReactNode;
  meta?: ReactNode;
  /** Chip trạng thái cạnh tên. */
  chip?: ReactNode;
  icon?: IconName;
  /** Không có action thì cả dòng là link; có action thì chỉ phần tên là link. Không tải trước: danh sách dài mà tải trước từng dòng thì điện thoại nghẽn mạng. */
  href?: string;
  action?: ReactNode;
  /** Danh mục con: thụt vào một nấc. */
  indent?: boolean;
  /** Các Cell. */
  children?: ReactNode;
}

const LINE = "flex min-h-14 items-center gap-x-4 gap-y-2 px-4 py-3 @4xl:list-row @4xl:gap-x-0 @4xl:px-5";

export function Row({ title, meta, chip, icon, href, action, indent = false, children }: RowProps) {
  // Màn hẹp: từ hai cột trở lên thì tên đứng riêng một dòng; ít hơn thì nằm cùng dòng với tên
  const width = Children.toArray(children).length > 1 ? "w-full" : "grow basis-36 @4xl:w-full";
  const main = (
    <span className={cn("flex min-w-0 items-center gap-3", href && action ? "w-full" : width, indent && "pl-6")}>
      {icon ? (
        <span className="flex size-11 shrink-0 items-center justify-center rounded-input bg-booked-tint text-booked">
          <Icon name={icon} />
        </span>
      ) : null}
      <span className="min-w-0 grow">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="min-w-0 font-semibold wrap-anywhere">{title}</span>
          {chip}
        </span>
        {meta ? <span className="block text-meta text-ink-muted wrap-anywhere">{meta}</span> : null}
      </span>
    </span>
  );
  if (href && !action)
    return (
      <li className="@4xl:list-row">
        <Link href={href} prefetch={false} className={cn(LINE, "-outline-offset-2 hover:bg-surface")}>
          {/* Màn hẹp: tên và các cột tự xuống hàng trong khung này, mũi tên luôn ở mép phải */}
          <span className="flex min-w-0 grow flex-wrap items-center gap-x-4 gap-y-2 @4xl:contents">
            {main}
            {children}
          </span>
          <span className="text-ink-muted @4xl:pl-4">
            <Icon name="chevron-right" />
          </span>
        </Link>
      </li>
    );
  return (
    <li className={cn(LINE, "flex-wrap")}>
      {href ? (
        <Link href={href} prefetch={false} className={cn("flex min-h-11 min-w-0 items-center hover:underline", width)}>
          {main}
        </Link>
      ) : (
        main
      )}
      {children}
      {action ? <span className="w-full sm:ml-auto sm:w-auto @4xl:pl-6">{action}</span> : null}
    </li>
  );
}

/** Một cột của dòng: số tiền, số lượng, chip. note là dòng phụ bên dưới. */
export function Cell({ note, strong = false, danger = false, children }: { note?: ReactNode; strong?: boolean; danger?: boolean; children?: ReactNode }) {
  return (
    <span className={cn("tabular-nums @4xl:pl-8 @4xl:text-end", !children && "hidden @4xl:block")}>
      <span className={cn("block @4xl:whitespace-nowrap", strong && "font-semibold", danger && "text-danger")}>{children}</span>
      {note ? <span className="block text-meta text-ink-muted">{note}</span> : null}
    </span>
  );
}
