type Search = Promise<Record<string, string | string[] | undefined>>;

const TEXTS: Record<string, string> = { luu: "Đã lưu.", xoa: "Đã xoá.", anh: "Đã lưu ảnh.", nhap: "Đã nhập kho.", dem: "Đã lưu số đếm.", muc: "Đã lưu mức tối thiểu.", huy: "Đã huỷ.", mk: "Đã đổi mật khẩu.", tk: "Đã tạo tài khoản.", tat: "Đã tắt tài khoản.", bat: "Đã bật lại tài khoản." };

/** Lời báo kết quả sau khi lưu hoặc xoá, đọc từ địa chỉ (?luu=1 ...), đưa vào PageHead. */
export async function noticeFrom(searchParams: Search): Promise<string | null> {
  const params = await searchParams;
  const key = Object.keys(TEXTS).find((k) => params[k] !== undefined);
  return key ? (TEXTS[key] ?? null) : null;
}
