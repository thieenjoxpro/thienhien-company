# Luật cho agent: catalogue Thiện Hiền

Plan đầy đủ: `../../docs/PLAN.md`. Chỗ lệch so với plan: `docs/DEVIATIONS.md`.

- Đọc design/README.md và design/tokens.json trước khi viết UI (design 3, artifact https://claude.ai/artifact/1KLzjUiUx8qMnmKigK88YJ). Không tự đặt màu, cỡ chữ, bo góc ngoài token.
- Tiêu đề: `font-display` (Barlow Condensed 700) viết hoa, kèm vạch accent qua `SectionHeading` hoặc `PageTitle`. Chữ thường Be Vietnam Pro 400 đến 700.
- Nút qua `<Button>`: `zalo` cho mọi nút mở Zalo, `dark` cho thêm vào hỏi giá, `outline`, `outlineLight`. Mỗi file tối đa một `variant="zalo"`.
- Thẻ sản phẩm, hộp: viền `line` bo `card`. Không gradient, không blur, không bóng ngoài `shadow-float` của hai nút nổi, không emoji.
- Chuyển động dùng chung là các utility `m-*` trong `globals.css`; cánh cửa 3D của hero ở `src/components/home/GateScene.module.css`. Bản xoay được bằng tay (`gate-model.ts`, `gate-view.ts`) là chỗ duy nhất dùng three.js, chỉ tải khi khách xoay cửa; sửa số đo món nào thì sửa cả hai bản. Không thêm thư viện chuyển động khác. Chỉ hình trang trí được xoay hay mờ dần, chữ và nút thì không. Hiệu ứng theo cuộn cho phần tử nằm trong khung `overflow-hidden` phải dùng mốc đặt tên ở khối ngoài (như `--reveal`), không dùng `view()`.
- Hành động chính luôn viết "Hỏi giá qua Zalo". Nút là động từ + thứ nhận được, tối đa 5 chữ.
- Không bịa: địa chỉ, số điện thoại, giờ mở cửa, lời giới thiệu chỉ lấy từ site.json. Thiếu dữ kiện thì bỏ phần tử, không in chữ giữ chỗ.
- Mọi phần tử bấm được cao và rộng từ 44px. Trạng thái rỗng, lỗi có cho mọi danh sách và form; mỗi lỗi nằm dưới ô của nó.
- `site.config.ts` vào cả component client: không import zod hay thư viện nặng vào đó.
- Trang công khai khai metadata qua `shareMeta` (`src/lib/share.ts`) với mô tả riêng; thiếu thì link dán vào Zalo không có ảnh và tiêu đề.
- Chạy `pnpm verify` trước mỗi commit. Không eslint-disable; cần ngoại lệ thì ghi DEVIATIONS.md.

## Lệnh

| Lệnh | Làm gì |
|---|---|
| `pnpm dev` | Chạy trang khách ở http://localhost:4310; trang quản lý là `apps/admin` (cổng 4311), `pnpm dev` ở thư mục gốc mở cả hai |
| `pnpm demo:photos` | Render ảnh demo từ hình vẽ trong `scripts/demo-art/` theo `src/data/products.json` |
| `pnpm share:image` | Vẽ lại ảnh hiện ra khi dán link vào Zalo (`public/brand/chia-se.png`) |
| `pnpm verify` | lint, lint:css, typecheck, check:slop, check:data, knip, unit test |
| `pnpm verify:full` | verify + build + e2e + Lighthouse CI |
| `pnpm check:slop --production` | Thêm luật chỉ bật khi lên production (trường bắt buộc, đủ 5 khối trang chủ) |
| `pnpm check:data --production` | Đủ 12 sản phẩm có ảnh, đủ bốn nhóm hàng |

## Dữ liệu và trang quản lý

- Trang quản lý là ứng dụng riêng ở `../admin` (đọc `../admin/AGENTS.md`). Trang khách không có mã đăng nhập, bán hàng, ghi dữ liệu.
- `package.json` mục `exports` là danh sách file `apps/admin` được dùng lại (schema, vài component `ui/`, globals.css, font, `server/db`). File trong danh sách này import tương đối, không dùng `@/`. Đổi chúng thì chạy verify của cả hai ứng dụng.
- Thêm file dữ liệu mới thì khai đủ ở `src/lib/server/{store,db}.ts`, `next.config.ts` (bản mẫu cho e2e trong `tests/fixtures/`) và `scripts/validate-data.ts`.
- Bản thường: dữ liệu là `src/data/*.json`, ảnh trong `public/`; trang quản lý khi dev ghi thẳng vào đó, lên web bằng commit và push.
- Chế độ máy chủ (`CATALOGUE_SERVER=1`, Docker, xem `../../docs/DEPLOY.md`): dữ liệu trong PostgreSQL, `src/lib/server/store.ts` cứ 2 giây hỏi database một lần để nhận bản mới. Mã chỉ dành cho chế độ này nằm trong `src/lib/server/`; không import nó vào component client.
- Dữ kiện sửa được của xưởng (`site.phone`, `site.district`, số Zalo) không dùng ở cấp module và không dùng trong component client: đọc trong hàm của component server rồi truyền props.
- `src/data/DEMO.md` còn nghĩa là dữ liệu và ảnh đang là demo; xoá khi đã thay hàng thật.

## Hàng rào tự kiểm

Mỗi luật chặn có một file sai mẫu trong `tests/slop-fixtures/` (`eslint/`, `stylelint/`, `check-slop/`).
`tests/unit/*-rules.test.ts` chạy luật trên từng file mẫu và đòi luật đó phải bắt được.
Thêm hoặc sửa luật thì thêm file mẫu tương ứng.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
