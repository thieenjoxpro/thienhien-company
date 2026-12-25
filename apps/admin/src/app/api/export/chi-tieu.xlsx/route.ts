import type { NextRequest } from "next/server";
import { monthRange } from "@/lib/sales/dates";
import { EXPENSE_CATEGORIES } from "@/lib/sales/expenses";
import { excelDate, workbook, xlsxResponse } from "@/lib/server/sales/excel";
import { listExpenses } from "@/lib/server/sales/expenses";

export const dynamic = "force-dynamic";

// Khoản chi của một tháng (?thang=2026-12), bỏ khoản đã huỷ để cộng cột tiền là ra đúng tổng
export function GET(request: NextRequest) {
  const { month, from, to } = monthRange(request.nextUrl.searchParams.get("thang") ?? "");
  return xlsxResponse(`chi-tieu ${month}`, async () => {
    const expenses = (await listExpenses(from, to)).filter((e) => !e.cancelled);
    return workbook(
      "Chi tiêu",
      [
        { header: "Ngày", width: 12, kind: "date" },
        { header: "Nhóm", width: 16 },
        { header: "Số tiền", width: 16, kind: "money" },
        { header: "Ghi chú", width: 40 },
        { header: "Người ghi", width: 16 },
      ],
      expenses.map((e) => [excelDate(e.on), EXPENSE_CATEGORIES[e.category], e.amount, e.note, e.user]),
    );
  });
}
