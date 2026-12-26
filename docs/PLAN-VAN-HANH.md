# Plan triển khai: đưa khu bán hàng Thiện Hiền vào dùng thật

Cập nhật: 19/12/2026, bản 1. Viết cho agent (Claude Code) chạy từ V0 đến V6 và cho người duyệt ở các cổng. `docs/PLAN.md` (catalogue công khai) giữ nguyên; file này là phần tiếp theo cho khu `/admin` bán hàng.

**Đọc trước (25/12/2026):** plan viết khi khu quản lý còn nằm trong `apps/catalogue`. Nay nó là ứng dụng riêng `apps/admin` trên tên miền `quanly.<tên miền>`, nên:

- Đường dẫn `/admin/...` trong plan thành `/...` (ví dụ `/admin/khach-hang` là `/khach-hang`).
- File `src/app/admin/...` thành `apps/admin/src/app/(quan-ly)/...`, `_actions/` thành `apps/admin/src/actions/`; các file `src/lib/admin`, `src/lib/sales`, `src/lib/server` của phần quản lý cũng ở `apps/admin`.
- Luật cho phần quản lý: `apps/admin/AGENTS.md`. DEVIATIONS đánh số tiếp từ 152.

## Đã làm (cập nhật 26/12/2026)

Đợt CRM làm trước một phần plan, trên nhánh `thieenjoxpro/crm-admin-requirements-review`. Khi đọc các mốc bên dưới thì trừ ra những việc này:

| Mốc | Đã xong | Còn lại |
|---|---|---|
| V0 | Migration, test, ghi chú triển khai (mục 1 đến 7) | không (mục 8: ô tìm mất chữ gõ đúng lúc trang chuyển cảnh, đã sửa) |
| V1.1 | Sổ kho `stock_moves`, phiếu nhập (xưởng làm ra hoặc mua về, có giá nhập và nơi nhập, huỷ được), đếm lại, lịch sử, thêm mức tồn tối thiểu | không |
| V1.2 | Nợ cũ từ sổ tay ở mọi chỗ tính nợ | không |
| V1.3 | Người làm trên khoản thu, huỷ đơn, phát sinh kho, hoá đơn, ghi chú, và nhật ký `/nhat-ky` (DEVIATIONS 153) | không |
| V2 | Trang `/tai-khoan`, đổi mật khẩu, tắt tài khoản, `ADMIN_RESET`, nút hiện mật khẩu, phiên 90 ngày tự gia hạn, chặn dò mật khẩu theo tên và theo địa chỉ mạng (DEVIATIONS 152, 200, 201) | Tên hiển thị |
| V3 | Stack Docker chạy thật với PostgreSQL, workflow `docker.yml`, `/api/health`, giới hạn log, header, Chromium tự tắt, sao lưu và khôi phục (DEVIATIONS 155, 156) | Giới hạn RAM; `SITE_LOCK`; chép bản sao lưu ra ngoài VPS; đo trên VPS 2 GB |
| V4.0 | Chủ dự án giao tự đặt quy chuẩn: DEVIATIONS 146, 147 | Có mẫu thật thì đối chiếu lại cột trước khi nhập |
| V4.1 | Nhập từ Excel: mặt hàng ở `/san-pham/nhap`, khách kèm nợ cũ ở `/khach-hang/nhap`, tồn đầu kỳ ở `/kho/dau-ky` (DEVIATIONS 202 đến 205) | không |
| V6 | `/chi-tieu`, `/tong-ket`, Excel chi tiêu và tổng kết (DEVIATIONS 154, 196) | không |
| Ngoài plan | Hồ sơ khách đầy đủ, công nợ theo tuổi nợ, ghi chú và hẹn trả, theo dõi hoá đơn và file PDF, bật tắt sản phẩm lên web, Tổng quan; màn bán hàng kiểu quầy (DEVIATIONS 176 đến 183); hai cỡ chữ (184 đến 187); trang trưng bày, bảng mẫu in, phóng to ảnh (188 đến 193); sổ tiền và đếm két, dán tin Zalo, copy báo giá, tìm nhanh (194 đến 199); thêm hàng chưa có ngay lúc bán (DEVIATIONS 206 đến 210); hỏi nhập kho sau khi bán (211) | không |

Tên thật trong code khác bản nháp ở V1: migration là `002-crm`; loại phát sinh là `dau-ky`, `xuong-lam`, `mua-ve`, `huy-nhap`, `ban`, `huy-don`, `dem-kho`.

## 0. Cách agent làm việc với plan này

1. Làm tuần tự V0 → V6. Không sang mốc sau khi `pnpm verify` của mốc hiện tại chưa xanh và tiêu chí "Xong khi" chưa đạt.
2. Mỗi mốc một nhánh (`v0-migration`, `v1-so-sach`, ...) và một PR vào `main`. Commit nhỏ theo task.
3. Không thêm thư viện. Cần thêm thì ghi `apps/catalogue/docs/DEVIATIONS.md` (đánh số tiếp từ 152) kèm lý do rồi mới thêm.
4. Giữ luật sẵn có của repo: `apps/catalogue/AGENTS.md`, file không quá 150 dòng (ESLint `max-lines`), token đóng, không emoji, nhãn nút bắt đầu bằng động từ trong `rules/button-verbs.json`. `orders.ts` đang 141 dòng, `db.ts` 124 dòng: việc mới đặt vào module mới, không nhồi thêm vào hai file này.
5. Task ghi **(người)** là việc chủ dự án tự làm (VPS, DNS, quét QR, nhập liệu, máy in). Agent dừng và báo khi tới task đó, không làm thay, không bịa dữ liệu.
6. Mọi màn mới theo đúng kiểu màn bán hàng hiện có, xem được ở cả cỡ chữ thường và chữ lớn (`apps/admin/design/README.md`), vùng chạm từ 44px, màu `danger` chỉ cho nợ, huỷ, lỗi, hết hàng.
7. Máy dev (Windows) không có Docker. Mọi thứ về image và compose chỉ kiểm được trên GitHub Actions hoặc VPS.

