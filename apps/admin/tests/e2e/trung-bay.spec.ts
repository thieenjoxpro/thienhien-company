import { expect, test } from "@playwright/test";
import { expectPageBasics } from "../../../catalogue/tests/e2e/checks";

test("bộ trưng bày: thêm, thiếu thì báo đúng chỗ, xếp thứ tự mẫu, đưa bộ lên đầu, xoá", async ({ page }, info) => {
  const title = `Mẫu cổng lớn ${info.project.name}`;
  await page.goto("/trung-bay/moi");
  await page.getByRole("button", { name: "Lưu bộ trưng bày" }).click();
  await expect(page.getByText("Tên bộ dài từ 2 đến 60 ký tự.")).toBeVisible();
  await expect(page.getByText("Chọn ít nhất một mẫu.")).toBeVisible();

  await page.getByRole("textbox", { name: "Tên bộ" }).fill(title);
  const search = page.getByRole("searchbox", { name: "Tìm mẫu để thêm (tên hoặc mã)" });
  for (const [query, name] of [["ban le coi 16", "Bản lề cối 16 ly"], ["TH-PN04", "Pano dập trống đồng"], ["mam cau thang tron", "Mâm cầu thang tròn"]] as const) {
    await search.fill(query);
    await page.getByRole("button", { name: `Thêm vào bộ: ${name}` }).click();
  }
  const chosen = page.getByRole("list", { name: "Mẫu trong bộ" }).getByRole("listitem");
  await expect(chosen).toHaveCount(3);
  await expect(page.getByText("Chọn ít nhất một mẫu.")).toBeHidden();
  await page.getByRole("button", { name: "Đưa lên: Mâm cầu thang tròn" }).click();
  await page.getByRole("button", { name: "Bỏ ra: Bản lề cối 16 ly" }).click();
  await expect(chosen).toHaveText([/Mâm cầu thang tròn/, /Pano dập trống đồng/]);
  await search.fill("");
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/trung-bay-form-${info.project.name}.png`, fullPage: true });
  await page.getByRole("button", { name: "Lưu bộ trưng bày" }).click();

  await expect(page).toHaveURL(/\/trung-bay\?luu=1$/);
  await expect(page.getByText("Đã lưu.")).toBeVisible();
  await page.getByRole("button", { name: `Đưa lên: ${title}` }).click();
  await expect(page.getByRole("button", { name: `Đưa lên: ${title}` })).toBeDisabled();
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/trung-bay-${info.project.name}.png`, fullPage: true });

  await page.goto("/nhat-ky");
  await expect(page.getByText(`Bộ trưng bày ${title}`).first()).toBeVisible();
  await expect(page.getByText("Đưa lên", { exact: true }).first()).toBeVisible();

  await page.goto("/trung-bay");
  await page.getByRole("link", { name: title }).click();
  await expect(chosen).toHaveText([/Mâm cầu thang tròn/, /Pano dập trống đồng/]);
  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: "Xoá bộ này" }).click();
  await expect(page.getByText("Đã xoá.")).toBeVisible();
  await expect(page.getByRole("link", { name: title })).toHaveCount(0);
});
