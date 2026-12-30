"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { List, Row } from "@/components/ui/List";
import { Chip, Empty } from "@/components/ui/Status";
import { dayMonthVN } from "@/lib/sales/dates";
import type { Reminder } from "@/lib/server/sales/notes";
import { FinishNote } from "./FinishNote";

/** Số lời hẹn hiện ngay; nhiều hơn thì nằm sau nút "Hiện thêm". */
const FIRST = 3;

interface Props {
  reminders: Reminder[];
  /** yyyy-mm-dd */
  today: string;
  /** Các dòng tổng (Row), đứng ngay sau ba lời hẹn đầu. */
  totals: ReactNode[];
}

/** Lời hẹn tới ngày, hẹn cũ đứng trước. Việc vừa bấm xong vẫn đứng nguyên chỗ tới khi rời trang, bấm nhầm thì lấy lại ngay tại đó. */
export function ReminderRows({ reminders, today, totals }: Props) {
  const [finished, setFinished] = useState<Reminder[]>([]);
  const waiting = new Set(reminders.map((r) => r.id));
  const all = [...reminders, ...finished.filter((r) => !waiting.has(r.id))].toSorted((a, b) => a.remindOn.localeCompare(b.remindOn) || a.id - b.id);
  const row = (r: Reminder) => {
    const done = !waiting.has(r.id);
    return (
      <Row
        key={r.id}
        href={`/khach-hang/${r.customerId}#ghi-chu`}
        title={`${r.customerName}, hẹn\u00a0${dayMonthVN(r.remindOn, today)}`}
        meta={r.body}
        action={
          <span className="flex flex-wrap items-center justify-end gap-3">
            {r.phone && !done ? (
              <Button variant="secondary" fit asChild>
                <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} aria-label={`Gọi ${r.customerName}`}>
                  Gọi
                </a>
              </Button>
            ) : null}
            <FinishNote id={r.id} done={done} onSend={() => setFinished((old) => [...old.filter((x) => x.id !== r.id), r])} />
            {/* Đứng bên phải, đúng chỗ nút vừa bấm: chạm hai lần liền thì lần sau không trúng nút Lấy lại */}
            {done ? <Chip tone="success">Đã xong</Chip> : null}
          </span>
        }
      />
    );
  };
  const rest = all.slice(FIRST);
  const last = finished.at(-1);
  const toggle = (
    <summary>
      <span className="group-open:hidden">Hiện thêm {rest.length} lời hẹn</span>
      <span className="hidden group-open:inline">Ẩn bớt lời hẹn</span>
    </summary>
  );
  if (!all.length && !totals.length) return <Empty icon="check">Hôm nay không có việc nào cần nhắc.</Empty>;
  return (
    <>
      <p role="status" className="sr-only">
        {last && !waiting.has(last.id) ? `Đã xong việc hẹn với ${last.customerName}.` : null}
      </p>
      <List>
        {all.slice(0, FIRST).map(row)}
        {totals}
      </List>
      {rest.length ? (
        <details className="group mt-3">
          <Button variant="secondary" asChild>
            {toggle}
          </Button>
          <div className="mt-3">
            <List>{rest.map(row)}</List>
          </div>
        </details>
      ) : null}
    </>
  );
}