## 1. Hiện trạng (đọc từ code ngày 19/12/2026)

- Một app duy nhất `apps/catalogue` (Next.js 16), chế độ máy chủ `CATALOGUE_SERVER=1`, PostgreSQL 17 (dev và test dùng PGlite), SQL viết tay. Không có NestJS, Prisma, app quản lý riêng.
- Đã có: `/admin/ban-hang`, `/admin/don-hang`, `/admin/khach-hang`, `/admin/kho`, phiếu A5 `/phieu/[id]` (PDF, PNG bằng Chromium, VietQR), xuất Excel, đăng nhập `/dang-nhap`.
- Bảng: `content` (sản phẩm, danh mục, chính sách, thông tin xưởng, mỗi bộ một dòng jsonb), `admin_users`, `admin_sessions`, `customers`, `stock`, `orders`, `order_items`, `payments`.
- Lỗ hổng mà plan này lấp:

| # | Lỗ hổng | Ở đâu | Mốc |
|---|---|---|---|
| 1 | Schema chỉ là `CREATE TABLE IF NOT EXISTS`, không sửa được bảng đã có dữ liệu | `src/lib/server/db.ts` `prepare()` | V0 |
| 2 | Tồn kho là số cứng, đặt tay, không có lịch sử, không có phiếu nhập | bảng `stock`, `stock.ts`, `orders.ts` | V1 |
| 3 | Không có chỗ ghi nợ đầu kỳ | `customers.ts` `debtOf`, `listCustomers`; `ledger.ts` | V1 |
| 4 | Chỉ đơn có `created_by`; thu nợ, huỷ đơn, sửa tồn không biết ai làm | `payments`, `cancelOrder`, `setStock` | V1 |
| 5 | Một tài khoản, không đổi mật khẩu trong app; đặt lại bằng `DELETE FROM admin_users` (xoá mọi tài khoản) | `session.ts`, `docs/DEPLOY.md` | V2 |
| 6 | Docker image và compose chưa build, chưa chạy lần nào | `Dockerfile`, `docker-compose.yml` | V3 |
| 7 | Chromium mở rồi không bao giờ tắt | `sales/render.ts` | V3 |
| 8 | Backup là hai lệnh gõ tay, không lịch, không bản ngoài máy, chưa thử khôi phục | `docs/DEPLOY.md` | V3 |
| 9 | Database mới tự nạp 24 mẫu demo từ `src/data/*.json`; `DEMO.md` còn đó nên bước "Luật production" của CI sẽ đỏ | `db.ts` `SEED`, `scripts/validate-data.ts` | V4 |
| 10 | CI trên `main` đang đỏ: e2e "tìm không dấu theo mã" (`tests/e2e/catalogue.spec.ts:36`) rớt ở `toHaveURL`, cả lần chạy lại | `tests/e2e/catalogue.spec.ts` | V0 |
| 11 | Chưa có chi tiêu, tổng kết tháng | chưa có | V6 |

## 2. Phạm vi và quyết định

**Có:** migration, sổ kho, nợ đầu kỳ, nhật ký, nhiều tài khoản, deploy VPS, backup, master data, nhập dữ liệu thật, chạy song song, chi tiêu, tổng kết tháng.

**Không làm:** hoá đơn điện tử (xưởng tiếp tục xuất PDF ở nơi đang dùng), phân vai trò, sửa đơn đã lưu, trả hàng một phần, CRM Zalo, app mobile, nhân sự, lương, kế toán.

Quyết định đã chốt, giữ nguyên: nợ tính từ lịch sử; bán vượt tồn chỉ cảnh báo; giá gợi ý là giá lần trước của khách (DEVIATIONS 110); khách vãng lai phải trả đủ (124); máy chủ tự tính tổng.

Quyết định mới của plan này:

| Việc | Chọn | Vì sao | Phương án bỏ |
|---|---|---|---|
| Thứ tự | Sửa schema (V0 đến V2) trước, deploy (V3), rồi mới nhập dữ liệu thật (V4) | Chưa có database thật nào, đổi bảng lúc này không tốn gì | Deploy trước: phải migrate dữ liệu thật ngay lần đầu |
| Tồn kho | Bảng phát sinh `stock_moves` là sự thật; tồn = tổng phát sinh | Đúng quyết định "tính từ lịch sử"; lệch thì truy được | Giữ số cứng: ít việc, nhưng nhập hàng phải cộng nhẩm |
| Nợ đầu kỳ | Hai cột trên `customers`: `opening_debt`, `opening_at` | Không làm sai doanh thu tháng đầu | "Đơn nợ cũ" với mã hàng giả |
| Quyền | Một loại quyền, mỗi người một tài khoản, có nhật ký | Chỉ người nhà dùng | Hai vai chủ, nhân viên |
| Build image | GitHub Actions build, đẩy GHCR, VPS chỉ kéo | `next build` cộng cài Chromium dễ hết RAM máy 2 GB | Build trên VPS có swap |
| Tên miền | Một tên miền, `/admin` công khai có đăng nhập | Ba mẹ không vướng VPN | Tên miền phụ riêng cho admin (để sau) |
| Dựng thử | V3 chạy trên tên miền phụ thử (`thu.<tên miền>`), cả site có mật khẩu Caddy và `noindex`; tên miền chính chỉ trỏ về sau V4.3 | Database lúc đó còn 24 mẫu demo với giá giả dưới tên và số điện thoại thật của xưởng | Dựng thẳng tên miền chính |

