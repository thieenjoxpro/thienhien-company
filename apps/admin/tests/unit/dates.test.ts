import { expect, it } from "vitest";
import { dayMonthVN } from "../../src/lib/sales/dates";

it("ngày trong danh sách: bỏ năm khi là năm nay theo giờ Việt Nam", () => {
  expect(dayMonthVN("2026-12-20", "2026-12-31")).toBe("20/12");
  expect(dayMonthVN("2025-12-28", "2026-01-02")).toBe("28/12/2025");
  // 01:30 ngày 01/01/2026 ở Việt Nam, theo UTC vẫn là năm 2025
  expect(dayMonthVN("2025-12-31T18:30:00.000Z", "2026-01-02")).toBe("01/01");
});
