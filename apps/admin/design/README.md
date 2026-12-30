# Design system của trang quản lý

Dựa trên một design system chủ dự án đưa ngày 25/12/2026. Trang khách theo design riêng ở `../../catalogue/design/`; hai bên chỉ chung font Be Vietnam Pro, logo Thiện Hiền và khung nội dung.

`tokens.json` là bảng màu, bo góc, bóng, cỡ chữ đang dùng. `src/app/globals.css` khai đúng các màu này; check-slop báo `token-drift` khi hai bên lệch nhau.

## Lấy gì, đổi gì

| Quy cách gốc | Ở đây |
|---|---|
| Đầu trang navy, menu trắng, mục đang mở màu đỏ | Giữ |
| Nút chính đỏ, bo 14, cao 56 | Giữ. Đầu trang một nút đỏ; mỗi form hay khối việc một nút đỏ, là nút lưu của nó |
| Nút phụ trắng có viền, chữ navy | Giữ, viền `ink-subtle` cho dễ thấy |
| Lựa chọn đang bật: nền navy, chữ trắng, dấu tick | Giữ (`Choice`). Chữ một dòng; các ô nằm trong hàng tự xuống dòng (`flex flex-wrap`, mỗi ô `grow`), không chia cột cứng; chọn rồi ô không đổi bề rộng |
| Trạng thái = nền nhạt + chữ đậm cùng màu + biểu tượng | Giữ (`Chip`, `Alert`) |
| Thẻ trắng bo 16 trên nền xám, ô nhập bo 12, chip tròn | Giữ |
| Ô trống: một câu và một việc làm tiếp | Giữ (`Empty`) |
| Chữ thân 14 đến 15, tiêu đề 18 đến 22, chữ phụ 12 đến 13 | Giữ: thân 15, tiêu đề 22 và 19, số liệu 20, chữ phụ 13. Chế độ chữ lớn thì khác, xem bên dưới |
| Ô nhập 44, dưới 768px là 48 với chữ 16 | Giữ. Nút phụ và ô nằm trong hàng (`layout="side"`, `"column"`) 44 |
| Viền ô nhập `border` | `ink-subtle`: chuẩn gốc tự ghi viền này chỉ đạt 1,33:1 |
| Select, DatePicker tự dựng, cần React trên `window` | Ô chọn, ô ngày của trình duyệt: điện thoại mở đúng bảng chọn quen tay |
| Logo của chuẩn gốc | Không dùng. Logo Thiện Hiền, màu vàng `accent` chỉ nằm ở logo |

Màu đỏ có hai nghĩa: `brand-red` tô đặc là nút chính và mục đang mở; chữ `danger` là nợ, lỗi, huỷ, xoá. Nút huỷ và xoá luôn là nút viền chữ `danger`, không tô đặc.

## Hai cỡ chữ

Mỗi máy nhớ một cỡ (cookie `th_co_chu`, đọc ở máy chủ). Nút đổi nằm trên đầu trang (máy tính), đầu menu (điện thoại, màn bán hàng) và ở trang đăng nhập.

| Tên | Thường | Chữ lớn (người lớn tuổi) |
|---|---|---|
| `text-title` | 22/28 | 26/34 |
| `text-heading` | 19/26 | 22/30 |
| `text-metric` số liệu | 20/26 | 24/32 |
| `text-sale-total` tổng tiền | 24/30 | 30/36 |
| `text-sale-lg` | 18/24 | 22/30 |
| `text-sale` chữ thân | 15/22 | 18/28 |
| `text-field` trong ô nhập | 15/22, điện thoại 16 | 18/28 |
| `text-meta` nhãn, chữ phụ | 13/18 | 18/28, màu đậm hơn |
| `text-cta` nút chính | 17/24 | 20/28 |
| `h-field` ô nhập | 44, điện thoại 48 | 56 |
| `h-control` nút phụ, ô trong hàng | 44 | 48 |
| `min-h-choice` ô lựa chọn | 52 | 56 |

- Trang và component chỉ dùng các tên trên, không viết cỡ riêng cho từng chế độ. Lớp `large-type` ở khung ngoài đặt lại giá trị.
- Màn hẹp dưới 480px thì phiếu chỉ còn cột tên và cột thành tiền, số lượng và đơn giá xuống dưới tên hàng (`receipt-lines`). Bản in, PDF và ảnh gửi Zalo luôn đủ sáu cột.
- Phiếu in dùng `text-body`, `text-h2`, `text-h3` nên giữ nguyên ở cả hai chế độ. Không đưa các cỡ ở bảng trên vào `Receipt`.
- Chữ lớn còn đổi bố cục: trang chủ mở đầu bằng sáu ô việc hay làm (`BigTasks`) và không hiện khối nhắc việc dựng trang web.