## 3. Thứ tự mốc

| Mốc | Tên | Ai | Phụ thuộc |
|---|---|---|---|
| V0 | Migration | agent | không |
| V1 | Sổ kho, nợ đầu kỳ, nhật ký | agent | V0 |
| V2 | Tài khoản | agent | V1 |
| V3 | Deploy và backup | agent + người | V2 |
| V4 | Master data và dữ liệu thật | người + agent | V3, mẫu master data |
| V5 | Chạy song song 4 tuần | người | V4 |
| V6 | Chi tiêu, tổng kết tháng | agent | V1 (làm được song song với V3 đến V5) |

Việc người có thể làm ngay, không chờ agent: thuê VPS và tên miền (V3.0), gửi mẫu master data (V4.0), kiểm máy in ở xưởng.

## V0. Migration

Mục tiêu: sửa được bảng khi đã có dữ liệu, chạy như nhau trên pg và PGlite.

1. Tạo `src/lib/server/migrations/` gồm `index.ts` (danh sách có thứ tự `{ id: "001-khoi-tao", sql: string }`) và `run.ts`.
2. `run.ts`: tạo bảng `schema_migrations (id text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`; với mỗi migration chưa có trong bảng, chạy trong một transaction rồi ghi id. Trên pg lấy `pg_advisory_xact_lock` trước khi chạy; PGlite bỏ qua khoá.
3. `001-khoi-tao`: đúng nội dung `SCHEMA` và `SALES_SCHEMA` hiện tại (giữ `IF NOT EXISTS`, nên database dev cũ trong `.data/pg` vẫn chạy được).
4. `prepare()` trong `db.ts` gọi `runMigrations(db)` thay cho vòng lặp tách dấu chấm phẩy; phần seed và tài khoản đầu giữ nguyên. Giữ quy ước "một lệnh một chuỗi, không chấm phẩy trong thân lệnh".
5. Xoá `sales/schema.ts` sau khi chép sang `001`.
6. Test `tests/unit/migrations.test.ts` (PGlite trong bộ nhớ): database trống chạy đủ; chạy lần hai không làm gì; migration lỗi thì rollback và không ghi id; thêm một migration thử `ALTER TABLE` lên database đã có dòng dữ liệu thì dữ liệu còn nguyên.
7. Ghi vào `docs/DEPLOY.md`: migration tự chạy lúc khởi động; luật "không sửa migration đã merge, chỉ thêm file mới".
8. Sửa e2e đang đỏ trên `main` (bảng mục 1, dòng 10): tái hiện bằng `pnpm test:e2e` trên bản fixture, tìm nguyên nhân thật (không tăng timeout, không thêm retry để che), sửa. Các mốc sau cần CI xanh để tin được.

Xong khi: `pnpm verify` và `pnpm test:e2e:sales` xanh; database dev cũ khởi động không lỗi; job `verify` trên GitHub Actions xanh ba lần chạy liền.

## V1. Sổ kho, nợ đầu kỳ, nhật ký

Một migration `002-so-sach` cho cả ba phần.

### V1.1 Sổ kho

```sql
CREATE TABLE stock_moves (
  id serial PRIMARY KEY,
  sku text NOT NULL,
  quantity numeric(14, 3) NOT NULL,          -- dương là vào kho, âm là ra
  kind text NOT NULL CHECK (kind IN ('dau-ky', 'nhap', 'ban', 'huy', 'kiem-ke')),
  order_id integer REFERENCES orders(id),
  note text,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now()
)
CREATE INDEX stock_moves_sku ON stock_moves (sku, created_at)
INSERT INTO stock_moves (sku, quantity, kind, note) SELECT sku, quantity, 'dau-ky', 'Chuyển từ số tồn cũ' FROM stock WHERE quantity <> 0
DROP TABLE stock
```

1. Module mới `src/lib/server/sales/stock-moves.ts`: `addMove(q, move)`, `receive(sku, quantity, note, user)`, `countTo(sku, counted, user)` (đọc tồn hiện tại trong transaction, ghi phát sinh `kiem-ke` bằng phần chênh; chênh 0 thì không ghi), `movesOf(sku, limit)`.
2. `stock.ts`: `stockMap()` đổi thành `SELECT sku, sum(quantity)::float8 FROM stock_moves GROUP BY sku`; bỏ `setStock`.
3. `orders.ts` `createOrder`: thay lệnh upsert `stock` bằng `addMove` kind `ban`, số âm, kèm `order_id`, `created_by`. `cancelOrder`: thay `UPDATE stock` bằng một `INSERT ... SELECT` từ `order_items` kind `huy`, số dương; nhận thêm tham số `user`. Nếu file vượt 150 dòng thì tách `cancelOrder` sang `order-cancel.ts`.
4. `/admin/kho`: mỗi dòng có hai việc thay cho ô "sửa số tồn":
   - "Nhập hàng": ô số lượng, ô ghi chú, nút "Nhập kho" (cộng thêm).
   - "Đếm lại kho": ô số đếm được, nút "Lưu số đếm" (ghi phần chênh).
   - Link "Xem lịch sử" mở `/admin/kho/[sku]`: bảng ngày, việc, số lượng, tồn sau, người làm, phiếu liên quan.
5. `saveStockAction` tách thành `receiveStockAction` và `countStockAction`; thêm động từ "nhập", "đếm" vào `button-verbs.json` nếu chưa có.
6. Test: sửa `sales-db.test.ts` theo bảng mới; thêm ca bán rồi huỷ thì tồn về như cũ và có đủ hai phát sinh; `countTo` ghi đúng phần chênh; migration chuyển số tồn cũ thành `dau-ky`. E2E: nhập 10, bán 3, tồn hiện 7, lịch sử có hai dòng.

