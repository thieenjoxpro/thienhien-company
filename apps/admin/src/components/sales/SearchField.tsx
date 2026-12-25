"use client";

import { cn } from "catalogue/cn";
import { Button } from "@/components/ui/Button";
import { Field, control } from "@/components/ui/Field";

/** Ô tìm của màn bán hàng: nhãn luôn hiện, chữ to, nút xoá chữ có chữ. */
export function SearchField({ label, value, onChange }: { label: string; value: string; onChange: (text: string) => void }) {
  return (
    <Field label={label}>
      {(a11y) => (
        <div className="flex gap-3">
          <input {...a11y} type="search" autoComplete="off" value={value} onChange={(event) => onChange(event.target.value)} className={cn(control(), "min-w-0 grow")} />
          {value ? (
            <Button variant="secondary" fit className="min-h-field" onClick={() => onChange("")}>
              Xoá chữ
            </Button>
          ) : null}
        </div>
      )}
    </Field>
  );
}
