import { describe, expect, it } from "vitest";
import { attemptPassed, countAttempt, networkOf, throttled } from "../../src/lib/server/throttle";

const MINUTE = 60_000;

describe("địa chỉ mạng của người đăng nhập", () => {
  it("lấy địa chỉ cuối, bỏ địa chỉ nội bộ, gộp IPv6 theo dải của một nhà", () => {
    expect(networkOf("203.0.113.5")).toBe("203.0.113.5");
    expect(networkOf("198.51.100.7, 203.0.113.5")).toBe("203.0.113.5"); // phần trước do người gửi tự khai
    expect(networkOf("::ffff:203.0.113.5")).toBe("203.0.113.5");
    for (const none of [null, "", "khong-phai-ip", "127.0.0.1", "::1", "172.25.0.1", "::ffff:172.25.0.1", "10.0.0.8", "192.168.1.20", "fd00::1", "fe80::1"]) expect(networkOf(none), String(none)).toBeNull();
    const home = networkOf("2001:db8:0:12::1");
    expect(home).toBe("2001:db8:0:12");
    expect(networkOf("2001:0DB8:0000:0012:aaaa:bbbb:cccc:dddd")).toBe(home);
    expect(networkOf("2001:db8:0:13::1")).not.toBe(home);
    expect(networkOf("2001:db8::1")).toBe("2001:db8:0:0");
  });
});

describe("chặn dò mật khẩu theo mạng", () => {
  it("20 lần trên 20 tên khác nhau thì khoá mạng đó, mạng khác vẫn vào được, 10 phút sau mở lại", () => {
    const now = Date.now();
    for (let i = 0; i < 20; i += 1) {
      expect(throttled(`ten-${i}`, "203.0.113.1", now)).toBe(false);
      countAttempt(`ten-${i}`, "203.0.113.1", now);
    }
    expect(throttled("ten-moi", "203.0.113.1", now)).toBe(true);
    expect(throttled("ten-moi", "203.0.113.2", now)).toBe(false);
    expect(throttled("ten-moi", null, now)).toBe(false);
    expect(throttled("ten-moi", "203.0.113.1", now + 11 * MINUTE)).toBe(false);
  });

  it("đăng nhập đúng xen giữa không xoá được số lần sai của mạng", () => {
    const now = Date.now();
    for (let i = 0; i < 20; i += 1) {
      countAttempt(`ke-do-${i}`, "203.0.113.9", now);
      countAttempt("tai-khoan-that", "203.0.113.9", now);
      attemptPassed("tai-khoan-that", "203.0.113.9");
    }
    expect(throttled("ai-do", "203.0.113.9", now)).toBe(true);
    expect(throttled("tai-khoan-that", null, now)).toBe(false);
  });

  it("hết 10 phút thì đếm lại từ đầu, không cộng dồn lần cũ", () => {
    const now = Date.now() + 60 * MINUTE;
    for (let i = 0; i < 4; i += 1) countAttempt("me", null, now);
    countAttempt("me", null, now + 11 * MINUTE);
    expect(throttled("me", null, now + 11 * MINUTE)).toBe(false);
  });
});
