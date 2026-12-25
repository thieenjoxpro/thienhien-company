# Luật cho agent: catalogue Thiện Hiền

Plan đầy đủ: `../../docs/PLAN.md`. Chỗ lệch so với plan: `docs/DEVIATIONS.md`.

- Đọc design/README.md và design/tokens.json trước khi viết UI (design 3, artifact https://claude.ai/artifact/1KLzjUiUx8qMnmKigK88YJ). Không tự đặt màu, cỡ chữ, bo góc ngoài token.
- Tiêu đề: `font-display` (Barlow Condensed 700) viết hoa, kèm vạch accent qua `SectionHeading` hoặc `PageTitle`. Chữ thường Be Vietnam Pro 400 đến 700.
- Nút qua `<Button>`: `zalo` cho mọi nút mở Zalo, `dark` cho thêm vào hỏi giá, `outline`, `outlineLight`. Mỗi file tối đa một `variant="zalo"`.
- Thẻ sản phẩm, hộp: viền `line` bo `card`. Không gradient, không blur, không bóng ngoài `shadow-float` của hai nút nổi, không emoji.
- Hành động chính luôn viết "Hỏi giá qua Zalo". Nút là động từ + thứ nhận được, tối đa 5 chữ.
- Không bịa: địa chỉ, số điện thoại, giờ mở cửa, lời giới thiệu chỉ lấy từ site.json. Thiếu dữ kiện thì bỏ phần tử, không in chữ giữ chỗ.
- Mọi phần tử bấm được cao và rộng từ 44px. Trạng thái rỗng, lỗi có cho mọi danh sách và form; mỗi lỗi nằm dưới ô của nó.
- `site.config.ts` vào cả component client: không import zod hay thư viện nặng vào đó.
- Chạy `pnpm verify` trước mỗi commit. Không eslint-disable; cần ngoại lệ thì ghi DEVIATIONS.md.

## Lệnh

| Lệnh | Làm gì |
|---|---|
| `pnpm dev` | Chạy dev server; khu quản trị ở http://localhost:4310/admin (chỉ khi dev) |
| `pnpm demo:photos` | Render ảnh demo từ hình vẽ trong `scripts/demo-art/` theo `src/data/products.json` |
| `pnpm verify` | lint, lint:css, typecheck, check:slop, check:data, knip, unit test |
| `pnpm verify:full` | verify + build + e2e + e2e bán hàng + Lighthouse CI |
| `pnpm test:e2e:sales` | E2E khu bán hàng: build chế độ máy chủ vào `.next-sales`, PGlite trong bộ nhớ, cổng 4320 |
| `pnpm check:slop --production` | Thêm luật chỉ bật khi lên production (trường bắt buộc, đủ 5 khối trang chủ) |
| `pnpm check:data --production` | Đủ 12 sản phẩm có ảnh, đủ bốn nhóm hàng |

## Khu quản trị và dữ liệu

- `/admin` ghi thẳng vào `src/data/*.json` và `public/`. Chỉ chạy khi dev; bản build trả 404. Lên web bằng commit và push.
- Chế độ máy chủ (`CATALOGUE_SERVER=1`, Docker, xem `../../docs/DEPLOY.md`): dữ liệu trong PostgreSQL, `/admin` đăng nhập ở `/dang-nhap`, sửa là lên ngay. Mã chỉ dành cho chế độ này nằm trong `src/lib/server/`; không import nó vào component client.
- Dữ kiện sửa được của xưởng (`site.phone`, `site.district`, số Zalo) không dùng ở cấp module và không dùng trong component client: đọc trong hàm của component server rồi truyền props.
- Trang công khai nằm trong `src/app/(site)/`; `/admin` có layout riêng.
- `src/data/DEMO.md` còn nghĩa là dữ liệu và ảnh đang là demo; xoá khi đã thay hàng thật.

## Khu xưởng (bán, đơn, khách, công nợ, kho, hoá đơn, phiếu)

- Chỉ chạy khi có database (`DATABASE_URL`); trên máy: `DATABASE_URL=pglite://.data/pg pnpm dev`. Không có thì các trang hiện hướng dẫn bật.
- Người dùng chính là ba mẹ chủ xưởng, lớn tuổi: chữ từ `text-sale` (18px), tổng tiền `text-sale-total`, nút chính `size="xl"` (56px), nút phụ `size="sale"` (48px), mọi nút có chữ, lỗi nằm cạnh ô tới khi sửa, không hộp thoại "Bạn có chắc không?" ở luồng bán.
- Đổi bảng: thêm một bước mới trong `src/lib/server/migrations/` và khai ở `run.ts`; không sửa bước đã merge.
- Tồn kho là tổng `stock_moves`: mọi thay đổi tồn đi qua `addMove`, không có chỗ nào ghi đè số tồn. Nợ luôn tính qua `debtOf`, `listCustomers`, `ledger`, `listDebtors`; không tự cộng ở nơi khác.
- Trang mới trong `/admin` tự gọi `requireAdmin()` rồi kiểm `salesEnabled()` trước khi truy vấn; thêm đường dẫn vào test chống lộ dữ liệu trong `tests/e2e-sales/ban-hang.spec.ts`.
- Khối dùng chung ở `src/components/crm/` (`PageHead`, `Stats`, `FilterForm`); ô nhập dùng `big`. Danh sách trên điện thoại xếp thành dòng, không để bảng cuộn ngang.
- Luật về mặt hàng chỉ nằm ở `productFromForm` (`src/lib/admin/product-form.ts`), dùng chung cho form và nhập Excel. Số đo sửa ở các ô quy cách, không ghi thẳng vào `specs`, `filters`, `mainSpec`. Thêm cột Excel: khai ở `import-columns.ts`; test xuất rồi nhập lại phải ra không đổi gì.
- App không phát hành hoá đơn điện tử, chỉ ghi số và giữ file PDF (DEVIATIONS 130).
- SQL nằm trong `src/lib/server/sales/`; tính tiền và kiểm đơn dùng chung client và máy chủ ở `src/lib/sales/order.ts`. Máy chủ tự tính tổng, không nhận tổng từ client.
- Phiếu: một template duy nhất `components/sales/Receipt.tsx`, trang trơn `/phieu/[id]`; PDF, PNG do Chromium chụp chính trang này (`src/lib/server/sales/render.ts`).
- Ghi chú triển khai và quyết định: `docs/DEVIATIONS.md`, mục "Bán hàng và phiếu".

## Hàng rào tự kiểm

Mỗi luật chặn có một file sai mẫu trong `tests/slop-fixtures/` (`eslint/`, `stylelint/`, `check-slop/`).
`tests/unit/*-rules.test.ts` chạy luật trên từng file mẫu và đòi luật đó phải bắt được.
Thêm hoặc sửa luật thì thêm file mẫu tương ứng.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
