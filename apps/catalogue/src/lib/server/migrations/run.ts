// Migration: mỗi bước chạy đúng một lần, theo thứ tự, trong một transaction (lỗi giữa chừng thì không đổi gì).
// Luật: migration đã merge thì không sửa, chỉ thêm bước mới vào cuối danh sách.
// Các lệnh ngăn nhau bằng dấu chấm phẩy; không đặt dấu chấm phẩy trong thân lệnh.
import type { Db } from "../db";
import { KHOI_TAO } from "./001-khoi-tao";
import { CRM } from "./002-crm";

export interface Migration {
  id: string;
  sql: string;
}

const MIGRATIONS: Migration[] = [
  { id: "001-khoi-tao", sql: KHOI_TAO },
  { id: "002-crm", sql: CRM },
];

const LOCK = 7_214_001; // hai tiến trình khởi động cùng lúc thì chạy lần lượt

export async function runMigrations(db: Db, migrations: Migration[] = MIGRATIONS): Promise<void> {
  await db.query("CREATE TABLE IF NOT EXISTS schema_migrations (id text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
  for (const { id, sql } of migrations) {
    await db.transaction(async (tx) => {
      await tx.query(`SELECT pg_advisory_xact_lock(${LOCK})`);
      const applied = await tx.query("SELECT id FROM schema_migrations WHERE id = $1", [id]);
      if (applied.length) return;
      for (const statement of sql.split(";").map((s) => s.trim()).filter(Boolean)) await tx.query(statement);
      await tx.query("INSERT INTO schema_migrations (id) VALUES ($1)", [id]);
    });
  }
}
