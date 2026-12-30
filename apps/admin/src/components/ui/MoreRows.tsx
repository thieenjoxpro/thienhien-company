import { formatNumber } from "@thien-hien/shared";
import Link from "next/link";
import { moreHref, STEP } from "@/lib/admin/more";
import { Button } from "./Button";

interface Props {
  path: string;
  /** Bộ lọc đang chọn, giữ nguyên khi hiện thêm. */
  filter?: Record<string, string>;
  /** Tên tham số trên địa chỉ trang; đặt khác đi khi một trang có hai danh sách. */
  name?: string;
  /** Số dòng đang hiện và tổng số dòng khớp bộ lọc. */
  shown: number;
  total: number;
  /** Đơn vị đếm: đơn, khách, phiếu. */
  unit: string;
}

/** Cuối danh sách dài: đang hiện bao nhiêu trên tổng số, và link hiện thêm. Hiện hết rồi thì không có gì. */
export function MoreRows({ path, filter = {}, name = "dong", shown, total, unit }: Props) {
  if (total <= shown) return null;
  const href = moreHref(path, filter, name, shown, total);
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-ink-muted tabular-nums">
        Đang hiện {formatNumber(shown)} trong {formatNumber(total)} {unit}.{href ? "" : " Lọc bớt để xem phần còn lại."}
      </p>
      {href ? (
        <Button variant="secondary" asChild>
          <Link href={href} scroll={false}>
            Hiện thêm {Math.min(STEP, total - shown)} {unit}
          </Link>
        </Button>
      ) : null}
    </div>
  );
}
