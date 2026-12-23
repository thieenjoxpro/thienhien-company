import { join } from "node:path";
import type { NextConfig } from "next";

// CATALOGUE_SERVER=1: bản chạy trong Docker (docs/DEPLOY.md), dữ liệu trong database, phải đăng nhập.
const server = process.env.CATALOGUE_SERVER === "1";

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@thien-hien/shared", "catalogue"],
  // playwright-core: Chromium chụp phiếu bán hàng thành PDF, PNG (src/lib/server/sales/render.ts)
  serverExternalPackages: ["pg", "@electric-sql/pglite", "playwright-core", "exceljs"],
  ...(server && { output: "standalone" as const, outputFileTracingRoot: join(import.meta.dirname, "../..") }),
  // E2E build vào thư mục riêng, không đè .next của dev
  ...(process.env.ADMIN_DIST_DIR && { distDir: process.env.ADMIN_DIST_DIR }),
  // Tải ảnh sản phẩm qua server action (tối đa 8 MB, src/lib/admin/files.ts)
  experimental: { serverActions: { bodySizeLimit: "10mb" } },
};

export default config;
