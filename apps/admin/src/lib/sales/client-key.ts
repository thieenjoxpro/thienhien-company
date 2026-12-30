// Khoá của một lần ghi (đơn, phiếu nhập, khoản thu, khoản chi): trình duyệt sinh, gửi lại y nguyên khi bấm lần nữa sau lỗi mạng.

/** 32 chữ số hex. Không dùng crypto.randomUUID vì trình duyệt chỉ có hàm đó ở địa chỉ https. */
export const newKey = (): string => Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");

/** Khoá nhận từ trình duyệt; sai dạng thì coi như không có, lần ghi đó không được chống trùng. */
export const cleanKey = (value: unknown): string | null => (typeof value === "string" && /^[0-9a-f]{32}$/.test(value) ? value : null);
