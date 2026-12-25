// Cách trả của khoản trả khi mua: tiền mặt hay chuyển khoản. Khoản ghi trước bước này và khoản thu nợ riêng để trống.
export const CACH_TRA = `
ALTER TABLE payments ADD COLUMN method text CHECK (method IN ('tien-mat', 'chuyen-khoan'))
`;
