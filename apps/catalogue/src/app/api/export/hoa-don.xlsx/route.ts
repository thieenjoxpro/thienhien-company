import type { NextRequest } from "next/server";
import { receiptCode } from "@/lib/sales/order";
import { excelDate, workbook, xlsxResponse } from "@/lib/server/sales/excel";
import { listInvoices } from "@/lib/server/sales/invoices";

export const dynamic = "force-dynamic";

// Bảng kê hoá đơn đã xuất, lọc theo tháng (?thang=2026-12) để đưa kế toán
export function GET(request: NextRequest) {
  return xlsxResponse("hoa-don", async () => {
    const invoices = await listInvoices(request.nextUrl.searchParams.get("thang") ?? "");
    return workbook(
      "Hoá đơn",
      [
        { header: "Ngày", width: 12, kind: "date" },
        { header: "Số hoá đơn", width: 22, kind: "text" },
        { header: "Bên mua", width: 36 },
        { header: "Mã số thuế", width: 18, kind: "text" },
        { header: "Số tiền", width: 16, kind: "money" },
        { header: "Số phiếu", width: 12 },
        { header: "Ghi chú", width: 16 },
      ],
      invoices.map((i) => [excelDate(i.issuedOn), i.number, i.company ?? i.customerName, i.taxCode, i.amount, receiptCode(i.orderId), i.orderCancelled ? "Đơn đã huỷ" : null]),
    );
  });
}
