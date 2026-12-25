// Database của trang quản lý: bảng nội dung dùng chung với trang khách (catalogue/server/db) cộng bảng tài khoản, bán hàng.
import * as base from "catalogue/server/db";
import { runMigrations } from "./migrations/run";
import { hashPassword } from "./password";
import { applyReset } from "./users";

export type { Db } from "catalogue/server/db";

/** Chạy trong transaction có khoá của base.prepare: đổi bảng trước, rồi mới tới tài khoản. */
const setup: base.Setup = async (tx, env) => {
  await runMigrations(tx);
  // Tài khoản quản trị đầu tiên từ ADMIN_USERNAME, ADMIN_PASSWORD, chỉ khi chưa có tài khoản nào
  const [{ count } = { count: 0 }] = await tx.query<{ count: number }>("SELECT count(*)::int AS count FROM admin_users");
  if (count === 0 && env.ADMIN_USERNAME && env.ADMIN_PASSWORD) {
    await tx.query("INSERT INTO admin_users (username, password_hash) VALUES ($1, $2)", [env.ADMIN_USERNAME, await hashPassword(env.ADMIN_PASSWORD)]);
  }
  if (env.ADMIN_RESET) await applyReset(tx, env.ADMIN_RESET);
};

export const prepare = (db: base.Db, env?: Record<string, string | undefined>) => base.prepare(db, setup, env);
export const connect = (url: string) => base.connect(url, setup);
export const getDb = () => base.getDb(setup);
export const readContent = async (name: string) => base.readContent(await getDb(), name);
export const writeContent = async (name: string, data: unknown) => base.writeContent(await getDb(), name, data);
