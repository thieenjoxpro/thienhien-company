import { useId, type InputHTMLAttributes, type ReactNode, type Ref, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "catalogue/cn";
import { Icon } from "./Icon";

interface Shared {
  /** Nhãn luôn hiện, không dùng placeholder thay nhãn. */
  label: string;
  hint?: ReactNode;
  /** Lỗi nằm ngay dưới ô tới khi sửa. */
  error?: string;
  /** Hiện dấu * đỏ cạnh nhãn. */
  required?: boolean;
  className?: string;
}

/** Kiểu của mọi ô nhập: cao 56px, chữ 18px, viền đỏ khi có lỗi. */
export const control = (error?: string) => cn("h-14 w-full rounded-input border bg-ground px-4 text-sale text-ink", error ? "border-brand-red" : "border-ink-subtle");

interface FrameProps extends Shared {
  children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: true }) => ReactNode;
}

/** Khung chung: nhãn, ô, lỗi, gợi ý, theo đúng thứ tự đó. */
export function Field({ label, hint, error, required, className, children }: FrameProps) {
  const id = useId();
  const described = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ");
  return (
    <div className={cn("min-w-0 text-sale", className)} data-error={error ? "" : undefined}>
      <label htmlFor={id} className={cn("mb-2 block font-semibold text-ink", required && "required-mark")}>
        {label}
      </label>
      {children({ id, "aria-describedby": described || undefined, "aria-invalid": error ? true : undefined })}
      {error ? (
        <p id={`${id}-error`} className="mt-2 flex items-start gap-2 font-semibold text-danger">
          <Icon name="circle-alert" className="mt-1 size-5" />
          <span>{error}</span>
        </p>
      ) : null}
      {hint ? (
        <div id={`${id}-hint`} className="mt-2 text-ink-muted">
          {hint}
        </div>
      ) : null}
    </div>
  );
}

type InputProps = Shared & Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & { ref?: Ref<HTMLInputElement> };

export function Input({ label, hint, error, required, className, ...rest }: InputProps) {
  return (
    <Field label={label} hint={hint} error={error} required={required} className={className}>
      {(a11y) => <input {...a11y} required={required} className={cn(control(error), rest.type === "file" && "py-3")} {...rest} />}
    </Field>
  );
}

export function Textarea({ label, hint, error, required, className, ...rest }: Shared & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id">) {
  return (
    <Field label={label} hint={hint} error={error} required={required} className={className}>
      {(a11y) => (
        <textarea
          {...a11y}
          required={required}
          rows={4}
          className={cn("block w-full rounded-input border bg-ground px-4 py-3 text-sale text-ink", error ? "border-brand-red" : "border-ink-subtle")}
          {...rest}
        />
      )}
    </Field>
  );
}

export function Select({ label, hint, error, required, className, children, ...rest }: Shared & Omit<SelectHTMLAttributes<HTMLSelectElement>, "id">) {
  return (
    <Field label={label} hint={hint} error={error} required={required} className={className}>
      {(a11y) => (
        <select {...a11y} required={required} className={control(error)} {...rest}>
          {children}
        </select>
      )}
    </Field>
  );
}

/** Ô đánh dấu gốc của trình duyệt, cả hàng là vùng bấm. */
export function Checkbox({ label, className, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: string }) {
  return (
    <label className={cn("flex min-h-12 cursor-pointer items-center gap-3 text-sale", className)}>
      <input type="checkbox" className="size-6 shrink-0 accent-brand-navy" {...rest} />
      <span>{label}</span>
    </label>
  );
}

/** Lỗi chung của một nhóm ô (bảng thông số, nhóm chi), đọc to khi xuất hiện. */
export function GroupError({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="mt-2 text-sale font-semibold text-danger">
      {message}
    </p>
  ) : null;
}
