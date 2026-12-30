import Link from "next/link";
import { Children, isValidElement, type ReactNode } from "react";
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
  /** Hình nhỏ đầu dòng, thay cho icon. */
  media?: ReactNode;
  /** Không có action thì cả dòng là link; có action thì chỉ phần tên là link. Không tải trước: danh sách dài mà tải trước từng dòng thì điện thoại nghẽn mạng. */
  href?: string;
  /** Nút của dòng, luôn là nút rộng vừa chữ (fit): đứng cạnh tên khi vừa chỗ. */
  action?: ReactNode;
  /** Danh mục con: cả dòng thụt vào một nấc. */
  indent?: boolean;
  /** Các Cell. */
  children?: ReactNode;
}

const LINE = "flex min-h-14 items-center gap-x-4 gap-y-2 px-4 py-3 @4xl:list-row @4xl:gap-x-0 @4xl:px-5";

/** Số ô còn hiện khi danh sách hẹp. */
const narrowCells = (cells: ReactNode) => Children.toArray(cells).filter((cell) => !(isValidElement<{ wideOnly?: boolean }>(cell) && cell.props.wideOnly)).length;

export function Row({ title, meta, chip, icon, media, href, action, indent = false, children }: RowProps) {
  const name = (
    <>
      {media}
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
        {meta ? <span className="block text-meta text-pretty text-ink-muted wrap-anywhere">{meta}</span> : null}
      </span>
    </>
  );
  const main =
    href && action ? (
      <Link href={href} prefetch={false} className="min-h-11 row-name hover:underline">
        {name}
      </Link>
    ) : (
      <span className="row-name">{name}</span>
    );
  const cells = narrowCells(children);
  const arrow =
    href && !action ? (
      <span className="shrink-0 text-ink-muted @4xl:pl-4">
        <Icon name="chevron-right" />
      </span>
    ) : null;
  const button = action ? <span className="shrink-0 @4xl:pl-6">{action}</span> : null;
  const body =
    cells > 1 ? (
      // Hẹp: tên và nút (hoặc mũi tên) một hàng, các ô một hàng bên dưới
      <>
        {main}
        {arrow || button ? <span className="ml-auto flex shrink-0 @4xl:order-last">{button ?? arrow}</span> : null}
        <span className="@max-4xl:cell-line @4xl:contents">{children}</span>
      </>
    ) : (
      // Hẹp: ô duy nhất luôn sát lề phải, dù đứng cạnh tên hay rớt xuống hàng dưới
      <>
        <span className="flex min-w-0 grow flex-wrap items-center gap-x-4 gap-y-2 @4xl:contents">
          {main}
          {children || button ? (
            <span className="ml-auto flex flex-col items-end gap-x-6 gap-y-2 text-end @xl:flex-row @xl:items-center @4xl:contents">
              {children}
              {button}
            </span>
          ) : null}
        </span>
        {arrow}
      </>
    );
  const line = cn(LINE, cells > 1 && "flex-wrap", indent && "pl-10 @4xl:pl-12");
  return href && !action ? (
    <li className="@4xl:list-row">
      <Link href={href} prefetch={false} className={cn(line, "-outline-offset-2 hover:bg-surface")}>
        {body}
      </Link>
    </li>
  ) : (
    <li className={line}>{body}</li>
  );
}

interface CellProps {
  /** Dòng phụ bên dưới. */
  note?: ReactNode;
  strong?: boolean;
  danger?: boolean;
  /** Số phụ, có sẵn ở trang chi tiết: chỉ hiện khi danh sách thành bảng. */
  wideOnly?: boolean;
  /** Tiền dài ngắn khác nhau nhiều (nợ của khách): điện thoại luôn để dưới tên, không dòng trên dòng dưới so le. */
  below?: boolean;
  children?: ReactNode;
}

/** Một cột của dòng: số tiền, số lượng, chip. */
export function Cell({ note, strong = false, danger = false, wideOnly = false, below = false, children }: CellProps) {
  return (
    <span className={cn("tabular-nums @4xl:pl-8 @4xl:text-end", below && "min-w-36", (wideOnly || !children) && "hidden @4xl:block")}>
      <span className={cn("block @4xl:whitespace-nowrap", strong && "font-semibold", danger && "text-danger")}>{children}</span>
      {note ? <span className="block text-meta text-ink-muted">{note}</span> : null}
    </span>
  );
}
