import type { NextRequest } from "next/server";
import { monthRange } from "@/lib/sales/dates";
import { dailyTotals } from "@/lib/server/sales/daybook";
import { excelDate, workbook, xlsxResponse, type Cell } from "@/lib/server/sales/excel";

export const dynamic = "force-dynamic";

// Tổng kết một tháng (?thang=2026-12), mỗi ngày một dòng, dòng cuối cộng cả tháng
export function GET(request: NextRequest) {
  const { month, from, to } = monthRange(request.nextUrl.searchParams.get("thang") ?? "");
  return xlsxResponse(`tong-ket ${month}`, async () => {
    const days = await dailyTotals(from, to);
    const rows = days.map((d) => {
      const paid = d.cash + d.transfer + d.unknown;
      return { day: d.day, numbers: [d.orders, d.sold, d.cash, d.transfer, d.unknown, paid, d.spent, paid - d.spent] };
    });
    const total = rows.reduce<number[]>((sum, row) => row.numbers.map((n, i) => n + (sum[i] ?? 0)), Array<number>(8).fill(0));
    return workbook(
      "Tổng kết",
      [
        { header: "Ngày", width: 14, kind: "date" },
        { header: "Số đơn", width: 10, kind: "number" },
        { header: "Tiền bán", width: 16, kind: "money" },
        { header: "Thu tiền mặt", width: 16, kind: "money" },
        { header: "Thu chuyển khoản", width: 18, kind: "money" },
        { header: "Thu chưa ghi cách trả", width: 22, kind: "money" },
        { header: "Tổng thu", width: 16, kind: "money" },
        { header: "Đã chi", width: 16, kind: "money" },
        { header: "Thu trừ chi", width: 16, kind: "money" },
      ],
      [...rows.map((row): Cell[] => [excelDate(row.day), ...row.numbers]), ["Cả tháng", ...total]],
    );
  });
}
