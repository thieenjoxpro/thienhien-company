import { useId, type InputHTMLAttributes, type Ref } from "react";
import { cn } from "../../lib/cn";

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  /** Nhãn luôn hiện, không dùng placeholder thay nhãn. */
  label: string;
  hint?: string;
  /** Lỗi nằm ngay dưới ô, luôn kèm lời. */
  error?: string;
  /** Cỡ chữ 18px, ô cao 56px cho khu xưởng (người dùng lớn tuổi). */
  big?: boolean;
  ref?: Ref<HTMLInputElement>;
}

export function Input({ label, hint, error, big = false, className, ...rest }: InputProps) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error ?? hint;
  return (
    <div className={className}>
      <label htmlFor={id} className={cn("mb-2 block text-ink", big ? "text-sale font-semibold" : "text-label")}>
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? noteId : undefined}
        className={cn(
          "w-full rounded-btn px-4 text-ink",
          big ? "h-14 border-2 bg-ground text-sale" : "h-12 border bg-surface text-body",
          big && rest.type === "file" && "py-3",
          error ? "border-danger" : "border-ink-muted",
        )}
        {...rest}
      />
      {note ? (
        <p id={noteId} className={cn("mt-2", big ? "text-sale" : "text-body", error ? "text-danger" : big ? "text-ink-soft" : "text-ink-muted", big && error && "font-semibold")}>
          {note}
        </p>
      ) : null}
    </div>
  );
}