### V1.2 Nợ đầu kỳ

```sql
ALTER TABLE customers ADD COLUMN opening_debt bigint NOT NULL DEFAULT 0
ALTER TABLE customers ADD COLUMN opening_at timestamptz
```

1. Thêm vào `sql.ts` một mảnh dùng chung cho nợ đầu kỳ và dùng nó ở cả ba chỗ đang tính nợ: `debtOf` (cộng `opening_debt` khi không có `before`, hoặc khi `opening_at < before`), `listCustomers` (cộng thẳng), `ledger` (dòng đầu "Nợ cũ chuyển sổ" ngày `opening_at`, vào cột phát sinh nợ). Kiểm `excel.ts` và `order-list.ts`: chỗ nào in số nợ thì phải đi qua ba hàm trên, không tự tính.
2. Form khách ở `/admin/khach-hang/[id]`: ô "Nợ cũ chuyển từ sổ tay" và ô ngày chốt. Luôn sửa được (giai đoạn chạy song song V5 tồn tại để tìm ra số nhập sai); mỗi lần sửa ghi nhật ký `khach.no-dau-ky` kèm số trước và sau. Có số khác 0 thì bắt buộc có ngày: kiểm ở form và thêm `CHECK (opening_debt = 0 OR opening_at IS NOT NULL)`. Khách vãng lai không có ô này.
3. Phiếu: `debtBefore` đã đi qua `debtOf` nên tự đúng; thêm test khẳng định.
4. Test: nợ = nợ đầu kỳ + đơn − trả; sổ nợ có dòng đầu và số dư luỹ kế đúng; đơn có `created_at` trước `opening_at` không cộng nợ đầu kỳ vào "nợ cũ" của phiếu; Excel sổ nợ có dòng đầu kỳ.

### V1.3 Nhật ký

```sql
CREATE TABLE audit_log (
  id serial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  username text NOT NULL,
  action text NOT NULL,
  target text,
  detail jsonb
)
CREATE INDEX audit_log_at ON audit_log (at DESC)
ALTER TABLE payments ADD COLUMN created_by text
ALTER TABLE orders ADD COLUMN cancelled_by text
```

1. `src/lib/server/audit.ts`: `logAction(q, { username, action, target, detail })`, gọi trong cùng transaction với việc ghi khi có transaction. Khi không có database (`pnpm dev` thường, `/admin` ghi file JSON) thì hàm không làm gì.
2. Ghi ở các action: `don.tao`, `don.huy`, `no.thu`, `kho.nhap`, `kho.kiem-ke`, `khach.sua` (kèm giá trị trước, sau), `san-pham.sua` (chỉ khi đổi `priceFrom`, `unit`, `name`), `xuong.sua`, `dang-nhap`, `dang-nhap.sai`, `tai-khoan.*` (V2). Không ghi mật khẩu hay token vào `detail`.
3. `addPayment` và `cancelOrder` nhận `user`, ghi `created_by`, `cancelled_by`. Trang đơn hiện "Huỷ bởi ... lúc ...".
4. Trang `/admin/nhat-ky`: 100 dòng mới nhất, lọc theo người và theo việc, nút "Hiện thêm". Chỉ đọc.
5. Test: mỗi action ở mục 2 sinh đúng một dòng; action lỗi (validate fail) không sinh dòng nào.

Xong khi (cả V1): `pnpm verify`, `pnpm test:e2e:sales` xanh; trên database dev cũ, số tồn và số nợ trước và sau migration bằng nhau (test kiểm bằng dữ liệu mẫu).

## V2. Tài khoản

Migration `003-tai-khoan`:

```sql
ALTER TABLE admin_users ADD COLUMN display_name text
ALTER TABLE admin_users ADD COLUMN disabled_at timestamptz
```

1. `src/lib/server/users.ts`: `listUsers`, `createUser`, `setPassword(userId, password)` (xoá mọi phiên của người đó, trừ phiên đang dùng khi tự đổi), `disableUser` (xoá phiên; không cho khoá tài khoản cuối cùng còn mở, không cho tự khoá mình).
2. `checkLogin` từ chối tài khoản có `disabled_at`; `currentAdmin` cũng lọc `disabled_at IS NULL`.
3. Trang `/admin/tai-khoan`: danh sách, form "Tạo tài khoản" (tên đăng nhập, tên hiện, mật khẩu), nút "Đặt lại mật khẩu", "Khoá tài khoản". Khối "Đổi mật khẩu của tôi" cần mật khẩu cũ. Mật khẩu tối thiểu 8 ký tự; không ép ký tự đặc biệt.
4. Phiên trượt: cookie sống cố định 400 ngày; hạn thật nằm ở `admin_sessions.expires_at`, đặt 90 ngày lúc đăng nhập. `currentAdmin` thấy hạn còn dưới 60 ngày thì `UPDATE` lên 90 ngày kể từ lúc đó (chỉ ghi database, không đụng cookie, nên chạy được trong lúc render). Ai dùng đều đặn thì không bao giờ bị đăng xuất; bỏ 90 ngày thì phải đăng nhập lại.
5. Chặn dò mật khẩu: giữ khoá theo tên, thêm khoá theo IP (đọc `x-forwarded-for` do Caddy đặt): 20 lần sai trong 10 phút.
6. Ô mật khẩu ở `/dang-nhap` có nút "Hiện mật khẩu"; `autocomplete="username"` và `current-password` để trình duyệt nhớ.
7. `created_by` và nhật ký tiếp tục lưu `username`; chỗ hiển thị dùng `display_name` nếu có.
8. `docs/DEPLOY.md`: thay mục "Đổi mật khẩu quản trị". Lối thoát khi mất hết mật khẩu đi qua biến môi trường (image standalone không chứa `scripts/` nên không dùng script): đặt `ADMIN_RESET=<tên>:<mật khẩu mới>` trong `.env`, khởi động lại `web`; `prepare()` đặt lại mật khẩu cho đúng tài khoản đó, mở khoá nếu đang khoá, xoá phiên của nó, ghi nhật ký `tai-khoan.dat-lai-env`. Xong thì xoá biến và khởi động lại. Bỏ lệnh `DELETE FROM admin_users`.
9. Test: tài khoản khoá không đăng nhập được và phiên cũ chết; đổi mật khẩu làm chết phiên khác; không khoá được tài khoản cuối. E2E: tạo tài khoản thứ hai, đăng nhập bằng nó, tạo đơn, đơn ghi đúng người bán.

