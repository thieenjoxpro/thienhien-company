// Chặn dò mật khẩu: trong 10 phút, mỗi tên đăng nhập được sai 5 lần, mỗi địa chỉ mạng được sai 20 lần
// (dò một mật khẩu trên nhiều tên thì đếm theo tên không thấy). Đếm trong bộ nhớ của tiến trình.
import { BlockList, isIP, isIPv6 } from "node:net";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_NAME = 5;
const MAX_PER_NETWORK = 20;

const fails = new Map<string, { count: number; since: number }>();
const byName = (name: string) => `ten:${name.toLowerCase()}`; // đăng nhập không phân biệt hoa thường, nên đếm cũng vậy
const byNetwork = (network: string) => `mang:${network}`;

const inner = new BlockList();
for (const [net, prefix] of [["10.0.0.0", 8], ["172.16.0.0", 12], ["192.168.0.0", 16], ["127.0.0.0", 8]] as const) inner.addSubnet(net, prefix);
for (const [net, prefix] of [["fc00::", 7], ["fe80::", 10], ["::1", 128]] as const) inner.addSubnet(net, prefix, "ipv6");

/**
 * Địa chỉ mạng của người gửi, đọc từ x-forwarded-for. Lấy địa chỉ cuối vì đó là phần Caddy ghi, các phần trước do người gửi tự khai được.
 * Địa chỉ nội bộ thì trả null: khi Docker không giữ được địa chỉ thật, mọi người đều hiện ra cùng một địa chỉ, đếm chung thì một kẻ dò
 * làm cả nhà không đăng nhập được. IPv6 tính theo dải /64 vì mỗi nhà mạng cấp cho một máy cả dải đó.
 */
export function networkOf(forwarded: string | null): string | null {
  const ip = (forwarded?.split(",").at(-1) ?? "").trim().replace(/^::ffff:(?=\d+\.)/i, "");
  if (!isIP(ip) || inner.check(ip, isIPv6(ip) ? "ipv6" : "ipv4")) return null;
  if (!isIPv6(ip)) return ip;
  const [head = "", tail] = ip.toLowerCase().split("::");
  const groups = head.split(":").filter(Boolean);
  if (tail !== undefined) while (groups.length < 8 - tail.split(":").filter(Boolean).length) groups.push("0");
  return groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, "")).join(":");
}

const over = (key: string, max: number, now: number) => {
  const entry = fails.get(key);
  return entry !== undefined && now - entry.since <= WINDOW_MS && entry.count >= max;
};

export const throttled = (name: string, network: string | null = null, now = Date.now()): boolean =>
  over(byName(name), MAX_PER_NAME, now) || (network !== null && over(byNetwork(network), MAX_PER_NETWORK, now));

/** Gọi trước khi so mật khẩu, ngay sau `throttled`: gửi nhiều lần cùng lúc thì lần nào cũng đã được đếm. */
export function countAttempt(name: string, network: string | null, now = Date.now()): void {
  for (const [key, entry] of fails) if (now - entry.since > WINDOW_MS) fails.delete(key);
  for (const key of [byName(name), ...(network ? [byNetwork(network)] : [])]) {
    const entry = fails.get(key);
    if (entry) entry.count += 1;
    else fails.set(key, { count: 1, since: now });
  }
}

/** Mật khẩu đúng: tên đó tính lại từ đầu; mạng chỉ được trả lại lần vừa đếm, nếu không kẻ dò cứ đăng nhập tài khoản của mình là xoá được số lần sai. */
export function attemptPassed(name: string, network: string | null): void {
  fails.delete(byName(name));
  const entry = network ? fails.get(byNetwork(network)) : undefined;
  if (entry) entry.count -= 1;
}
