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

/**
 * Chỗ đặt nhãn. stack: trên ô (mặc định, mọi form). side: bên trái ô, cho các hàng tiền ở màn bán hàng.
 * column: ô nằm trong bảng, bảng đủ rộng thì tiêu đề cột nói thay nhãn, hẹp thì nhãn hiện lại trên ô.
 */
export type FieldLayout = "stack" | "side" | "column";

/** Kiểu của mọi ô nhập, viền đỏ khi có lỗi. Ô xếp side, column nằm trong hàng nên cao bằng nút phụ. */
export const control = (error?: string, layout: FieldLayout = "stack") =>
  cn("w-full rounded-input border bg-ground text-field text-ink", layout === "stack" ? "h-field px-4" : "h-control px-3", error ? "border-brand-red" : "border-ink-subtle");

const LAYOUTS = {
  stack: { frame: "", label: "mb-1 block text-meta", box: "" },
  side: { frame: "flex flex-wrap items-center gap-x-3", label: "w-24 shrink-0", box: "min-w-0 grow basis-0" },
  column: { frame: "", label: "mb-1 block text-meta @3xl:sr-only", box: "" },
} as const satisfies Record<FieldLayout, object>;

interface FrameProps extends Shared {
  layout?: FieldLayout;
  children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: true }) => ReactNode;
}

/** Khung chung: nhãn, ô, lỗi, gợi ý, theo đúng thứ tự đó. */
export function Field({ label, hint, error, required, layout = "stack", className, children }: FrameProps) {
  const id = useId();
  const at = LAYOUTS[layout];
  const described = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ");
  return (
    <div className={cn("min-w-0 text-sale", at.frame, className)} data-error={error ? "" : undefined}>
      <label htmlFor={id} className={cn("font-semibold text-ink", at.label, required && "required-mark")}>
        {label}
      </label>
      <div className={at.box}>{children({ id, "aria-describedby": described || undefined, "aria-invalid": error ? true : undefined })}</div>
      {error ? (
        <p id={`${id}-error`} className="mt-1 flex w-full items-start gap-2 text-meta font-semibold text-danger">
          <Icon name="circle-alert" className="size-5 line-icon" />
          <span>{error}</span>
        </p>
      ) : null}
      {hint ? (
        <div id={`${id}-hint`} className={"mt-1 w-full text-meta text-ink-muted"}>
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
          className={cn("block w-full rounded-input border bg-ground px-4 py-3 text-field text-ink", error ? "border-brand-red" : "border-ink-subtle")}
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
export function Checkbox({ label, hint, className, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: string; hint?: string }) {
  return (
    <label className={cn("flex min-h-control cursor-pointer items-center gap-3 text-sale", hint && "py-1", className)}>
      <input type="checkbox" className="size-6 shrink-0 accent-brand-navy" {...rest} />
      <span>
        {label}
        {hint ? <span className="block text-meta text-ink-muted">{hint}</span> : null}
      </span>
    </label>
  );
}

/** Lỗi chung của một nhóm ô (bảng thông số, nhóm chi), đọc to khi xuất hiện. */
export function GroupError({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="mt-1 text-meta font-semibold text-danger">
      {message}
    </p>
  ) : null;
}