Xong khi: `pnpm verify`, `pnpm test:e2e:sales` xanh; không còn hướng dẫn nào bảo chạy SQL tay để đổi mật khẩu.

## V3. Deploy và backup

### V3.0 Việc của người (làm trước, song song với V0 đến V2)

- Thuê VPS 2 GB RAM, Ubuntu LTS, vị trí gần Việt Nam. Mua tên miền; trỏ bản ghi A của tên miền phụ thử `thu.<tên miền>` về IP. Tên miền chính chưa trỏ.
- Tạo kho lưu backup ngoài VPS (Cloudflare R2 hoặc Backblaze B2), lấy khoá chỉ ghi và đọc được một bucket, không có quyền xoá. Đặt luật vòng đời ngay trên bucket: thư mục `ngay/` tự xoá sau 14 ngày, `thang/` sau 180 ngày.
- Tạo một kiểm tra trên dịch vụ báo "không thấy tín hiệu" (ví dụ healthchecks.io) cho backup và một kiểm tra uptime cho trang chủ.
- Quyết định repo để public hay chuyển private (xem mục 4, dòng "Repo").

### V3.1 Image build trên CI

1. `.github/workflows/image.yml`: chạy khi push `main` và khi bấm tay. Build `Dockerfile` với build-arg `NEXT_PUBLIC_SITE_URL` lấy từ biến repo `SITE_URL`, đẩy lên `ghcr.io/<chủ repo>/thienhien-web` với tag `sha-<commit>` và `latest`.
2. Trong cùng workflow, trước khi đẩy: job "thử khói" dựng `docker compose` với image vừa build (`SITE_DOMAIN=localhost`), chờ `web` khoẻ, rồi:
   - `GET /` trả 200;
   - đăng nhập bằng tài khoản thử, tạo một đơn bằng kịch bản Playwright ngắn, tải `receipt.pdf`, kiểm file bắt đầu bằng `%PDF` và lớn hơn 10 KB. Kịch bản có config riêng `playwright.smoke.config.ts`: không có `webServer`, `baseURL` là `https://localhost` đi qua Caddy, `ignoreHTTPSErrors: true` (cookie đăng nhập có cờ `Secure` nên không đi thẳng cổng 3000 bằng http được);
   - `docker stats --no-stream` in RAM từng container vào log.
   Đây là lần đầu image này chạy thật: lỗi thiếu thư viện Chromium, sai quyền thư mục, sai đường dẫn standalone sẽ lộ ở đây. Sửa tới khi xanh.
3. Tách bước "Luật production" khỏi `ci.yml` thành job riêng không chặn job image, vì nó đỏ cho tới V4.
4. `docker-compose.yml`:
   - `web` thêm `image: ${WEB_IMAGE:-thienhien-web:local}`, giữ `build:` để vẫn build tại chỗ được;
   - thêm `healthcheck` cho `web` gọi `/api/health` (route mới, trả 200 khi `SELECT 1` chạy được). Image `node:24-slim` không có curl, wget: viết lệnh kiểm bằng `node -e "fetch(...)"`;
   - giới hạn bộ nhớ: `db` 384m, `web` 1024m, `caddy` 128m; `web` thêm `shm_size: 256m`; `db` thêm `command: postgres -c shared_buffers=96MB -c max_connections=20`;
   - `logging` giới hạn 10m × 3 file cho mọi dịch vụ.
