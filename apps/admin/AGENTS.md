# Luật cho agent: trang quản lý Thiện Hiền

Ứng dụng Next.js riêng, cổng 4311 khi dev, tên miền `quanly.<tên miền>` trên VPS. Sửa nội dung của trang khách (`../catalogue`) và bán hàng.

- Luật giao diện, chữ, nút theo `../catalogue/AGENTS.md`; ESLint, Stylelint, check-slop dùng chung cấu hình với catalogue. Màu, cỡ chữ lấy từ `catalogue/globals.css`; `src/app/globals.css` chỉ có phần riêng của khung quản lý.
- Dùng lại từ catalogue chỉ qua `catalogue/...` (mục `exports` trong `../catalogue/package.json`), không import đường dẫn tương đối sang app kia (trừ test).
- Trang mới nằm trong `src/app/(quan-ly)/` và tự gọi `requireAdmin` hoặc `lib/admin/repo` trước khi đọc dữ liệu (layout và page render song song). Server action nằm trong `src/actions/`, dòng đầu là `assertAdmin`.
- `pnpm dev`: không đăng nhập, ghi thẳng vào `../catalogue/src/data` và `../catalogue/public`. Chế độ máy chủ (`CATALOGUE_SERVER=1`): ghi PostgreSQL, bắt buộc đăng nhập. Bản build thường trả 404 mọi trang.
- Bảng nội dung khai ở `catalogue/server/db`; bảng tài khoản và bán hàng khai ở `src/lib/server/`.

| Lệnh | Làm gì |
|---|---|
| `pnpm dev` | http://localhost:4311 |
| `pnpm verify` | lint, lint:css, typecheck, check:slop, knip, unit test |
| `pnpm verify:full` | verify + e2e |
| `pnpm test:e2e` | build chế độ máy chủ vào `.next-e2e`, PGlite trong bộ nhớ, cổng 4320 |

## Khu bán hàng (bán, đơn, khách, sổ nợ, kho, phiếu)

- Chỉ chạy khi có database (`DATABASE_URL`); `pnpm dev` lấy sẵn từ `.env.development`. Không có thì các trang hiện hướng dẫn bật.
- Người dùng chính là ba mẹ chủ xưởng, lớn tuổi: chữ từ `text-sale` (18px), tổng tiền `text-sale-total`, nút chính `size="xl"` (56px), nút phụ `size="sale"` (48px), mọi nút có chữ, lỗi nằm cạnh ô tới khi sửa, không hộp thoại "Bạn có chắc không?" ở luồng bán.
- SQL nằm trong `src/lib/server/sales/`; tính tiền và kiểm đơn dùng chung client và máy chủ ở `src/lib/sales/order.ts`. Máy chủ tự tính tổng, không nhận tổng từ client.
- Kho: phiếu nhập cộng tồn (`src/lib/server/sales/stock-receipts.ts`, kiểm chung ở `src/lib/sales/stock-receipt.ts`), lịch sử mặt hàng ghép từ phiếu nhập, đơn, lần huỷ, đếm kho (`stock-history.ts`).
- Phiếu: một template duy nhất `components/sales/Receipt.tsx`, trang trơn `/phieu/[id]`; PDF, PNG do Chromium chụp chính trang này (`src/lib/server/sales/render.ts`).
- Ghi chú triển khai và quyết định: `../catalogue/docs/DEVIATIONS.md`, mục "Bán hàng và phiếu".

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
