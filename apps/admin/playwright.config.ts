import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 4320); // đổi cổng để chạy hai nửa (điện thoại, máy tính) cùng lúc ở hai bản sao mã
const PHONE = { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const LAPTOP = { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } };

// E2E trang quản lý: bản build chế độ máy chủ riêng (.next-e2e), database PGlite trong bộ nhớ (mỗi lần chạy là database mới),
// tài khoản quản trị thử. Chạy: pnpm test:e2e. Chromium của Playwright vừa là trình duyệt test vừa chụp phiếu PDF, PNG.
export const SALES_ADMIN = { username: "e2e-ban-hang", password: "mat-khau-chi-de-test-e2e" };

export default defineConfig({
  testDir: "tests/e2e",
  globalTeardown: "../catalogue/tests/e2e/teardown.ts",
  fullyParallel: false,
  workers: 1, // một database chung: chạy lần lượt để số liệu nợ, khách quen không lẫn nhau
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  projects: [
    { name: "dang-nhap", testMatch: /login\.setup\.ts/ },
    { name: "mobile", dependencies: ["dang-nhap"], use: { ...PHONE, storageState: "test-results/sales-auth.json" } },
    { name: "desktop", dependencies: ["dang-nhap"], use: { ...LAPTOP, storageState: "test-results/sales-auth.json" } },
    // Màn bán hàng chạy lại ở chế độ chữ lớn: khung vừa khít màn hình nên cỡ chữ đổi là dễ tràn, dễ che nút
    { name: "chu-lon-mobile", dependencies: ["dang-nhap"], grep: /@chu-lon/, use: { ...PHONE, storageState: "test-results/sales-auth-chu-lon.json" } },
    { name: "chu-lon-desktop", dependencies: ["dang-nhap"], grep: /@chu-lon/, use: { ...LAPTOP, storageState: "test-results/sales-auth-chu-lon.json" } },
  ],
  webServer: {
    command: `pnpm exec next build && pnpm exec next start --port ${port}`,
    env: {
      CATALOGUE_SERVER: "1",
      ADMIN_DIST_DIR: ".next-e2e",
      DATABASE_URL: "pglite://memory",
      UPLOAD_DIR: ".data/e2e-sales-uploads",
      ADMIN_USERNAME: SALES_ADMIN.username,
      ADMIN_PASSWORD: SALES_ADMIN.password,
      ADMIN_COOKIE_INSECURE: "1",
      PORT: String(port),
    },
    port,
    reuseExistingServer: false,
    timeout: 300_000,
  },
});
