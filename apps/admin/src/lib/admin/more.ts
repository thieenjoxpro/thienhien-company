// Danh sách dài hiện dần từng đoạn. Số dòng đang hiện nằm trên địa chỉ trang, nên mở một dòng rồi quay lại vẫn còn nguyên.
export const STEP = 50;
const MOST = 2000;

/** Số dòng cần hiện, đọc từ địa chỉ trang (?dong=100). Gõ bậy thì về đoạn đầu. */
export function rowsFrom(value: string | string[] | undefined): number {
  const wanted = Math.trunc(Number(typeof value === "string" ? value : ""));
  return Math.min(MOST, Math.max(STEP, wanted || STEP));
}

/** Địa chỉ hiện thêm một đoạn, giữ nguyên bộ lọc. null: đã hiện hết, hoặc quá nhiều nên phải lọc bớt. */
export function moreHref(path: string, filter: Record<string, string>, key: string, shown: number, total: number): string | null {
  if (total <= shown || shown >= MOST) return null;
  const query = new URLSearchParams(Object.entries(filter).filter(([, value]) => value));
  query.set(key, String(shown + STEP));
  return `${path}?${query}`;
}
