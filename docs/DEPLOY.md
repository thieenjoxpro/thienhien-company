# Chạy trang khách và trang quản lý trên VPS bằng Docker

Bản này khác bản Vercel ở ba điểm: dữ liệu nằm trong PostgreSQL, có trang quản lý riêng ở tên miền phụ và phải đăng nhập, sửa xong thì trang khách đổi sau khoảng 2 giây (không cần commit hay build lại).

## Thành phần (`docker-compose.yml`)

| Dịch vụ | Việc |
|---|---|
| `db` | PostgreSQL 17. Dữ liệu ở volume `pgdata`. |
| `web` | Trang khách, `apps/catalogue`. Không có trang đăng nhập hay mã quản trị. |
| `admin` | Trang quản lý, `apps/admin`: bán hàng, kho, sản phẩm, thông tin xưởng. |
| `caddy` | Nhận cổng 80, 443, tự xin chứng chỉ HTTPS: `SITE_DOMAIN` vào `web`, `ADMIN_DOMAIN` vào `admin`. |

`web` và `admin` dùng chung database và volume ảnh `uploads`. Tắt hoặc khởi động lại `admin` không ảnh hưởng trang khách.

## Lần đầu

1. VPS cài Docker (có sẵn `docker compose`), trỏ bản ghi DNS A của **cả hai** tên miền `tenmien.vn` và `quanly.tenmien.vn` về IP của VPS, mở cổng 80 và 443.
2. Lấy mã nguồn về VPS: `git clone` repo này.
3. Tạo cấu hình, thay tên miền thật:
   ```bash
   node scripts/make-env.mjs tenmien.vn
   ```
   Lệnh tạo `.env` với mật khẩu PostgreSQL và mật khẩu quản trị ngẫu nhiên. VPS không có Node thì chép `.env.example` thành `.env` rồi tự điền. Muốn tên miền quản lý khác `quanly.tenmien.vn` thì đặt `ADMIN_DOMAIN` trong `.env`.
4. Chạy:
   ```bash
   docker compose up -d --build
   ```
5. Mở `https://quanly.tenmien.vn`, đăng nhập bằng `ADMIN_USERNAME` và `ADMIN_PASSWORD` trong `.env`. Địa chỉ cũ `https://tenmien.vn/admin` tự chuyển sang đây.

Database mới được nạp sẵn dữ liệu trong `apps/catalogue/src/data/*.json` của bản build. Từ đó về sau database là bản chính; sửa các file JSON không còn ảnh hưởng tới site đang chạy.

## Cập nhật mã

```bash
git pull
docker compose up -d --build
```

Dữ liệu và ảnh nằm trong volume nên không mất khi build lại. Thay đổi cấu trúc bảng (migration) tự chạy khi `admin` khởi động; đã chạy rồi thì không quay lại bản cũ được, nên sao lưu trước khi cập nhật.

## Sao lưu

```bash
docker compose exec db pg_dump -U thienhien thienhien > sao-luu.sql
docker run --rm -v ecomerce_uploads:/data -v "$PWD":/out alpine tar czf /out/anh.tgz -C /data .
```

File PDF hoá đơn nằm trong cùng volume `uploads` (thư mục `invoices`) nên `anh.tgz` đã gồm cả hoá đơn; giữ file sao lưu này như giấy tờ, không đưa lên nơi công khai.

Tên volume có tiền tố là tên thư mục chứa `docker-compose.yml` (xem bằng `docker volume ls`).

## Đổi mật khẩu quản trị

`ADMIN_USERNAME`, `ADMIN_PASSWORD` chỉ có tác dụng khi database chưa có tài khoản. Để đặt lại: sửa `ADMIN_PASSWORD` trong `.env`, rồi

```bash
docker compose exec db psql -U thienhien -d thienhien -c "DELETE FROM admin_users"
docker compose up -d --force-recreate admin
```

## Chạy trên máy, không cần Docker

`pnpm dev` ở thư mục gốc mở cả hai: trang khách ở http://localhost:4310, trang quản lý ở http://localhost:4311 (không cần đăng nhập, sửa nội dung thì ghi vào file trong `apps/catalogue`). Mở riêng từng trang: `pnpm dev:web`, `pnpm dev:admin`.

Database bán hàng khi dev là PGlite (PostgreSQL nhúng trong Node) ở `apps/catalogue/.data/pg`, đặt sẵn trong `apps/admin/.env.development`.

Chạy thử chế độ máy chủ của trang quản lý, có đăng nhập:

