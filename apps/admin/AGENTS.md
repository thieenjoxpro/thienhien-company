# Luật cho agent: trang quản lý Thiện Hiền

Ứng dụng Next.js riêng, cổng 4311 khi dev, tên miền `quanly.<tên miền>` trên VPS. Sửa nội dung của trang khách (`../catalogue`) và bán hàng.

- Hình thức theo design system riêng của trang quản lý: đọc `design/README.md` trước khi thêm hay sửa giao diện. Màu, bo góc, bóng, cỡ chữ nằm ở `design/tokens.json` và khai đúng như vậy trong `src/app/globals.css`; trang khách theo design khác nên màu của trang khách không dùng được ở đây.
- Luật chữ, nút, khả năng dùng bàn phím theo `../catalogue/AGENTS.md`; ESLint, Stylelint, check-slop dùng chung cấu hình với catalogue.
- Trang ghép từ `src/components/ui/`: `PageHead`, `FilterForm`, `List`/`Row`/`Cell`, `Card`/`Section`/`DangerZone`, `FormSection`/`FormBar`, `Chip`/`Alert`/`Empty`, `Button`, ô nhập trong `Field`. Thiếu kiểu nào thì thêm vào đây rồi mới dùng ở trang.
- Page trả về fragment gồm các khối; `(quan-ly)/layout.tsx` lo khoảng cách giữa các khối.
- Bộ trưng bày (`showcase.json`, trang `/trung-bay`) giữ mã hàng: action nào đổi mã hay xoá sản phẩm thì gọi `syncShowcase` (`src/actions/products.ts`).
- Dùng lại từ catalogue chỉ qua `catalogue/...` (mục `exports` trong `../catalogue/package.json`), không import đường dẫn tương đối sang app kia (trừ test).
- Trang mới nằm trong `src/app/(quan-ly)/` (riêng màn bán hàng ở `(quay)` vì có khung không menu trái, DEVIATIONS 176) và tự gọi `requireAdmin` hoặc `lib/admin/repo` trước khi đọc dữ liệu (layout và page render song song). Server action nằm trong `src/actions/`, dòng đầu là `assertAdmin` (trừ `display.ts`: đổi cỡ chữ, dùng cả ở trang đăng nhập), hoặc `assertSales` cho phần cần database (kiểm quyền, kiểm database, trả tên người làm). Thêm trang thì thêm đường dẫn vào test chống lộ dữ liệu trong `tests/e2e/ban-hang.spec.ts`.
- `pnpm dev`: không đăng nhập, ghi thẳng vào `../catalogue/src/data` và `../catalogue/public`. Chế độ máy chủ (`CATALOGUE_SERVER=1`): ghi PostgreSQL, bắt buộc đăng nhập. Bản build thường trả 404 mọi trang.
- Server action nào làm đổi dữ liệu thì gọi `logAction` (`src/lib/server/audit.ts`) sau khi ghi xong; việc mới thì thêm vào `ACTIONS`. Không đưa mật khẩu, token vào nhật ký.
- Bảng nội dung khai ở `catalogue/server/db`. Bảng tài khoản, bán hàng: thêm một bước mới trong `src/lib/server/migrations/` và khai ở `run.ts`; không sửa bước đã merge.

| Lệnh | Làm gì |
|---|---|
| `pnpm dev` | http://localhost:4311 |
| `pnpm verify` | lint, lint:css, typecheck, check:slop, knip, unit test |
| `pnpm verify:full` | verify + e2e |
| `pnpm test:e2e` | build chế độ máy chủ vào `.next-e2e`, PGlite trong bộ nhớ, cổng 4320 |

## Khu xưởng (bán, đơn, khách, công nợ, kho, hoá đơn, phiếu, chi tiêu, tổng kết)

