// Nhật ký: ai làm gì, lúc nào. Chỉ ghi thêm, không sửa, không xoá. Không bao giờ ghi mật khẩu hay token vào đây.
import { getDb } from "./db";
import { salesEnabled } from "./sales/customers";
import { iso } from "./sales/sql";
import { currentUser } from "./sales/user";

export const ACTIONS = {
  "don.tao": "Tạo đơn",
  "don.huy": "Huỷ đơn",
  "no.thu": "Thu nợ",
  "khach.luu": "Lưu hồ sơ khách",
  "khach.excel": "Nhập khách từ Excel",
  "kho.nhap": "Nhập kho",
  "kho.huy-nhap": "Huỷ phiếu nhập",
  "kho.dem": "Đếm lại kho",
  "kho.dau-ky": "Nhập tồn đầu kỳ từ Excel",
  "hoa-don.luu": "Ghi hoá đơn",
  "hoa-don.bo": "Bỏ hoá đơn ghi nhầm",
  "chi.luu": "Ghi khoản chi",
  "chi.huy": "Huỷ khoản chi",
  "san-pham.luu": "Lưu sản phẩm",
  "san-pham.xoa": "Xoá sản phẩm",
  "san-pham.excel": "Nhập sản phẩm từ Excel",
  "noi-dung.luu": "Sửa nội dung trang khách",
  "tai-khoan.tao": "Tạo tài khoản",
  "tai-khoan.mat-khau": "Đổi mật khẩu",
  "tai-khoan.tat": "Tắt tài khoản",
  "tai-khoan.bat": "Bật lại tài khoản",
  "dang-nhap.duoc": "Đăng nhập",
  "dang-nhap.sai": "Đăng nhập sai mật khẩu",
} as const;

type Action = keyof typeof ACTIONS;

/** Nhóm việc cho ô lọc; khoá là phần trước dấu chấm của ACTIONS. */
export const ACTION_GROUPS: Record<string, string> = {
  don: "Đơn hàng",
  no: "Thu nợ",
  khach: "Khách hàng",
  kho: "Kho",
  "hoa-don": "Hoá đơn",
  chi: "Chi tiêu",
  "san-pham": "Sản phẩm",
  "noi-dung": "Trang khách",
  "tai-khoan": "Tài khoản",
  "dang-nhap": "Đăng nhập",
};

interface Entry {
  target?: string | null;
  detail?: string | null;
  /** Bỏ trống là người đang đăng nhập. */
  user?: string;
}

/** Gọi sau khi việc đã ghi xong. Nhật ký lỗi thì báo ra log máy chủ, không làm hỏng việc vừa lưu. */
export async function logAction(action: Action, { target, detail, user }: Entry = {}): Promise<void> {
  if (!salesEnabled()) return;
  try {
    await (await getDb()).query("INSERT INTO audit_log (username, action, target, detail) VALUES ($1, $2, $3, $4)", [
      (user ?? (await currentUser())).slice(0, 60),
      action,
      target?.slice(0, 200) ?? null,
      detail?.slice(0, 400) ?? null,
    ]);
  } catch (error) {
    console.error("Không ghi được nhật ký", action, error);
  }
}

interface LogRow {
  id: number;
  at: string;
  user: string;
  action: string;
  target: string | null;
  detail: string | null;
}

/** Mới nhất trước. `group` là khoá của ACTION_GROUPS. Lấy dư một dòng để biết còn nữa không. */
export async function listLog({ user = "", group = "" }: { user?: string; group?: string }, limit: number): Promise<{ rows: LogRow[]; more: boolean }> {
  const rows = await (await getDb()).query<Omit<LogRow, "at"> & { at: unknown }>(
    `SELECT id, at, username AS "user", action, target, detail FROM audit_log
     WHERE ($1::text = '' OR username = $1) AND ($2::text = '' OR split_part(action, '.', 1) = $2)
     ORDER BY at DESC, id DESC LIMIT $3`,
    [user, group, limit + 1],
  );
  return { rows: rows.slice(0, limit).map((r) => ({ ...r, at: iso(r.at) ?? "" })), more: rows.length > limit };
}

export async function logUsers(): Promise<string[]> {
  return (await (await getDb()).query<{ username: string }>("SELECT DISTINCT username FROM audit_log ORDER BY username")).map((r) => r.username);
}
