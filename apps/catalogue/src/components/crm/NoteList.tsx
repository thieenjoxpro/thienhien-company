import { dateVN } from "@/lib/sales/dates";
import type { CustomerNote } from "@/lib/server/sales/notes";
import { FinishNote } from "./FinishNote";

export function NoteList({ notes }: { notes: CustomerNote[] }) {
  if (!notes.length) return null;
  return (
    <ul className="flex flex-col border-t border-line">
      {notes.map((n) => (
        <li key={n.id} className="flex flex-col gap-3 border-b border-line py-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className={n.done ? "text-ink-muted" : "font-semibold"}>{n.body}</p>
            <p className="text-ink-soft">
              {n.remindOn ? `Hẹn ${dateVN(n.remindOn)}${n.done ? ", đã xong" : ""} · ` : ""}
              ghi {dateVN(n.at)}
              {n.user ? `, ${n.user}` : ""}
            </p>
          </div>
          {n.remindOn && !n.done ? <FinishNote id={n.id} /> : null}
        </li>
      ))}
    </ul>
  );
}
