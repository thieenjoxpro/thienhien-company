// Tuổi nợ: chia số nợ theo số ngày kể từ lúc phát sinh. Thuần tính toán, không đụng database.
// Đếm theo ngày trên lịch Việt Nam, không theo từng 24 giờ: mua chiều hôm qua thì sáng nay đã là 1 ngày.
// Khoản trả ngay khi mua đã trừ vào chính đơn đó; tiền trả nợ riêng (và phần trả dư) trừ vào khoản nợ cũ nhất trước.

import { todayVN } from "./dates";

export interface Charge {
  at: string;
  /** Phần còn thiếu của khoản này trước khi trừ tiền trả nợ riêng. */
  amount: number;
}

export interface DebtAge {
  /** Nợ phát sinh trong 30 ngày, 31 đến 60 ngày, trên 60 ngày. */
  fresh: number;
  late: number;
  old: number;
  /** Tuổi của khoản nợ cũ nhất chưa trả hết. */
  oldestDays: number;
}

const DAY = 24 * 60 * 60 * 1000;
const dayNumber = (at: Date) => Date.parse(todayVN(at)) / DAY;

export function ageDebt(charges: Charge[], paid: number, now: Date): DebtAge {
  const age: DebtAge = { fresh: 0, late: 0, old: 0, oldestDays: 0 };
  const today = dayNumber(now);
  let pool = paid;
  for (const charge of charges.toSorted((a, b) => a.at.localeCompare(b.at))) {
    const used = Math.min(pool, charge.amount);
    pool -= used;
    const left = charge.amount - used;
    if (left <= 0) continue;
    const days = Math.max(0, today - dayNumber(new Date(charge.at)));
    age.oldestDays = Math.max(age.oldestDays, days);
    if (days <= 30) age.fresh += left;
    else if (days <= 60) age.late += left;
    else age.old += left;
  }
  return age;
}

/** Tin nhắc nợ để dán vào Zalo. Lời lịch sự, đủ số tiền và tài khoản nếu có. */
export function debtMessage(input: { customer: string; debt: string; shop: string; bank: string | null; account: string | null; accountName: string | null }): string {
  const lines = [`Chào ${input.customer}, xưởng ${input.shop} xin gửi công nợ tới hôm nay: ${input.debt}.`];
  if (input.bank && input.account) lines.push(`Chuyển khoản: ${input.bank}, số ${input.account}${input.accountName ? `, ${input.accountName}` : ""}.`);
  lines.push("Nhờ kiểm giúp, có chỗ nào chưa khớp thì báo lại xưởng. Cảm ơn.");
  return lines.join("\n");
}
