import { debtFilterFrom, filterDebtors } from "@/lib/sales/list-filter";
import { listDebtors } from "@/lib/server/sales/debts";
import { excelDate, workbook, xlsxResponse } from "@/lib/server/sales/excel";

export const dynamic = "force-dynamic";

// Công nợ theo khách, chia theo tuổi nợ, theo đúng bộ lọc đang xem ở /cong-no (?q=&loc=)
export function GET(request: Request) {
  const filter = debtFilterFrom(Object.fromEntries(new URL(request.url).searchParams));
  return xlsxResponse("cong-no", async () => {
    const debtors = filterDebtors(await listDebtors(), filter);
    return workbook(
      "Công nợ",
      [
        { header: "Tên khách", width: 32 },
        { header: "Số điện thoại", width: 16, kind: "text" },
        { header: "Khu vực", width: 20 },
        { header: "Đang nợ", width: 16, kind: "money" },
        { header: "Trong 30 ngày", width: 16, kind: "money" },
        { header: "31 đến 60 ngày", width: 16, kind: "money" },
        { header: "Trên 60 ngày", width: 16, kind: "money" },
        { header: "Nợ lâu nhất (ngày)", width: 18, kind: "number" },
        { header: "Trả gần nhất", width: 14, kind: "date" },
        { header: "Hẹn trả", width: 14, kind: "date" },
      ],
      debtors.map((d) => [
        d.customer.name,
        d.customer.phone,
        d.customer.area,
        d.customer.debt,
        d.fresh,
        d.late,
        d.old,
        d.oldestDays,
        d.lastPaidAt ? excelDate(d.lastPaidAt) : null,
        d.remindOn ? excelDate(d.remindOn) : null,
      ]),
    );
  });
}