5. Sau lần đẩy image đầu tiên, kiểm gói trên GHCR đang công khai hay riêng tư. Riêng tư thì VPS cần `docker login ghcr.io` bằng token chỉ đọc gói; ghi cách làm vào DEPLOY.md.
6. `Caddyfile`: thêm khối `basic_auth` bật bằng biến `SITE_LOCK` (tên và mật khẩu băm trong `.env`) cùng `X-Robots-Tag: noindex` cho mọi đường dẫn khi biến này có; dùng cho giai đoạn dựng thử. Thêm header `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, và `X-Robots-Tag: noindex` cho `/admin*`, `/dang-nhap*`, `/phieu*`, `/api/*`.

### V3.2 Chromium tự tắt

Trong `sales/render.ts`: sau mỗi lần chụp xong, nếu không còn yêu cầu nào đang chạy thì hẹn 5 phút; hết hẹn mà vẫn rảnh thì `browser.close()` và xoá `__thBrowser`. Yêu cầu mới huỷ hẹn. Test đơn vị bằng trình duyệt giả và đồng hồ giả; e2e phiếu hiện có vẫn phải xanh.

### V3.3 Backup và khôi phục

1. `scripts/backup.sh` (chạy trên VPS bằng cron của máy chủ, 02:30 giờ Việt Nam; máy chủ thường chạy giờ UTC nên dòng cron ghi `CRON_TZ=Asia/Ho_Chi_Minh`):
   - `docker compose exec -T db pg_dump -U thienhien -Fc thienhien` ra file tạm;
   - `tar` volume `uploads`;
   - mã hoá cả hai bằng `age` với khoá công khai trong `.env` (`BACKUP_AGE_RECIPIENT`); khoá bí mật chỉ nằm trong trình quản lý mật khẩu của chủ dự án, không nằm trên VPS;
   - đẩy lên bucket bằng `rclone`: mọi đêm vào `ngay/`, ngày 1 hằng tháng thêm một bản vào `thang/`. Script không xoá gì; bản cũ do luật vòng đời của bucket dọn (V3.0), nên khoá trên VPS bị lộ cũng không xoá được backup;
   - xong thì gọi URL báo sống (`BACKUP_PING_URL`); lỗi ở bước nào thì thoát khác 0 và không gọi.
2. `scripts/restore.sh <file>`: giải mã, `pg_restore --clean --if-exists` vào database đích, giải nén ảnh. Từ chối chạy khi đích là compose đang phục vụ, trừ khi có cờ `--vao-may-nay`.
3. `scripts/make-env.mjs` và `.env.example`: thêm `WEB_IMAGE`, `BACKUP_AGE_RECIPIENT`, `BACKUP_PING_URL`, cấu hình rclone.
4. `docs/DEPLOY.md` viết lại thành sổ tay vận hành: dựng lần đầu, cập nhật (`docker compose pull && docker compose up -d`), quay lại bản trước (đổi `WEB_IMAGE` về tag `sha-` cũ), backup, khôi phục, xem log, đặt lại mật khẩu, việc cần làm khi VPS chết hẳn (dựng VPS mới từ backup).

### V3.4 Dựng VPS (người, agent soạn sẵn lệnh trong DEPLOY.md)

1. Bảo vệ máy: người dùng thường có sudo, SSH chỉ bằng khoá, tắt đăng nhập root và mật khẩu, `ufw` mở 22, 80, 443, bật `unattended-upgrades`, thêm 2 GB swap, `vm.swappiness=10`.
2. Cài Docker, `age`, `rclone`. Clone repo (chỉ cần `docker-compose.yml`, `Caddyfile`, `scripts/`).
3. `node scripts/make-env.mjs thu.<tên miền>` hoặc điền tay, bật `SITE_LOCK`; `chmod 600 .env`; chép `.env` vào trình quản lý mật khẩu.
4. `docker compose pull && docker compose up -d`. Lúc này database còn dữ liệu demo: chấp nhận, vì site đang khoá sau mật khẩu Caddy và V4 sẽ dựng lại database sạch.
5. Đặt cron backup, chạy tay một lần, thấy file trên bucket và tín hiệu báo sống.
6. Diễn tập khôi phục: tải bản backup về một máy khác (hoặc một thư mục compose thứ hai trên VPS với cổng khác), chạy `restore.sh`, đăng nhập, so số khách, số đơn, tổng nợ với bản gốc.

Xong khi:
- workflow image xanh, có log RAM;
- từ điện thoại 4G: vào `https://thu.<tên miền>/dang-nhap` (qua lớp mật khẩu Caddy), tạo đơn thử, tải PDF và ảnh phiếu, in thử;
- `docker stats` lúc đang chụp phiếu: tổng dưới 1,6 GB; 10 phút sau Chromium đã tắt;
- diễn tập khôi phục khớp số;
- tắt cron một đêm thì sáng hôm sau có cảnh báo.

## V4. Master data và dữ liệu thật

### V4.0 Cổng: mẫu master data (người)

Chủ dự án gửi mẫu master data (file hoặc mô tả cột). Agent so với `ProductSchema` (`src/lib/schema.ts`) và báo các điểm sau trước khi viết code:

| Điểm kiểm | Hiện tại | Nếu master data không khớp |
|---|---|---|
| Dạng mã | `^TH-[A-Z]{2}\d{2,3}$` | Nới regex theo quy chuẩn mới; mã là khoá nối `stock_moves.sku`, `order_items.sku` nên phải chốt trước khi có đơn thật |
| Đơn vị | 5 giá trị: cái, bộ, tấm, mét, kg | Thêm giá trị vào enum; tôn bán theo đơn vị ghi trong master data |
| Trường catalogue | `summary` từ 20 ký tự, ít nhất 2 `specs`, `slug`, `mainSpec` bắt buộc | Mặt hàng chỉ để bán, chưa lên web: cho phép thiếu các trường này khi `images` rỗng |
| Giá | một `priceFrom` vừa là giá hiện trên web vừa là giá bảng ở màn bán | Nếu có giá sỉ, giá lẻ riêng: thêm trường, không dùng chung |
| Nhóm hàng | `categorySlug` trỏ vào 4 nhóm | Nhóm mới thì thêm danh mục trước |
| Khách hàng | bảng `customers` | Nếu master data có cả danh sách khách: nhập cùng đợt |

Mặc định khi mẫu khớp được: master data là một file Excel, nhập vào dữ liệu sản phẩm hiện có (vẫn một dòng jsonb trong `content`). Chỉ tách sản phẩm ra bảng riêng khi mẫu không biểu diễn được bằng `ProductSchema` đã nới; khi đó dừng lại, viết đề xuất vào DEVIATIONS và hỏi.

Luật thêm ngay ở mốc này dù mẫu thế nào: form sản phẩm không cho đổi `sku` của mặt hàng đã có phát sinh kho hoặc dòng đơn.

### V4.1 Công cụ nhập (agent)

1. `/admin/nhap-du-lieu`: tải file Excel (dùng `exceljs` sẵn có), ba loại: mặt hàng, khách hàng kèm nợ đầu kỳ, tồn đầu kỳ. Mỗi loại có nút "Tải file mẫu".
2. Hai bước: "Kiểm file" hiện bảng xem trước, dòng lỗi ghi rõ lý do ngay tại dòng, đếm số dòng thêm mới, cập nhật, bỏ qua; "Nhập N dòng" chỉ bật khi không còn lỗi. Ghi trong một transaction, ghi nhật ký `nhap.<loại>`.
3. Nhập lại cùng file không tạo trùng: mặt hàng khớp theo `sku`, khách khớp theo tên + số điện thoại, tồn đầu kỳ chỉ nhận mã chưa có phát sinh nào.
4. Test: file đúng, file có dòng lỗi (không ghi gì), nhập hai lần (không trùng).

### V4.2 Bỏ dữ liệu demo (agent)

1. Trước hết cho test một nguồn dữ liệu riêng, vì hiện e2e bán hàng (`playwright.sales.config.ts`) và job thử khói của V3.1 đều bán các mẫu demo nạp từ `src/data`: thêm biến `CATALOGUE_SEED_DIR` để `db.ts` nạp bộ khởi tạo từ thư mục khác, hai config trên trỏ nó vào `tests/fixtures`. `sales-db.test.ts` đã dùng fixture, không đổi. Chạy lại cả hai bộ, xanh rồi mới làm bước 2.
2. Thay `src/data/products.json`, `categories.json`, `policies.json` bằng bộ khởi tạo tối thiểu (4 nhóm hàng, không sản phẩm), xoá `DEMO.md` và ảnh demo trong `public/`. Dữ liệu thật không vào repo, chỉ vào database qua `/admin`. Kiểm lại những thứ đang dựa vào dữ liệu demo: bản build thường (`pnpm build`), `pnpm lhci` (đo trang chủ), `check:slop`, `knip`.
3. Vì thế bản tĩnh trên Vercel không còn hàng: tắt project Vercel hoặc để nó chỉ làm bản xem trước PR với `CATALOGUE_FIXTURES=1`. Ghi DEVIATIONS.
4. `check:data --production` hiện đòi ít nhất 12 sản phẩm có ảnh trong file JSON; đổi thành kiểm trên database đang chạy qua một lệnh riêng `pnpm check:live` (gọi `/api/health?chi-tiet=1` có đăng nhập), bỏ điều kiện này khỏi CI. Job "Luật production" phải xanh sau bước này.
5. Trang công khai khi chưa có sản phẩm nào: kiểm không vỡ bố cục (đã có luật "danh mục rỗng thì ẩn").

### V4.3 Nhập thật (người, agent hỗ trợ sửa lỗi file)

1. Trên VPS: dừng `web`, xoá volume `pgdata` (database demo của V3), khởi động lại để có database sạch từ bộ khởi tạo tối thiểu. Tạo tài khoản cho ba, mẹ, chủ dự án.
2. Điền `/admin/xuong`: thông tin xưởng, ngân hàng. **Quét mã VietQR trên một phiếu thử bằng app ngân hàng thật**, thấy đúng tên chủ tài khoản, đúng số tiền, đúng nội dung. Chưa qua bước này thì không in phiếu cho khách.
3. Nhập mặt hàng từ master data; chụp và tải ảnh cho mặt hàng lên web.
4. Chọn ngày chốt sổ (cuối một ngày làm việc). Nhập khách và nợ đầu kỳ theo sổ tay tại ngày đó. Đếm kho, nhập tồn đầu kỳ.
5. Kiểm máy in ở xưởng: in A5 thật, hoặc A4 chọn "Vừa trang".
6. Chuyển sang tên miền chính: trỏ bản ghi A, đổi `SITE_DOMAIN`, tắt `SITE_LOCK`, đổi biến repo `SITE_URL` rồi build lại image (địa chỉ site ghi cứng vào bản build), `docker compose pull && docker compose up -d`. Gửi sitemap lên Google Search Console.

Xong khi:
- tổng nợ ở `/admin/khach-hang` bằng tổng nợ sổ tay tại ngày chốt (ghi hai con số vào DEVIATIONS);
- không còn mặt hàng, khách, đơn demo nào;
- VietQR quét ra đúng tài khoản;
- chạy backup tay một lần sau khi nhập xong và giữ riêng bản đó ("bản chốt sổ").

## V5. Chạy song song 4 tuần (người)

1. Tuần 0: một buổi 30 phút cho mỗi người, chỉ dạy một luồng: chọn khách, chạm hàng, "Xong, in phiếu". Agent soạn `docs/HUONG-DAN-BAN-HANG.md` một trang A4 chữ to có ảnh chụp màn hình thật, in dán cạnh máy. Gắn biểu tượng trang bán hàng ra màn hình chính của điện thoại, lưu mật khẩu trong trình duyệt.
2. Bốn tuần: mỗi đơn ghi cả sổ tay lẫn app. Tuần đầu chủ dự án tự làm phần huỷ đơn, thu nợ, nhập kho.
3. Mỗi cuối tuần đối chiếu ba số với sổ tay: tổng tiền bán trong tuần, tổng nợ, tồn của 5 mặt hàng bán chạy. Mỗi chỗ lệch ghi một dòng: lệch gì, vì sao (quên nhập, nhập sai, lỗi app), sửa thế nào.
4. Lỗi app phát hiện trong giai đoạn này sửa trên nhánh `v5-sua-loi-*`, có test tái hiện lỗi trước khi sửa.
5. Đo: thời gian từ mở màn bán tới lúc có phiếu của 10 đơn thật.

Xong khi: hai tuần liền không lệch, hoặc mọi chỗ lệch có lý do không phải lỗi app; trung vị thời gian tạo đơn dưới 2 phút; ba mẹ tự tạo đơn không cần gọi. Đạt thì bỏ sổ tay cho phần bán hàng và công nợ.

## V6. Chi tiêu và tổng kết tháng

Làm được ngay sau V1 (cần nợ đầu kỳ và `created_by`), không chặn V3 đến V5. Migration `chi-tieu` (số thứ tự của mọi migration gán lúc merge, theo thứ tự vào `main`):

```sql
CREATE TABLE expenses (
  id serial PRIMARY KEY,
  spent_on date NOT NULL,
  category text NOT NULL,
  amount bigint NOT NULL CHECK (amount > 0),
  note text,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz,
  cancelled_by text
)
CREATE INDEX expenses_spent_on ON expenses (spent_on)
```

1. `/admin/chi-tieu`: form một hàng (ngày mặc định hôm nay theo giờ Việt Nam, nhóm, số tiền, ghi chú), danh sách theo tháng, nút "Huỷ khoản này" (không xoá, không sửa: sai thì huỷ rồi ghi lại). Nhóm chi là danh sách cố định trong `src/lib/sales/expense-categories.ts`: vật tư, điện nước, vận chuyển, sửa máy, khác. Nhóm chọn bằng nút to, không dùng `<select>`.
2. `/admin/tong-ket`: chọn tháng (mặc định tháng này), bốn số:
   - **Tiền bán**: tổng `total` các đơn chưa huỷ có `created_at` trong tháng;
   - **Tiền thu về**: tổng khoản trả còn hiệu lực trong tháng (dùng `LIVE_PAYMENTS`), gồm cả trả ngay và thu nợ;
   - **Tiền chi**: tổng `expenses` chưa huỷ có `spent_on` trong tháng;
   - **Khách còn nợ**: tổng nợ tại cuối tháng (tháng hiện tại thì tới lúc xem), tính bằng `debtOf` theo mốc thời gian, có nợ đầu kỳ.
   Dưới bốn số: "Thu trừ chi" (dòng phụ), 5 khách nợ nhiều nhất, 5 mặt hàng bán nhiều nhất. Không biểu đồ.
3. Ranh giới tháng theo `Asia/Ho_Chi_Minh`: thêm `monthRangeVN(yyyyMm)` vào `src/lib/sales/dates.ts`, trả hai mốc UTC; mọi truy vấn tháng dùng hàm này.
4. Truy vấn nằm ở `src/lib/server/sales/report.ts`; nút "Tải file Excel" cho chi tiêu tháng và cho bảng tổng kết (thêm vào `excel.ts` hoặc file mới nếu vượt 150 dòng).
5. Thêm hai link vào menu `admin/layout.tsx`. Menu đã 8 mục, thêm nhật ký, tài khoản, nhập dữ liệu, chi tiêu, tổng kết là 13: chia thành hai nhóm, hàng trên là việc hằng ngày (Bán hàng, Đơn hàng, Khách hàng, Kho, Chi tiêu, Tổng kết), hàng dưới chữ nhỏ hơn là việc quản trị.
6. Chấp nhận có chủ ý: huỷ một đơn của tháng trước làm đổi "Tiền bán" và "Tiền thu về" của tháng trước (số luôn tính lại từ lịch sử, không chốt sổ tháng). Trang tổng kết ghi một dòng nhỏ khi tháng đang xem có đơn bị huỷ sau khi tháng đó kết thúc.
7. Test: đơn lúc 23:30 ngày cuối tháng giờ Việt Nam thuộc tháng đó (tức 16:30 UTC); đơn huỷ và khoản trả của đơn huỷ không vào số nào; chi đã huỷ không tính; "Khách còn nợ" của tháng trước không đổi khi tháng này có đơn mới. E2E: ghi một khoản chi, thấy ở tổng kết.

Xong khi: `pnpm verify`, `pnpm test:e2e:sales` xanh; sau tháng dùng thật đầu tiên, bốn số khớp với cách tính tay từ sổ.

## 4. Giả định và mặc định khi chưa có trả lời

| Câu hỏi | Mặc định đang dùng | Sửa ở đâu nếu sai |
|---|---|---|
| Master data là gì | Một file Excel mặt hàng, cột theo file mẫu của `/san-pham/nhap` | `src/lib/admin/import-columns.ts` |
| Hoá đơn điện tử | Ngoài phạm vi; xưởng vẫn xuất PDF ở nơi đang dùng | mục 2 |
| Ai dùng app | Chỉ người nhà: một loại quyền | V2; muốn hai vai thì thêm cột `role` và chặn huỷ đơn, tổng kết, tài khoản |
| Máy in | Chưa rõ có in A5 được không; phiếu A5 in trên A4 "Vừa trang" | V4.3 bước 5 |
| Repo public | Giữ public, dữ liệu thật chỉ nằm trong database | V3.0; chuyển private thì GHCR cần token đọc trên VPS |
| Nơi lưu backup | Kho đối tượng ngoài VPS, mã hoá bằng `age` | V3.3 |
| Giờ backup | 02:30 giờ Việt Nam | V3.3 |
| Tên miền admin | Đã tách: `quanly.<tên miền>` | `ADMIN_DOMAIN` trong `.env` |
| Vercel | Tắt hoặc chỉ làm bản xem trước bằng fixture | V4.2 |
| Nhóm chi tiêu | 5 nhóm cố định | V6 mục 1 |

## 5. Để sau (không làm trong đợt này)

Sửa đơn đã lưu, trả hàng một phần, hai vai trò, hoá đơn điện tử, nhắc nợ qua Zalo, giá sỉ theo bậc số lượng.