## Ghép trang

Component nằm ở `src/components/ui/`.

- **Khung:** page trả về fragment, layout đặt khoảng cách giữa các khối. Đầu trang 64px dính trên ở mọi bề rộng. Menu: sáu việc hay làm luôn hiện, các mục khác nằm trong ba nhóm đóng mở, mỗi lúc một nhóm, để menu trái vừa màn hình cao 800px; thêm mục thì đo lại. Dưới 1024px menu là lớp phủ (`phone-menu`), đóng bằng Esc, bằng chọn mục hoặc sang trang.
- **Danh sách:** `PageHead` (tên, một nút chính) → `FilterForm` → `List` + `Row` + `Cell`, hoặc `Empty`. Đủ rộng thì các dòng thẳng cột như bảng, hẹp thì xếp dòng; tính theo bề ngang của chính danh sách. Danh sách có thể dài quá 50 dòng thì đọc `rowsFrom`, lấy đúng số dòng đó và đặt `MoreRows` bên dưới; đừng cắt bớt mà không nói.
- **Dòng trên màn hẹp:** từ hai `Cell` trở lên thì các ô xuống một hàng dưới tên, một `Cell` thì đứng sát lề phải, cạnh tên khi vừa chỗ; tiền nợ dài ngắn khác nhau nhiều thì đặt `below` để luôn nằm dưới tên, không so le. Số phụ có sẵn ở trang chi tiết đặt `wideOnly` (chỉ hiện khi thành bảng). Nút trong dòng luôn là `<Button fit>`, chữ ngắn, `aria-label` nói đủ việc và tên. Hình nhỏ đầu dòng đưa vào `media`.
- **Bộ lọc:** ô tìm để `wide`; ô ít dùng đưa vào `more` (điện thoại giấu sau nút "Lọc thêm"), kèm `moreOpen` khi đang lọc bằng một ô trong đó. Trang chọn ngày, chọn tháng đặt `submitLabel`, `resetLabel` nói đúng việc: "Xem tháng", "Về tháng này". Trang chỉ có một ô thì không đặt `wide`: nút đứng cạnh ô, trên điện thoại chỉ còn chữ "Lọc".
- **Số liệu đầu trang:** `Stats`. Điện thoại là một thẻ có đường kẻ, nhãn bên trái, số thẳng lề phải, chú thích một dòng bên dưới; từ 640px mỗi số một thẻ.
- **Số tiền nằm giữa câu:** `Money`, để chữ "đ" không rớt xuống dòng dưới. Danh sách đơn, lời hẹn và Công nợ bỏ năm khi là năm nay (`dayMonthVN`) cho vừa một dòng.
- **Nối thông tin** trong một dòng bằng dấu phẩy, không dùng dấu chấm giữa.
- **Xem:** `PageHead` có `back` và chip trạng thái → `Card`, `Section`.
- **Thêm, sửa:** trang riêng (`/moi`, `/[id]/sua` hoặc `/[id]`) → các `FormSection` (tên nhóm bên trái, ô bên phải) → `FormBar` dính đáy với nút lưu.
- **Ô nhập:** hai ô một hàng ở mọi bề rộng thì bọc bằng `field-pairs` để ô gõ thẳng hàng kể cả khi nhãn dài hay có lỗi. Chọn file thì dùng `FileInput`, báo sai loại hoặc quá nặng ngay lúc chọn. Form có `FileInput` thì không đặt `noValidate`: file không bắt buộc mà vừa bị bỏ thì lần bấm lưu đầu đứng lại để nhắc, lần sau mới lưu.
- **Số tiền trong câu:** `Money`, để chữ "đ" không rớt xuống dòng dưới.
- **Quầy bán hàng:** trang duy nhất có khung riêng (`CounterBar`, không menu trái). Trái là danh sách dòng, phải là một thẻ gồm các `CounterPart` và chân thẻ có nút đỏ. Trên nền navy, đơn đang mở là ô trắng, các đơn khác là ô viền trắng.
- **Huỷ, xoá, tắt:** `DangerZone`, luôn nằm cuối trang, nói rõ hậu quả trước nút.
