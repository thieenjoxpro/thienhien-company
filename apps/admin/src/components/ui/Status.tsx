import type { ReactNode } from "react";
import { cn } from "catalogue/cn";
import { Card } from "./Card";
import { Icon, type IconName } from "./Icon";

// Trạng thái luôn gồm màu, biểu tượng và chữ: không ai phải đoán nghĩa từ màu
const tones = {
  success: { box: "bg-success-tint text-success", icon: "circle-check" },
  warning: { box: "bg-warning-tint text-warning", icon: "triangle-alert" },
  danger: { box: "bg-danger-tint text-danger", icon: "circle-alert" },
  booked: { box: "bg-booked-tint text-booked", icon: "calendar-clock" },
  idle: { box: "bg-surface text-ink-muted", icon: "circle-dashed" },
} as const satisfies Record<string, { box: string; icon: IconName }>;

export type Tone = keyof typeof tones;

export function Chip({ tone, icon, children }: { tone: Tone; icon?: IconName; children: ReactNode }) {
  return (
    <span className={cn("chip-line inline-flex min-h-8 items-center gap-2 rounded-full py-1 pr-3 pl-2 text-meta font-semibold whitespace-nowrap tabular-nums", tones[tone].box)}>
      <Icon name={icon ?? tones[tone].icon} className="size-5" />
      {children}
    </span>
  );
}

interface AlertProps {
  tone: Tone;
  /** status: báo sau một thao tác, đọc to ngay. alert: lỗi cần sửa. Bỏ trống khi là lời nhắc có sẵn trên trang. */
  role?: "status" | "alert";
  /** Nút cùng hàng với lời báo. */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Hộp báo: kết quả vừa lưu, cảnh báo, lỗi chung của form. */
export function Alert({ tone, role, action, className, children }: AlertProps) {
  return (
    <div role={role} className={cn("flex flex-col gap-3 rounded-input p-4 text-sale sm:flex-row sm:items-center sm:justify-between", tones[tone].box, className)}>
      <div className="flex items-start gap-3 font-semibold">
        <Icon name={tones[tone].icon} className="size-5 line-icon" />
        <div className="min-w-0">{children}</div>
      </div>
      {action}
    </div>
  );
}

/** Danh sách trống: một câu nói vì sao, một nút làm tiếp. */
export function Empty({ icon = "inbox", action, children }: { icon?: IconName; action?: ReactNode; children: ReactNode }) {
  return (
    <Card className="flex flex-col items-center gap-4 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-booked-tint text-booked">
        <Icon name={icon} />
      </span>
      <p className="max-w-prose">{children}</p>
      {action}
    </Card>
  );
}
