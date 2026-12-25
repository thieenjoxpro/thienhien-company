import { useId, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "catalogue/cn";

// Ô nhiều dòng và ô chọn cho form quản trị, cùng kiểu với ui/Input: nhãn luôn hiện, lỗi ngay dưới ô.
interface Shared {
  label: string;
  hint?: string;
  error?: string;
  /** Cỡ chữ 18px, ô cao 56px cho khu xưởng (người dùng lớn tuổi). */
  big?: boolean;
  className?: string;
}

interface FrameProps extends Shared {
  children: (props: { id: string; describedBy?: string; invalid?: true; box: string }) => ReactNode;
}

function FieldFrame({ label, hint, error, big = false, className, children }: FrameProps) {
  const id = useId();
  const note = error ?? hint;
  const box = cn("w-full rounded-btn px-4 text-ink", big ? "border-2 bg-ground text-sale" : "border bg-surface text-body", error ? "border-danger" : "border-ink-muted");
  return (
    <div className={className}>
      <label htmlFor={id} className={cn("mb-2 block text-ink", big ? "text-sale font-semibold" : "text-label")}>
        {label}
      </label>
      {children({ id, describedBy: note ? `${id}-note` : undefined, invalid: error ? true : undefined, box })}
      {note ? (
        <p id={`${id}-note`} className={cn("mt-2", big ? "text-sale" : "text-body", error ? "text-danger" : big ? "text-ink-soft" : "text-ink-muted", big && error && "font-semibold")}>
          {note}
        </p>
      ) : null}
    </div>
  );
}

export function Textarea({ label, hint, error, big, className, ...rest }: Shared & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id">) {
  return (
    <FieldFrame label={label} hint={hint} error={error} big={big} className={className}>
      {({ id, describedBy, invalid, box }) => (
        <textarea id={id} aria-describedby={describedBy} aria-invalid={invalid} rows={4} className={cn(box, "py-3")} {...rest} />
      )}
    </FieldFrame>
  );
}

export function Select({ label, hint, error, big, className, children, ...rest }: Shared & Omit<SelectHTMLAttributes<HTMLSelectElement>, "id">) {
  return (
    <FieldFrame label={label} hint={hint} error={error} big={big} className={className}>
      {({ id, describedBy, invalid, box }) => (
        <select id={id} aria-describedby={describedBy} aria-invalid={invalid} className={cn(box, big ? "h-14" : "h-12")} {...rest}>
          {children}
        </select>
      )}
    </FieldFrame>
  );
}

/** Lỗi chung của một nhóm ô (ví dụ bảng thông số), đọc to khi xuất hiện. */
export function GroupError({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="mt-2 text-body text-danger">
      {message}
    </p>
  ) : null;
}
