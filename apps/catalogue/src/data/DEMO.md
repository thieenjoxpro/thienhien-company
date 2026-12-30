# Dữ liệu demo

Thư mục này đang chứa dữ liệu demo để xem thử catalogue khi chưa có hàng thật:

- `showcase.json`: bộ trưng bày mẫu, trỏ tới mã hàng demo; thay bằng `[]` khi thay hàng thật.
- `products.json`, `categories.json`, `policies.json`: chép từ `tests/fixtures/` (24 mẫu hàng, giá và thông số là số giả).
- `public/products/*.webp`: hình vẽ minh hoạ, tạo bằng `node scripts/demo-photos.mjs`.

Ảnh xưởng trong `site.json` để `null` cho tới khi có ảnh chụp thật: khối "Ghé xưởng" tự đổi sang bố cục không ảnh,
menu điện thoại bỏ link trang giới thiệu. Ba file trong `public/workshop/` là hình phác cũ, không còn chỗ nào trong repo
trỏ tới; giữ lại vì database đã chạy từ trước có thể còn dùng. Xoá ảnh ở trang quản lý, mục Thông tin xưởng, rồi xoá ba file đó.

Khi có hàng và ảnh thật (M7): thay ba file JSON, thay ảnh, rồi xoá file này.
`pnpm check:data --production` báo lỗi khi file này còn, nên dữ liệu demo không lên production được.
