// Ghi chú chăm sóc khách: đã gọi, hẹn trả ngày nào, dặn gì khi giao hàng. Có ngày hẹn thì thành việc cần nhắc.
import { getDb } from "../db";
import { iso, writeOnce } from "./sql";

export interface CustomerNote {
  id: number;
  body: string;
  remindOn: string | null;
  done: boolean;
  user: string | null;
  at: string;
}

export async function addNote(customerId: number, body: string, remindOn: string | null, user: string | null, key: string | null = null): ReturnType<typeof writeOnce> {
  return writeOnce(await getDb(), "customer_notes", { customer_id: customerId, body: body.trim(), remind_on: remindOn }, { created_by: user }, key);
}

/** Đánh dấu việc hẹn đã xong, hoặc lấy lại việc bấm nhầm. Bấm lặp không đổi giờ đã ghi. */
export async function setNoteDone(id: number, done: boolean): Promise<void> {
  await (await getDb()).query("UPDATE customer_notes SET done_at = CASE WHEN $2::boolean THEN COALESCE(done_at, now()) END WHERE id = $1", [id, done]);
}

/** Ghi chú của một khách: việc hẹn chưa xong đứng trước để không bao giờ bị cắt, rồi tới ghi chú mới. */
export async function notesOf(customerId: number): Promise<CustomerNote[]> {
  const rows = await (await getDb()).query<Omit<CustomerNote, "at"> & { at: unknown }>(
    `SELECT id, body, to_char(remind_on, 'YYYY-MM-DD') AS "remindOn", done_at IS NOT NULL AS done, created_by AS "user", created_at AS at
     FROM customer_notes WHERE customer_id = $1 ORDER BY (done_at IS NULL AND remind_on IS NOT NULL) DESC, created_at DESC, id DESC LIMIT 50`,
    [customerId],
  );
  return rows.map((r) => ({ ...r, at: iso(r.at) ?? "" }));
}

export interface Reminder {
  id: number;
  customerId: number;
  customerName: string;
  phone: string | null;
  body: string;
  remindOn: string;
}

/** Việc hẹn đã tới ngày hoặc quá ngày (tính tới `today`, yyyy-mm-dd). */
export async function dueReminders(today: string): Promise<Reminder[]> {
  return (await getDb()).query<Reminder & Record<string, unknown>>(
    `SELECT n.id, n.customer_id AS "customerId", c.name AS "customerName", c.phone, n.body, to_char(n.remind_on, 'YYYY-MM-DD') AS "remindOn"
     FROM customer_notes n JOIN customers c ON c.id = n.customer_id
     WHERE n.done_at IS NULL AND n.remind_on <= $1::date ORDER BY n.remind_on, n.id`,
    [today],
  );
}
