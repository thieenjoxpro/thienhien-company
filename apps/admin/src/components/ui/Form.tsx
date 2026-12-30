"use client";

import Link from "next/link";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button } from "./Button";
import { Card } from "./Card";
import type { FormState } from "@/lib/admin/form";

/** Một nhóm ô của form: tên nhóm và lời giải thích bên trái, các ô trong thẻ bên phải; điện thoại thì xếp dọc. */
export function FormSection({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="grid gap-3 lg:grid-cols-3 lg:gap-8">
      <div>
        <h2 id={id} className="text-heading">
          {title}
        </h2>
        {note ? <p className="mt-1 text-meta text-ink-muted">{note}</p> : null}
      </div>
      <Card className="flex flex-col gap-6 lg:col-span-2">{children}</Card>
    </div>
  );
}

interface FormBarProps {
  label: string;
  pending: boolean;
  /** Bấm Bỏ qua thì về trang này, không lưu. */
  back: string;
  /** Trạng thái form sau lần gửi lỗi: nhắc ngay trên thanh và đưa tới ô sai đầu tiên. */
  failed?: FormState;
}

/** Thanh lưu dính đáy: form dài tới đâu cũng thấy nút lưu. */
export function FormBar({ label, pending, back, failed = null }: FormBarProps) {
  const bar = useRef<HTMLDivElement>(null);
  // form gắn key theo lần gửi nên thanh này được dựng lại sau mỗi lần báo lỗi
  useEffect(() => {
    if (failed) bar.current?.closest("form")?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [failed]);
  return (
    <div ref={bar} className="bar-save -mx-4 flex flex-col gap-3 bg-ground px-4 py-3 lift-footer lg:mx-0 lg:flex-row lg:items-center lg:justify-end lg:rounded-card lg:px-6">
      {failed ? (
        <p role="alert" className="font-semibold text-danger lg:mr-auto">
          {failed.errors.form ?? "Chưa lưu: sửa các ô báo đỏ rồi bấm lưu lại."}
        </p>
      ) : null}
      <div className="action-row">
        <Button variant="secondary" size="lg" asChild>
          <Link href={back}>Bỏ qua</Link>
        </Button>
        <Button variant="primary" size="lg" type="submit" disabled={pending}>
          {pending ? "Đang lưu" : label}
        </Button>
      </div>
    </div>
  );
}
