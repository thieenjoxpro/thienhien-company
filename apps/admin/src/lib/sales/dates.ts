// Ngày giờ theo giờ Việt Nam: máy chủ trong container chạy giờ UTC.
const TZ = "Asia/Ho_Chi_Minh";
const dateFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });

/** "27/11/2026" */
export const dateVN = (iso: string): string => dateFmt.format(new Date(iso));

/** "27/11", khác năm nay thì ghi cả năm: ngày trong danh sách, cần ngắn để đứng vừa cạnh nút và số tiền. */
export const dayMonthVN = (day: string, today: string): string => (day.slice(0, 4) === today.slice(0, 4) ? dateVN(day).slice(0, 5) : dateVN(day));

/** "08:57 27/11/2026" */
export const dateTimeVN = (iso: string): string => `${timeVN(iso)} ${dateVN(iso)}`;

/** "08:57" */
export const timeVN = (iso: string): string => timeFmt.format(new Date(iso));

/** Lùi hoặc tới vài ngày: shiftDay("2026-12-31", 1) là "2027-01-01". */
export const shiftDay = (day: string, by: number): string => new Date(Date.parse(`${day}T00:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);

/** Ngày hôm nay theo giờ Việt Nam, dạng yyyy-mm-dd (tên file, ô chọn ngày). */
export const todayVN = (now = new Date()): string => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);

/** Tháng yyyy-mm thành ngày đầu tháng và ngày đầu tháng sau; tháng sai hoặc trống thì lấy tháng này. */
export function monthRange(text: string, now = new Date()): { month: string; from: string; to: string } {
  const month = /^20\d{2}-(0[1-9]|1[0-2])$/.test(text) ? text : todayVN(now).slice(0, 7);
  const [y = 0, m = 0] = month.split("-").map(Number);
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  return { month, from: `${month}-01`, to: `${next}-01` };
}

/** "2026-12" thành "12/2026" */
export const monthVN = (month: string): string => month.split("-").toReversed().join("/");
