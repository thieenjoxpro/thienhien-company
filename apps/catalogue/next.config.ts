import { join } from "node:path";
import type { NextConfig } from "next";

// CATALOGUE_FIXTURES=1: build riêng cho e2e (thư mục .next-fixtures) với dữ liệu và cấu hình xưởng thử
// trong tests/fixtures. Mã trong src/ không bao giờ import fixture; chỉ cấu hình build đổi đích.
const fixtures = process.env.CATALOGUE_FIXTURES === "1";

// CATALOGUE_SERVER=1: bản chạy trong Docker (docs/DEPLOY.md), dữ liệu trong database do trang quản lý (apps/admin) ghi.
const server = process.env.CATALOGUE_SERVER === "1";

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@thien-hien/shared"],
  serverExternalPackages: ["pg", "@electric-sql/pglite"],
  ...(server && { output: "standalone" as const, outputFileTracingRoot: join(import.meta.dirname, "../..") }),
  // Địa chỉ quản trị cũ khi chạy trên máy; trên VPS Caddy chuyển hướng (Caddyfile)
  ...(process.env.NODE_ENV === "development" && {
    redirects: async () => [{ source: "/admin/:path*", destination: "http://localhost:4311/:path*", permanent: false }],
  }),
  ...(fixtures && {
    distDir: ".next-fixtures",
    turbopack: {
      resolveAlias: {
        "@/data/categories.json": "./tests/fixtures/categories.json",
        "@/data/products.json": "./tests/fixtures/products.json",
        "@/data/policies.json": "./tests/fixtures/policies.json",
        "@/data/showcase.json": "./tests/fixtures/showcase.json",
        "@/lib/site.config": "./tests/fixtures/site.config.ts",
      },
    },
  }),
};

export default config;
