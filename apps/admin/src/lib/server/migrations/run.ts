// Migration: mỗi bước chạy đúng một lần, theo thứ tự. Người gọi (../db.ts) mở sẵn transaction và giữ khoá,
// nên lỗi giữa chừng thì không đổi gì, và hai tiến trình khởi động cùng lúc thì chạy lần lượt.
// Luật: migration đã merge thì không sửa, chỉ thêm bước mới vào cuối danh sách.
// Các lệnh ngăn nhau bằng dấu chấm phẩy; không đặt dấu chấm phẩy trong thân lệnh.
import type { Query } from "../sales/sql";
import { KHOI_TAO } from "./001-khoi-tao";
import { CRM } from "./002-crm";
import { TAI_KHOAN_CHI_TIEU } from "./003-tai-khoan-chi-tieu";
import { CACH_TRA } from "./004-cach-tra";
import { KHOA_GUI } from "./005-khoa-gui";

export interface Migration {
  id: string;
  sql: string;
}

const MIGRATIONS: Migration[] = [
  { id: "001-khoi-tao", sql: KHOI_TAO },
  { id: "002-crm", sql: CRM },
  { id: "003-tai-khoan-chi-tieu", sql: TAI_KHOAN_CHI_TIEU },
  { id: "004-cach-tra", sql: CACH_TRA },
  { id: "005-khoa-gui", sql: KHOA_GUI },
];

export async function runMigrations(tx: Query, migrations: Migration[] = MIGRATIONS): Promise<void> {
  await tx.query("CREATE TABLE IF NOT EXISTS schema_migrations (id text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
  const applied = new Set((await tx.query<{ id: string }>("SELECT id FROM schema_migrations")).map((row) => row.id));
  for (const { id, sql } of migrations.filter((m) => !applied.has(m.id))) {
    for (const statement of sql.split(";").map((s) => s.trim()).filter(Boolean)) await tx.query(statement);
    await tx.query("INSERT INTO schema_migrations (id) VALUES ($1)", [id]);
  }
}
