# Thiện Hiền

Phần mềm của một xưởng cơ khí gia đình: pano, bản lề cửa sắt, mâm cầu thang, tôn. Người dùng trang quản lý là người nhà, có người lớn tuổi, phần lớn dùng điện thoại. Một người phát triển và bảo trì.

Trả lời chủ dự án bằng tiếng Việt. Chữ trên giao diện, chú thích trong code, tài liệu và commit cũng viết bằng tiếng Việt có dấu.

## Bản đồ

| Chỗ | Là gì |
|---|---|
| `apps/catalogue` | Trang khách. Giữ bản gốc của dữ liệu, schema sản phẩm và design token. |
| `apps/admin` | Trang quản lý: bán hàng, công nợ, kho, hoá đơn, nội dung trang khách. Hai app là hai tiến trình dùng chung một database. |
| `packages/shared` | Hàm thuần dùng chung: tiền, số thành chữ, VietQR. |
| `docs/PLAN-VAN-HANH.md` | Việc đã làm và việc còn lại, mỗi mốc có tiêu chí "xong khi". Đọc trước khi bắt đầu một tính năng. |
| `docs/DEPLOY.md` | Chạy trên VPS bằng Docker, sao lưu, tài khoản. |
| `apps/catalogue/docs/DEVIATIONS.md` | Mọi chỗ làm khác plan và lý do, của cả hai app. Làm khác thì thêm mục với số kế tiếp. |

Mỗi app có `AGENTS.md` với luật riêng (giao diện, cách đặt trang, server action, migration). Sửa app nào thì đọc file của app đó, kể cả khi đang đứng ở thư mục gốc.

## Quyền tự làm

Chủ dự án giao ngày 25/12/2026, có hiệu lực **khi `apps/catalogue/src/data/DEMO.md` còn tồn tại**, tức là toàn bộ dữ liệu vẫn là dữ liệu mẫu. Trong lúc đó, với việc chủ dự án đã yêu cầu, tự làm trọn các bước sau mà không hỏi lại: tạo nhánh, commit, push, mở PR, merge vào `main` khi CI của PR xanh, đổi cấu trúc database bằng migration mới.

Gặp lựa chọn có cách làm thông thường thì chọn, làm tiếp, rồi nói lại trong báo cáo. Hỏi trước khi: tốn tiền, đụng dịch vụ hay tài khoản ngoài repo, thêm thư viện, hoặc hai yêu cầu của chủ dự án mâu thuẫn nhau.

Khi `DEMO.md` đã bị xoá thì xưởng đang dùng thật: hỏi trước khi merge và trước mọi thay đổi chạm vào dữ liệu đang có.

## Luôn giữ

- Repo công khai. Tên, số điện thoại, giá, công nợ, file Excel thật của xưởng và file `.env` chỉ nằm ngoài repo; test và ví dụ dùng dữ liệu bịa.
- Lịch sử đã push giữ nguyên: sửa bằng commit mới. Hook của lefthook luôn được chạy.
- Máy phát triển còn chạy dự án khác. Chỉ dừng tiến trình, container và cổng do chính phiên này mở.
- Số tiền là số nguyên đồng, giờ hiển thị theo giờ Việt Nam, máy chủ tự tính tổng.

## Kiểm trước khi nói là xong

`pnpm verify` ở gốc chạy lint, typecheck, knip và unit test cho cả ba gói (hook pre-push cũng gọi lệnh này). Đổi giao diện hay luồng thì chạy thêm `pnpm test:e2e` trong app đó. CI chạy `verify:full` cho cả hai app.

- E2e của hai app phải chạy lần lượt, vì bước dọn dẹp của app này tắt cổng của app kia.
- Test rớt chỉ được gọi là chập chờn sau khi chính nó cũng rớt trên `main`. Trước đó coi là lỗi của mình và tìm nguyên nhân.
- Unit test và e2e dùng PGlite. Câu SQL khó (kiểu `jsonb`, mảng, khoá, `ON CONFLICT`) thì thử thêm với PostgreSQL thật bằng `docker compose` (trên máy Windows này Docker nằm trong WSL), rồi chạy `pnpm --filter admin thu-khoi`.
- Báo cáo nêu lệnh đã chạy và kết quả, và nói rõ phần nào chưa kiểm được.
