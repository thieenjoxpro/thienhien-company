// Tài khoản của trang quản lý. Mọi tài khoản có quyền như nhau; nhật ký cho biết ai làm gì.
// Đổi mật khẩu hay tắt tài khoản thì mọi máy đang đăng nhập bằng tài khoản đó phải đăng nhập lại.
import { getDb } from "./db";
import { hashPassword } from "./password";
import { iso, type Query } from "./sales/sql";

export interface Account {
  id: number;
  username: string;
  createdAt: string;
  disabledAt: string | null;
}

const MIN_PASSWORD = 8;
export const passwordError = (password: string): string | null => (password.length < MIN_PASSWORD ? `Mật khẩu dài ít nhất ${MIN_PASSWORD} ký tự.` : null);

export async function listUsers(): Promise<Account[]> {
  const rows = await (await getDb()).query<{ id: number; username: string; createdAt: unknown; disabledAt: unknown }>(
    `SELECT id, username, created_at AS "createdAt", disabled_at AS "disabledAt" FROM admin_users ORDER BY disabled_at IS NOT NULL, username`,
  );
  return rows.map((r) => ({ ...r, createdAt: iso(r.createdAt) ?? "", disabledAt: iso(r.disabledAt) }));
}

/** Tên đúng như đã lưu của một tài khoản có thật; gõ hoa hay thường đều được. */
export async function accountName(typed: string): Promise<string | null> {
  const [row] = await (await getDb()).query<{ username: string }>("SELECT username FROM admin_users WHERE lower(username) = lower($1)", [typed]);
  return row?.username ?? null;
}

/** Tạo tài khoản. Trả lỗi theo ô, hoặc null khi xong. */
export async function createUser(username: string, password: string): Promise<Record<string, string> | null> {
  const errors: Record<string, string> = {};
  if (!/^[a-z0-9._-]{2,30}$/.test(username)) errors.username = "Tên gồm chữ thường không dấu, số, dấu chấm hoặc gạch, từ 2 đến 30 ký tự.";
  const weak = passwordError(password);
  if (weak) errors.password = weak;
  if (Object.keys(errors).length) return errors;
  const rows = await (await getDb()).query(
    "INSERT INTO admin_users (username, password_hash) SELECT $1::text, $2 WHERE NOT EXISTS (SELECT 1 FROM admin_users WHERE lower(username) = $1::text) ON CONFLICT DO NOTHING RETURNING id",
    [username, await hashPassword(password)],
  );
  return rows.length ? null : { username: "Tên này đã có người dùng." };
}

/** `keep`: mã băm phiên đang dùng, để người tự đổi mật khẩu không bị đăng xuất khỏi máy đang cầm. */
export async function setPassword(id: number, password: string, keep = ""): Promise<void> {
  const hash = await hashPassword(password);
  await (await getDb()).transaction(async (tx) => {
    await tx.query("UPDATE admin_users SET password_hash = $2 WHERE id = $1", [id, hash]);
    await tx.query("DELETE FROM admin_sessions WHERE user_id = $1 AND token_hash <> $2", [id, keep]);
  });
}

/** Tắt hoặc bật lại. Luôn còn ít nhất một tài khoản đang bật; trả false khi không tắt được. */
export async function setDisabled(id: number, disabled: boolean): Promise<boolean> {
  return (await getDb()).transaction(async (tx) => {
    await tx.query("SELECT pg_advisory_xact_lock(hashtext('tai-khoan'))"); // hai người tắt nhau cùng lúc thì chỉ một người tắt được
    if (!disabled) {
      await tx.query("UPDATE admin_users SET disabled_at = NULL WHERE id = $1", [id]);
      return true;
    }
    const others = await tx.query("SELECT id FROM admin_users WHERE disabled_at IS NULL AND id <> $1 LIMIT 1", [id]);
    if (!others.length) return false;
    await tx.query("UPDATE admin_users SET disabled_at = now() WHERE id = $1 AND disabled_at IS NULL", [id]);
    await tx.query("DELETE FROM admin_sessions WHERE user_id = $1", [id]);
    return true;
  });
}

/**
 * Quên mật khẩu: ADMIN_RESET=<tên>:<mật khẩu> trong .env, chạy lúc khởi động trong transaction của prepare.
 * Tài khoản chưa có thì tạo, đang tắt thì bật lại, và mọi phiên cũ của nó bị đăng xuất.
 */
export async function applyReset(tx: Query, reset: string): Promise<void> {
  const cut = reset.indexOf(":");
  const [username, password] = [reset.slice(0, cut).trim(), reset.slice(cut + 1)];
  if (cut < 1 || passwordError(password)) {
    console.error("ADMIN_RESET chưa đúng dạng <tên>:<mật khẩu từ 8 ký tự>, bỏ qua.");
    return;
  }
  const values = [username, await hashPassword(password)];
  const [user] = await tx.query<{ id: number }>("UPDATE admin_users SET password_hash = $2, disabled_at = NULL WHERE lower(username) = lower($1) RETURNING id", values);
  if (!user) await tx.query("INSERT INTO admin_users (username, password_hash) VALUES ($1, $2)", values);
  await tx.query("DELETE FROM admin_sessions WHERE user_id = $1", [user?.id ?? 0]);
  console.warn(`Đã đặt lại mật khẩu của "${username}" theo ADMIN_RESET. Xoá dòng ADMIN_RESET trong .env rồi khởi động lại.`);
}