```bash
cd apps/admin
CATALOGUE_SERVER=1 pnpm build
CATALOGUE_SERVER=1 DATABASE_URL=pglite://.data/pg UPLOAD_DIR=.data/uploads ADMIN_USERNAME=admin ADMIN_PASSWORD=<mật khẩu thử> ADMIN_COOKIE_INSECURE=1 pnpm start
```

`ADMIN_COOKIE_INSECURE=1` chỉ dùng khi chạy thử qua `http://localhost`; sau Caddy (HTTPS) thì không đặt. Một thư mục PGlite chỉ mở được bởi một tiến trình: muốn chạy chế độ máy chủ cho cả hai trang cùng lúc thì dùng PostgreSQL thật.

## Bán hàng, phiếu, Excel

Khu xưởng (`/ban-hang`, `/don-hang`, `/khach-hang`, `/cong-no`, `/kho`, `/hoa-don`) nằm trong trang quản lý, dùng chung đăng nhập.

- **Phiếu PDF, ảnh PNG** do Chromium headless trong container chụp từ trang `/phieu/<số đơn>`. Image `admin` cài sẵn Chromium khớp `playwright-core` (lệnh `playwright-core install --with-deps chromium-headless-shell` trong `Dockerfile`), nên image nặng thêm khoảng 300 MB. Chromium chỉ mở khi có người bấm Gửi Zalo hoặc Tải PDF lần đầu, dùng chung một trình duyệt, tối đa 2 phiếu cùng lúc; RAM thêm khoảng 150 đến 250 MB khi đang chạy.
- **Mã VietQR trên phiếu**: điền Mã ngân hàng (BIN), Số tài khoản, Tên chủ tài khoản ở trang quản lý, mục Thông tin xưởng. Thiếu thì phiếu không có QR. QR sinh ngay trong máy chủ, không gọi dịch vụ ngoài, nên VPS chặn mạng vẫn in được.
- **In phiếu** dùng hộp in của trình duyệt, khổ A5 dọc; máy in A4 thì chọn "Vừa trang" hoặc in 2 phiếu trên một tờ.
- **Excel**: nút "Tải file Excel" ở danh sách khách, sổ nợ của từng khách, danh sách đơn, công nợ, hoá đơn đã xuất, sản phẩm. Nhập mặt hàng từ Excel ở `/san-pham/nhap`.

Chạy thử trên máy: `pnpm dev:admin`; Chromium lấy từ bản Playwright đã cài cho e2e (`pnpm --filter admin exec playwright install chromium`).

## Bản xem thử trang quản lý trên Vercel

Dự án Vercel `thienhien-quanly`, thư mục gốc `apps/admin`, mỗi lần push nhánh có một bản xem thử. Biến môi trường: `CATALOGUE_SERVER=1`, `DATABASE_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `UPLOAD_DIR=/tmp/uploads`, `SITE_URL`.

- `DATABASE_URL=pglite://memory`: dữ liệu mất khi máy chủ khởi động lại, trang có dòng cảnh báo. Muốn giữ dữ liệu thì thay bằng PostgreSQL thật (ví dụ Neon).
- Ảnh và PDF hoá đơn tải lên nằm ở `/tmp` nên cũng mất theo; dùng thật trên Vercel thì phải chuyển ảnh sang kho lưu trữ riêng.
- Chưa có Chromium: nút Tải PDF, Gửi Zalo báo lỗi, nút In phiếu vẫn dùng được.
- Trang khách trên Vercel là bản tĩnh từ JSON trong repo, không nhận bản sửa từ đây.

## Bảo mật đã có

- Mật khẩu băm bằng scrypt có salt; database không lưu mật khẩu gốc.
- Phiên đăng nhập là token ngẫu nhiên trong cookie `httpOnly`, `SameSite=Lax`, `Secure`; database chỉ lưu SHA-256 của token; hết hạn sau 14 ngày.
- Sai mật khẩu 5 lần thì khoá tên đăng nhập đó 10 phút.
- Mọi server action của trang quản lý kiểm phiên trước khi ghi.
- PostgreSQL không mở cổng ra ngoài, chỉ `web` và `admin` trong mạng nội bộ của compose gọi được.
- Cookie đăng nhập chỉ thuộc tên miền quản lý, trình duyệt không gửi nó cho trang khách.
- Trang phiếu `/phieu/<số>` không công khai: chỉ người đã đăng nhập, hoặc Chromium của chính máy chủ mang token HMAC ký riêng cho đúng đơn đó, hết hạn sau 60 giây, gửi qua header. Khoá ký sinh ngẫu nhiên mỗi lần khởi động. API phiếu và Excel trả 401 khi chưa đăng nhập.
