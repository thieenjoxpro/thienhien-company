// Khoá do trình duyệt sinh cho mỗi lần ghi: mất mạng giữa chừng rồi bấm lại thì máy chủ nhận ra, không ghi hai lần.
// Dòng cũ để trống (cột UNIQUE cho phép nhiều dòng trống). Khoản trả ghi nhầm huỷ được, giữ dòng để tra.
export const KHOA_GUI = `
ALTER TABLE orders ADD COLUMN client_key text UNIQUE;
ALTER TABLE stock_receipts ADD COLUMN client_key text UNIQUE;
ALTER TABLE expenses ADD COLUMN client_key text UNIQUE;
ALTER TABLE payments ADD COLUMN client_key text UNIQUE;
ALTER TABLE customers ADD COLUMN client_key text UNIQUE;
ALTER TABLE customer_notes ADD COLUMN client_key text UNIQUE;
ALTER TABLE stock_moves ADD COLUMN client_key text UNIQUE;
ALTER TABLE payments ADD COLUMN cancelled_at timestamptz;
ALTER TABLE payments ADD COLUMN cancelled_by text
`;
