import { cookies } from "next/headers";

const COOKIE = "th_co_chu";
const YEAR = 365 * 24 * 60 * 60;

/** Máy này đang bật chữ lớn hay không. Đọc ở máy chủ nên trang hiện đúng cỡ ngay từ đầu, không nháy. */
export async function largeType(): Promise<boolean> {
  return (await cookies()).get(COOKIE)?.value === "lon";
}

/** Nhớ theo máy, không theo tài khoản: điện thoại của mẹ chữ lớn, máy tính của con chữ thường, dù chung tài khoản. */
export async function rememberType(large: boolean): Promise<void> {
  (await cookies()).set(COOKIE, large ? "lon" : "thuong", { httpOnly: true, sameSite: "lax", path: "/", maxAge: YEAR });
}
