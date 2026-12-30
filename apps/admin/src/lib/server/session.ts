// Phiên đăng nhập quản trị: token ngẫu nhiên trong cookie httpOnly, database chỉ lưu SHA-256 của token.
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { getDb } from "./db";
import { hashPassword, verifyPassword } from "./password";
import { attemptPassed, countAttempt } from "./throttle";

const COOKIE = "th_admin";
// Phiên hết hạn sau 90 ngày không mở; còn dùng thì tự gia hạn (sessionOf), người lớn tuổi không phải nhớ lại mật khẩu.
// Mất máy thì đổi mật khẩu hoặc tắt tài khoản là phiên hết hiệu lực ngay.
const DAYS = 90;
const COOKIE_DAYS = 400; // mức dài nhất trình duyệt cho giữ; hạn thật nằm ở admin_sessions.expires_at
const inDays = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);
const digest = (token: string) => createHash("sha256").update(token).digest("hex");

// Băm sẵn một mật khẩu giả để tên đăng nhập sai cũng tốn thời gian như tên đúng
let dummy: Promise<string> | undefined;

/** Kiểm tên và mật khẩu; đúng thì trả id người dùng. `network`: từ networkOf. Người gọi kiểm `throttled` ngay trước đó, không await ở giữa. */
export async function checkLogin(username: string, password: string, network: string | null = null): Promise<number | null> {
  countAttempt(username, network);
  const [user] = await (await getDb()).query<{ id: number; password_hash: string }>(
    "SELECT id, password_hash FROM admin_users WHERE lower(username) = lower($1) AND disabled_at IS NULL",
    [username],
  );
  dummy ??= hashPassword("khong-co-tai-khoan-nay");
  const ok = await verifyPassword(password, user?.password_hash ?? (await dummy));
  if (user && ok) {
    attemptPassed(username, network);
    return user.id;
  }
  return null;
}

export async function startSession(userId: number): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const db = await getDb();
  await db.query("DELETE FROM admin_sessions WHERE expires_at < now()");
  await db.query("INSERT INTO admin_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)", [digest(token), userId, inDays(DAYS).toISOString()]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // Sau Caddy (HTTPS) thì bật; chạy thử qua http://localhost thì đặt ADMIN_COOKIE_INSECURE=1
    secure: process.env.ADMIN_COOKIE_INSECURE !== "1",
    path: "/",
    expires: inDays(COOKIE_DAYS),
  });
}

interface Session {
  userId: number;
  username: string;
  tokenHash: string;
}

/** Phiên theo mã băm của token. Hạn còn dưới 60 ngày thì đặt lại đủ 90 ngày; chỉ ghi database nên gọi được cả lúc đang dựng trang. */
export async function sessionOf(tokenHash: string): Promise<Session | null> {
  const db = await getDb();
  const [row] = await db.query<{ userId: number; username: string; renew: boolean }>(
    `SELECT u.id AS "userId", u.username, s.expires_at < now() + interval '60 days' AS renew
     FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now() AND u.disabled_at IS NULL`,
    [tokenHash],
  );
  if (!row) return null;
  if (row.renew) await db.query("UPDATE admin_sessions SET expires_at = $2 WHERE token_hash = $1", [tokenHash, inDays(DAYS).toISOString()]);
  return { userId: row.userId, username: row.username, tokenHash };
}

/**
 * Phiên đang dùng; null khi chưa đăng nhập hoặc tài khoản đã tắt. Layout, page và từng lần đọc dữ liệu đều tự kiểm quyền,
 * nên nhớ kết quả trong một lượt dựng trang (cache của React không giữ sang lượt khác, và không nhớ gì trong server action).
 */
export const currentSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? sessionOf(digest(token)) : null;
});

/** Tên người đang đăng nhập, hoặc null. */
export const currentAdmin = async (): Promise<string | null> => (await currentSession())?.username ?? null;

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await (await getDb()).query("DELETE FROM admin_sessions WHERE token_hash = $1", [digest(token)]);
  jar.delete(COOKIE);
}
