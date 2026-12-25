// Database của trang quản lý: bảng nội dung dùng chung với trang khách (catalogue/server/db) cộng bảng tài khoản, bán hàng.
import * as base from "catalogue/server/db";
import { hashPassword } from "./password";
import { SALES_SCHEMA } from "./sales/schema";

export type { Db } from "catalogue/server/db";

type Extension = NonNullable<Parameters<typeof base.connect>[1]>;

const extension: Extension = {
  schema: `
CREATE TABLE IF NOT EXISTS admin_users (
  id serial PRIMARY KEY,
  username text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash text PRIMARY KEY,
  user_id integer NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
${SALES_SCHEMA}
`,
  /** Tài khoản quản trị đầu tiên từ ADMIN_USERNAME, ADMIN_PASSWORD, chỉ khi chưa có tài khoản nào. */
  setup: async (tx, env) => {
    const [{ count } = { count: 0 }] = await tx.query<{ count: number }>("SELECT count(*)::int AS count FROM admin_users");
    if (count > 0 || !env.ADMIN_USERNAME || !env.ADMIN_PASSWORD) return;
    await tx.query("INSERT INTO admin_users (username, password_hash) VALUES ($1, $2)", [env.ADMIN_USERNAME, await hashPassword(env.ADMIN_PASSWORD)]);
  },
};

export const prepare = (db: base.Db, env?: Record<string, string | undefined>) => base.prepare(db, extension, env);
export const connect = (url: string) => base.connect(url, extension);
export const getDb = () => base.getDb(extension);
export const readContent = async (name: string) => base.readContent(await getDb(), name);
export const writeContent = async (name: string, data: unknown) => base.writeContent(await getDb(), name, data);
