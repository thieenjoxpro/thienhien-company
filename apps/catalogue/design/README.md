# Thiện Hiền

Hệ thiết kế cho catalogue của xưởng Thiện Hiền: pano cửa sắt, bản lề, tôn, mâm cầu thang. Người xem là thợ, đại lý và chủ nhà, phần lớn dùng điện thoại.

Bản 3 (16/11/2026), theo artifact "Thiện Hiền - Catalogue web (design mới)": https://claude.ai/artifact/1KLzjUiUx8qMnmKigK88YJ. Token ở `tokens.json`, khai trong `src/app/globals.css`.

## Hệ này trông thế nào

Trang bán sỉ vật liệu: nền trắng, chữ xanh than, tiêu đề Barlow Condensed đậm viết hoa với vạch vàng bên dưới. Hàng nằm trong thẻ viền mảnh bo 6px: ô ảnh nền xám nhạt, mã, tên, thông số, giá lớn, nút "Thêm vào hỏi giá" ngay trên thẻ. Vàng `accent` là màu thương hiệu (logo, nhãn Mới, số bước, vạch tiêu đề). Xanh `zalo` dành riêng cho nút mở Zalo. Nút tối `ink` cho thêm vào hỏi giá.

## Khung trang

- Thanh trên cùng nền ink (từ 768px): nơi chốn, giờ mở cửa, hotline, Zalo. Trường nào chưa có thì bỏ, cả thanh trống thì không render.
- Header trắng: logo (ô vàng TH + THIỆN HIỀN + dòng nhóm hàng), ô tìm viền ink nút đen, Danh sách hỏi giá có số đếm vàng (dưới 1280px chỉ còn biểu tượng và số), nút Zalo. Logo, hỏi giá và nút bên phải luôn cùng một hàng; dưới 1024px ô tìm xuống hàng riêng.
- Thanh danh mục nền surface (từ 1024px): ô tối "Danh mục sản phẩm" mở menu, các nhóm hàng, Hàng mới về, Giới thiệu xưởng, bên phải link Cách hỏi giá sỉ.
- Footer nền ink bốn cột: xưởng, sản phẩm, hỗ trợ khách, liên hệ; bản đồ (chỉ tải khi cuộn tới gần); hàng bản quyền. Dưới 768px: sản phẩm và hỗ trợ khách đứng cạnh nhau, phần khác rộng cả hàng.
- Từ 640px: hai nút tròn nổi góc phải dưới, nút Gọi xưởng luôn có, nút Zalo chỉ hiện khi không còn nút Zalo nào khác trong màn hình. Dưới 1408px nút 48px nép sát mép; khối có nút mua chừa 40px bên phải (48px dưới 1024px) để không bị đè. Dưới 640px: thanh Zalo + Gọi xưởng dính đáy.

## Thành phần

- **Tiêu đề khối**: h2 `font-display text-h2 uppercase` + vạch `accent` 56×4, kẻ `line` dưới cả hàng, link "Xem tất cả … ›" màu `link` bên phải.
- **Thẻ sản phẩm**: viền `line`, bo `card`, hover viền `ink`. Ô ảnh vuông nền `photo`, ảnh `contain` 90%. Nhãn "Mới" nền accent góc trái trên. "Mã TH-…" `tag` muted, tên `base` 600, số đo `font-display text-lead` màu ink (dài thì xuống dòng, không cắt chữ), giá `font-display text-price` với "từ" và "/đơn vị" nhỏ; không giá thì "Liên hệ báo giá" màu link (cả thẻ là một link; ở trang chi tiết không bấm được nên để màu muted). Nút viền ink "Thêm vào hỏi giá", đã thêm thì nền ink chữ trắng "Đã thêm", luôn một dòng. Thẻ cùng hàng dùng chung vạch hàng của lưới (subgrid). Kệ ngang 4 thẻ, điện thoại 2 cột.
- **Bảng số đo** (trang chi tiết): `<dl>` kẻ ink 2px trên dưới, ngăn ô bằng kẻ `line`, không nền. Nhãn `label` muted, giá trị `font-display text-h2`, đơn vị nhỏ hơn màu muted. Hai cột, từ 1280px một hàng bốn ô nếu chữ đủ ngắn; thiếu dữ liệu thì bỏ ô.
- **Nút**: cao 48 hoặc 52px, bo `btn`, chữ 600 đến 700. `zalo` (nền zalo), `dark` (nền ink), `outline` (viền ink 1.5px), `outline-light` (viền trắng trên nền tối).
- **Số đo**: thứ người mua dò mắt tìm, in `font-display` màu `ink`, to hơn mã hàng và chữ phụ quanh nó. Không nối các mẩu thông tin bằng dấu chấm giữa: xuống dòng hoặc dùng dấu phẩy.
- **Hộp**: viền `line` bo `card`.
- **Mảng tối** `bg-pattern` (hoa văn pano trên ink): hero, bộ chủ xưởng tự xếp ở đầu trang trưng bày, khối 3 bước hỏi giá, hộp trợ giúp ở cột trái. Mỗi màn hình nhiều nhất một mảng lớn. Ảnh hàng luôn nằm trong thẻ sáng, không đặt thẳng lên nền tối: ảnh chụp thật có nền sáng sẽ thành miếng vuông trắng. Trong mảng tối, nút chính màu `accent`, đường kẻ `ink-soft` (`ink-line` trùng màu nét hoa văn).
- **Nhóm hàng ở trang chủ**: thẻ nằm ngang, ảnh vuông bên trái, tên `text-h2` (từ 1280px `text-h1`), hai thẻ một hàng từ 768px, để khác lưới mẫu bên dưới.

## Chuyển động và 3D

- Một điểm nhấn duy nhất: cánh cửa sắt 3D ở hero, tháo rời theo cuộn thành bốn nhóm hàng (`src/components/home/GateScene.tsx`). Khối khác chỉ có chuyển động nhỏ.
- 3D tô mặt phẳng ba tông thép (`line`, `line-strong`, `ink-muted`), không chuyển màu, như logo khối thép. Vàng `accent` chỉ để chỉ ra món đang nói tới.
- Khách kéo để xoay cửa: lúc đó bản WebGL (three.js) thay bản CSS, cùng hình, cùng chỗ. Mặt phẳng vẫn một tông, mặt tròn sáng tối theo đèn.
- Chạy theo vị trí cuộn, bằng CSS. Chỉ hình trang trí chuyển động; chữ, link, nút đứng yên và luôn rõ.
- Bật giảm chuyển động thì mọi thứ đứng ở dạng hoàn chỉnh.

## Giọng viết

- Nút là động từ + thứ nhận được. Hành động chính: **Hỏi giá qua Zalo**.
- Không bịa: địa chỉ, số điện thoại, giờ mở cửa, lời giới thiệu chỉ hiện khi chủ xưởng đã nhập (admin). Thiếu thì bỏ phần tử, không in chữ giữ chỗ.
- Ảnh sản phẩm chưa chụp thì dùng hình vẽ minh hoạ (dữ liệu demo); khi có ảnh thật chụp nền sáng, vuông 1:1. Ảnh xưởng chưa có thì bỏ, không dùng hình vẽ.
