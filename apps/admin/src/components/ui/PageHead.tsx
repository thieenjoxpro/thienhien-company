import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./Icon";
import { Alert } from "./Status";

interface Props {
  title: string;
  /** Trang chứa trang này: hiện link quay lại phía trên tiêu đề. */
  back?: { href: string; label: string };
  /** Chip trạng thái cạnh tiêu đề. */
  chip?: ReactNode;
  /** Dòng phụ dưới tiêu đề: mã, ngày, người ghi. */
  meta?: ReactNode;
  /** Báo kết quả sau khi lưu, xoá (noticeFrom). */
  notice?: ReactNode;
  /** Các nút: một nút primary và các nút secondary. */
  children?: ReactNode;
}

/** Đầu trang dùng chung cho mọi trang: lối quay lại, tiêu đề, trạng thái, nút việc chính. Không đủ chỗ cho cả hai thì hàng nút xuống dưới, tên không bị bóp hẹp. */
export function PageHead({ title, back, chip, meta, notice, children }: Props) {
  return (
    <div className="flex flex-col gap-4 print:hidden">
      <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-end lg:gap-x-8">
        <div className="min-w-0 lg:grow lg:basis-56">
          {back ? (
            <Link href={back.href} className="inline-flex min-h-11 items-center gap-2 text-ink-muted hover:underline">
              <Icon name="arrow-left" className="size-5" />
              {back.label}
            </Link>
          ) : null}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h1 className="text-title wrap-anywhere">{title}</h1>
            {chip}
          </div>
          {meta ? <div className="mt-1 text-meta text-ink-muted">{meta}</div> : null}
        </div>
        {children ? <div className="action-row">{children}</div> : null}
      </div>
      {notice ? (
        <Alert tone="success" role="status">
          {notice}
        </Alert>
      ) : null}
    </div>
  );
}