- Chỉ chạy khi có database (`DATABASE_URL`); `pnpm dev` lấy sẵn từ `.env.development`. Không có thì các trang hiện hướng dẫn bật.
- Có hai cỡ chữ, thường và lớn (`design/README.md` mục "Hai cỡ chữ"); ba mẹ chủ xưởng lớn tuổi dùng chữ lớn. Chữ thân `text-sale`, chữ phụ `text-meta`, tổng tiền `text-sale-total`, nút lưu `size="lg"`; mỗi màn mới phải xem ở cả hai cỡ. Mọi nút có chữ, lỗi nằm cạnh ô tới khi sửa, không hộp thoại "Bạn có chắc không?" ở luồng bán.
- SQL nằm trong `src/lib/server/sales/`; tính tiền và kiểm đơn dùng chung client và máy chủ ở `src/lib/sales/order.ts`. Máy chủ tự tính tổng, không nhận tổng từ client.
- Tồn kho là tổng `stock_moves`: mọi thay đổi tồn là một phát sinh, không có chỗ nào ghi đè số tồn. Nhập kho luôn qua phiếu (`stock-receipts.ts`, kiểm chung ở `src/lib/sales/stock-receipt.ts`), nguồn "Xưởng làm ra" hoặc "Mua về"; phần một đơn vừa bán còn thiếu thì tính ở `order-stock.ts`.
- Màn bán hàng: trạng thái là hàm thuần ở `src/lib/sales/sale-state.ts` (một đơn) và `sale-book.ts` (các đơn đang mở, cũng là dạng nháp). Đổi hình dạng `SaleState` thì nháp cũ trong máy người dùng phải còn đọc được (`draft.ts`).
- Nợ luôn tính qua `debtOf`, `listCustomers`, `ledger`, `listDebtors`; không tự cộng ở nơi khác.
- Tin hỏi giá do trang khách soạn (`../catalogue/src/lib/quote-message.ts`) được đọc ngược ở `src/lib/sales/paste-order.ts`; đổi cách viết tin thì chạy test của cả hai app.
- Khoản thu có `method` trống là khoản cũ: luôn hiện riêng, không cộng vào tiền mặt (`daybook.ts`).
- Thêm và sửa nằm ở trang riêng (`/moi`, `/[id]/sua` hoặc `/[id]`), huỷ và xoá nằm trong `DangerZone` cuối trang. Danh sách trên điện thoại xếp thành dòng, không để bảng cuộn ngang.
- Luật về mặt hàng chỉ nằm ở `productFromForm` (`src/lib/admin/product-form.ts`), dùng chung cho form và nhập Excel. Số đo sửa ở các ô quy cách, không ghi thẳng vào `specs`, `filters`, `mainSpec`. Thêm cột Excel: khai ở `import-columns.ts`; test xuất rồi nhập lại phải ra không đổi gì.
- Hàng thêm nhanh ở màn bán hàng (`src/lib/admin/quick-product.ts`) là mặt hàng bình thường, chỉ thiếu quy cách nên phải ẩn khỏi web: `specs` có thể còn một dòng, `mainSpec` có thể rỗng. Chỗ nào bật `showOnWeb` thì kiểm `hasMeasure` trước.
- Sửa danh sách sản phẩm, danh mục qua `changeProducts`, `changeCategories` (`src/lib/admin/repo.ts`): đọc và ghi trong một transaction có khoá. Đọc bằng `loadProducts` rồi `writeData` cả danh sách thì đè mất món người khác vừa thêm.
- Nhập Excel loại nào cũng qua hai bước ở `src/lib/server/import-step.ts`: hàm `plan…` thuần tính trước từng dòng, bước ghi tính lại trong một transaction có khoá. Khách ở `sales/import-customers.ts`, tồn đầu kỳ ở `sales/import-stock.ts`.
- App không phát hành hoá đơn điện tử, chỉ ghi số và giữ file PDF (DEVIATIONS 141).
- Phiếu: một template duy nhất `components/sales/Receipt.tsx`, trang trơn `/phieu/[id]`; PDF, PNG do Chromium chụp chính trang này (`src/lib/server/sales/render.ts`).
- Ghi chú triển khai và quyết định: `../catalogue/docs/DEVIATIONS.md`, mục "Bán hàng và phiếu" và "CRM".

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
