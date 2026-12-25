import { areasOf } from "@/lib/sales/search";
import { customerTemplate } from "@/lib/server/sales/customer-columns";
import { listCustomers } from "@/lib/server/sales/customers";
import { workbook, xlsxResponse } from "@/lib/server/sales/excel";

export const dynamic = "force-dynamic";

// Danh sách khách và tổng nợ hiện tại. ?mau=1 là file mẫu trống để nhập khách.
export function GET(request: Request) {
  const blank = new URL(request.url).searchParams.get("mau") === "1";
  return xlsxResponse(blank ? "mau-nhap-khach" : "khach-hang", async () => {
    const customers = await listCustomers();
    if (blank) return customerTemplate(areasOf(customers));
    return workbook(
      "Khách hàng",
      [
        { header: "Tên khách", width: 32 },
        { header: "Số điện thoại", width: 16, kind: "text" },
        { header: "Địa chỉ", width: 36 },
        { header: "Khu vực", width: 18 },
        { header: "Tên công ty", width: 36 },
        { header: "Mã số thuế", width: 18, kind: "text" },
        { header: "Loại", width: 12 },
        { header: "Số đơn", width: 10, kind: "number" },
        { header: "Đã mua", width: 16, kind: "money" },
        { header: "Đang nợ", width: 16, kind: "money" },
      ],
      customers.map((c) => [c.name, c.phone, c.address, c.area, c.company, c.taxCode, c.walkIn ? "Vãng lai" : c.kind === "si" ? "Sỉ" : "Lẻ", c.orderCount, c.bought, c.debt]),
    );
  });
}
