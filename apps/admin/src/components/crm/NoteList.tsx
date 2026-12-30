import { Chip } from "@/components/ui/Status";
import { dateVN } from "@/lib/sales/dates";
import type { CustomerNote } from "@/lib/server/sales/notes";
import { FinishNote } from "./FinishNote";

export function NoteList({ notes }: { notes: CustomerNote[] }) {
  if (!notes.length) return null;
  return (
    <ul className="divide-y divide-line-soft border-t border-line">
      {notes.map((n) => (
        <li key={n.id} className="flex flex-col gap-3 py-3 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <p className={n.done ? "text-ink-muted" : "font-semibold"}>{n.body}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-ink-muted">
              {n.remindOn ? <Chip tone={n.done ? "success" : "booked"}>{n.done ? `Đã xong hẹn ${dateVN(n.remindOn)}` : `Hẹn ${dateVN(n.remindOn)}`}</Chip> : null}
              <span>
                Ghi {dateVN(n.at)}
                {n.user ? `, ${n.user}` : ""}
              </span>
            </p>
          </div>
          {n.remindOn ? <FinishNote id={n.id} done={n.done} /> : null}
        </li>
      ))}
    </ul>
  );
}
