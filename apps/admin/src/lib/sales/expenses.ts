// Nhóm chi tiêu của xưởng, dùng chung form và máy chủ. Khoá nằm trong CHECK của bảng expenses.
export const EXPENSE_CATEGORIES = {
  "vat-tu": "Vật tư",
  "dien-nuoc": "Điện nước",
  "van-chuyen": "Vận chuyển",
  "sua-may": "Sửa máy",
  khac: "Khác",
} as const;

export type ExpenseCategory = keyof typeof EXPENSE_CATEGORIES;
export const isExpenseCategory = (text: string | undefined): text is ExpenseCategory => Boolean(text && Object.hasOwn(EXPENSE_CATEGORIES, text));
