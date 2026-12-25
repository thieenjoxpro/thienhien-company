import type { ReactNode } from "react";

/** Đầu trang của khu xưởng: tiêu đề bên trái, nút việc chính bên phải; dòng báo kết quả ngay dưới. */
export function PageHead({ title, notice, children }: { title: string; notice?: string | null; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <h1 className="text-h2">{title}</h1>
        {children ? <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">{children}</div> : null}
      </div>
      {notice ? (
        <p role="status" className="font-semibold text-success">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
