# Chỗ lệch so với plan

Mỗi mục: chỗ lệch, lý do, ngày. Plan: `../../../docs/PLAN.md`.

## M0 (13/11/2026)

1. **Không có monorepo và app quản lý có sẵn.** Thư mục `ecomerce` trống, không tìm thấy app quản lý trên máy. Đã tạo workspace pnpm mới (`apps/*`, `packages/*`). `normalizeVietnamese`, `formatNumber`, `formatPrice` viết mới trong `packages/shared` (có test). Khi có app quản lý thì đối chiếu lại hai hàm này và quy ước SKU.
2. **TypeScript 6.0.3**, không phải 7.x mới nhất: `typescript-eslint` 8.72 chỉ hỗ trợ `typescript <6.1`.
3. **ESLint 9.39** theo đúng plan dù đã có ESLint 10: `eslint-plugin-jsx-a11y` 6.10 chỉ hỗ trợ tới ESLint 9.
4. **Tên luật better-tailwindcss.** Bản 4.11 đổi `no-unregistered-classes` thành `no-unknown-classes`. Option `restrict` và setting `entryPoint` giữ nguyên tên.
5. **`defineConfig` và `globalIgnores` của `eslint/config`** thay cho `tseslint.config` (đã deprecated). Thêm global ignore cho `.next`, `out`, báo cáo test, `next-env.d.ts` và `tests/slop-fixtures` (các file sai có chủ đích).
6. **Stylelint miễn trừ trong `globals.css`:** `custom-property-pattern` (biến `--text-display--line-height` và `--color-*: initial` là cú pháp Tailwind), `nesting-selector-no-missing-scoping-root` và `no-descending-specificity` (lồng `&` trong `@utility`), `import-notation: string` (`@import "tailwindcss"`), `declaration-no-important` (khối `prefers-reduced-motion` của chính plan dùng `!important`). Mọi file CSS khác vẫn chịu đủ luật.
7. **Font.** File subset đơn của @fontsource (`vietnamese-400.css`, ...) không có `unicode-range`, nạp chung sẽ làm trình duyệt tải cả hai subset. Đã viết `src/app/fonts.css`: 8 `@font-face` (2 họ, 2 weight, 2 subset `vietnamese` + `latin`, chỉ woff2) với `unicode-range` lấy từ @fontsource, `font-display: swap`. Plan ghi "bốn file" là bốn mặt chữ; thực tế là 8 file nhỏ, trình duyệt chỉ tải subset có ký tự trên trang. `fonts.css` được miễn `declaration-strict-value` cho `font-family`.
8. **zod 4:** `z.string().date()` thành `z.iso.date()`.
9. **Media query:** `@media (width >= 1024px)` (cú pháp range, Stylelint đòi) thay cho `min-width`, cùng nghĩa.
10. **`bar-top`, `bar-bottom`** khai báo trong `globals.css` cạnh lớp chuyển động, z-index lấy từ `tokens.json` (`z-header` 40, `z-bar` 50).
11. **check-slop luật 7 (trùng khối):** mỗi khối xuất hiện quá một lần luôn bị chặn; thiếu khối chỉ bị chặn với `--production`, để trang chủ trống của M0 qua được `verify`.
12. **check-slop luật 8** gom thành một luật `class-scope`: `bg-accent`, `bg-ink`, `m-*`, `bar-top`, `bar-bottom` chỉ ở file được phép (mục 7).
13. **check-slop luật 11 (một nút chính)** áp cho mọi `app/**/page.tsx` và mọi `.tsx` trong `src/components/` (trừ `ui/Button.tsx`); bỏ qua `app/dev/**` vì trang `/dev/ui` (M2) bày mọi trạng thái.
14. **check-slop luật 12:** "`[`…`]`" hiểu là chữ giữ chỗ trong ngoặc vuông viết hoa (`[MẪU]`, `[TODO_OWNER]`) và `[…]`, `[...]`.
15. **check-slop luật 13:** `rules/button-verbs.json` có cả "xoá" và "xóa" (hai cách bỏ dấu). Nhãn nút là biểu thức động (`{label}`) thì không kiểm được bằng tĩnh và được bỏ qua.
16. **Thứ tự cài thư viện:** thư viện chạy (`zustand`, `lucide-react`, `clsx`, `tailwind-merge`, Testing Library) cài ở milestone dùng tới, để `knip` không báo thừa. `schema.ts` viết sớm ở M0 vì `validate-data.ts` cần nó.
17. **Vitest** (repo mới, không có test runner sẵn).
18. **`typecheck` chạy `next typegen` trước `tsc`** để có `next-env.d.ts` và kiểu route khi chưa build.
19. **pnpm 12** chặn script cài đặt của thư viện: cho phép `esbuild`, `lefthook` trong `allowBuilds` của `pnpm-workspace.yaml`.
20. **Ngân sách JS trang chủ: 160 KiB gzip thay vì 130 KB.** Trang `/` của M0 chưa có dòng JS client nào mà runtime Next 16 + React 19 đã là 137.000 byte (Turbopack; Lighthouse đo, 13/11/2026). Build webpack khoảng 132.500 byte không tính polyfill, sát mức trần, và sẽ vượt ngay khi có component client ở M2. Mức 130 KB không đạt được với stack của plan, nên `lighthouserc.json` chặn ở 163.840 byte: nền framework khoảng 134 KB cộng 26 KB cho code của app. Các ngưỡng khác giữ nguyên (M0 đo được: performance 0,99, accessibility 1, SEO 1, LCP 784 ms, CLS 0,0002, TBT 134 ms). Muốn giữ 130 KB thì phải bỏ React khỏi trang tĩnh, việc đó nằm ngoài plan.
21. **Cổng chạy thử 4310** (`pnpm dev`, `pnpm start`, Playwright, LHCI, giá trị mặc định của `site.url`): cổng 3100 đang có app khác chạy trên máy. Playwright không dùng lại server có sẵn (`reuseExistingServer: false`) để không test nhầm app khác.

## M1 (13/11/2026)

22. **`createCatalog(source)` trong `catalog.ts`.** Các hàm của mục 4.2 được dựng từ một factory nhận dữ liệu thô; bản export dùng `src/data`. Nhờ vậy unit test đưa fixture vào mà `src/` không bao giờ import fixture. Dữ liệu được parse bằng zod ngay lúc nạp, dữ liệu sai làm build fail.
23. **`getRelatedProducts`:** "cùng danh mục" hiểu theo tiêu đề khối ở mục 5.4 ("Cùng nhóm {tên nhóm}"): cùng nhóm hàng cấp 1, khác mã, mẫu cùng danh mục con xếp trước, rồi mới trước cũ.
24. **Danh mục không còn sản phẩm có ảnh** thì ẩn khỏi `getCategories`, `getCategoryTree`, `countByCategory`, và `getCategory` trả `null` (trang danh mục sẽ 404). Số mẫu của danh mục cha tính cả danh mục con.
25. **Fixture `tests/fixtures`:** 24 mẫu thử, trong đó 22 mẫu có ảnh và 2 mẫu (TH-TN05, TH-MC05) cố ý không có ảnh để kiểm luật ẩn. Có 6 danh mục: 4 nhóm cộng `ban-le-coi`, `ban-le-la` để kiểm `includeChildren`. Ảnh thử là WebP xám đặc 1200×1200, mỗi ảnh một độ xám, sinh một lần bằng sharp (đã có sẵn trong cây phụ thuộc của Next) bằng script nằm ngoài repo; không thêm thư viện.
26. **Mô tả 4 danh mục thật** trong `src/data/categories.json` chỉ nói hàng gì và trang có thông tin gì, không có lời khen hay số liệu. Chủ xưởng có thể viết lại.
27. **`packages/shared`** đổi sang import không đuôi `.ts`, để `tsc` của app kiểm được mã nguồn package mà không cần bật `allowImportingTsExtensions`.

## M2 (13/11/2026)

28. **Build fixture cho e2e.** `CATALOGUE_FIXTURES=1` build vào `.next-fixtures`; `turbopack.resolveAlias` đổi `@/data/categories.json`, `@/data/products.json`, `@/lib/site.config` sang bản trong `tests/fixtures` (cấu hình xưởng thử, số điện thoại giả). Ảnh sản phẩm do `tests/e2e/test.ts` chặn và trả bằng ảnh xám, nên `public/` không chứa ảnh thử. Hệ quả: mọi chỗ trong `src/` phải import cấu hình xưởng đúng bằng `@/lib/site.config`, không dùng đường dẫn tương đối.
29. **`/dev/ui`** chỉ mở khi `NODE_ENV` khác production, hoặc khi đặt `SHOW_DEV_UI=1` (e2e đặt cờ này); trang là `force-dynamic` để đọc cờ lúc chạy, và luôn `noindex, nofollow`. Ảnh chụp cho người duyệt nằm ở `test-results/review/` sau mỗi lần chạy e2e (gồm `dev-ui-1440.png`, `dev-ui-390.png`, `phone-bar-390.png`). Đây không phải test so pixel.
30. **`Section` không có prop `tone`.** Khối tối tự đặt `bg-ink` qua `className`, vì luật `class-scope` chỉ cho `bg-ink` nằm trong Footer, ContactBand, Button. Thêm hai utility `screen-1`, `screen-2` (cao tối thiểu một, hai màn hình từ 1024px) cho prop `screens`.
31. **Menu điện thoại dùng `<dialog>` gốc** (lớp trên cùng của trình duyệt) thay vì lớp phủ `position: fixed`, nên không cần thêm utility dính màn hình nào. Esc do trình duyệt xử lý; Tab được giữ vòng trong menu bằng một listener; đóng xong focus về nút mở.
32. **Thêm `"use client"`** cho `CategoryMenu` (độ trễ 150ms khi rê chuột) và `PhoneBar` (IntersectionObserver), ngoài danh sách ở mục 2. `CategoryMenu` bắt rê chuột và focus bằng một listener gắn trên `<nav>`, vì jsx-a11y strict cấm gắn handler lên `<li>`. Bàn phím vẫn đủ đường: focus vào tên nhóm thì bảng mở, Tab đi vào bảng, Esc đóng.
33. **Tên landmark:** nav trên header là "Điều hướng chính", nav ở footer là "Nhóm hàng", để không có hai landmark trùng tên.
34. **`Photo` giữ prop `priority`** như hợp đồng ở mục 8, bên trong chuyển thành `preload` vì Next 16 đã bỏ `priority`.
35. **`Price` viết sớm ở M2** vì bảng nhóm hàng trên header cần giá; unit test của nó vẫn để ở M3.
36. **Link gạch chân khi rê chuột, không có hiệu ứng vẽ từ trái** như design README tả, vì chuyển động chỉ được đi qua bốn lớp `m-*` của plan.
37. **Vùng chạm:** link ngắn (ví dụ "Tôn") có `min-w-11` để đủ 44×44px. Test vùng chạm của e2e bỏ qua link nằm trong dòng văn bản, phần tử chỉ dành cho trình đọc màn hình, và đo checkbox theo cả nhãn bọc ngoài.
38. **check-slop luật 3:** mẫu ảnh ngoài đổi từ `placehold` thành `placehold.` (placehold.co, placehold.it), để chữ "placeholder" trong code không bị báo nhầm. Fixture sạch có thêm ca này.
39. **Chưa có logo Zalo** (`public/brand/zalo.svg`): nút Zalo tạm chỉ có chữ. Logo phải lấy từ bộ nhận diện chính thức của Zalo, không vẽ lại.
40. **Việc để lại cho M3:** từ 640px, nút chính trên header và nút chính của hero cùng nằm trong màn hình đầu của trang chủ, trái với luật "mỗi màn hình một nút tô màu". Cách xử lý dự kiến: ẩn nút trên header khi nút của hero còn trong màn hình, dùng chung cách theo dõi với PhoneBar.

## M3 (13/11/2026)

41. **Làm M3 khi chưa có ảnh thật** (người làm yêu cầu, 13/11/2026): mọi khối chạy trên fixture với ảnh xám. Build thật vẫn bị `check:data --production` chặn tới khi có đủ ảnh thật.
42. **`site.config` thêm `photos` (`warehouse`, `workshop`, `storefront`) và `workshopText`**: ảnh xưởng và chữ của chủ xưởng cho hero, khối Xưởng, trang giới thiệu. Trường null thì phần tử bị bỏ.
43. **Hero chữ 7 cột, ảnh 5 cột** (plan ghi 6/6), để ảnh 4:5 cộng đệm trên dưới vừa đúng một màn hình ở 1440×900.
44. **Câu của hero bỏ vế "trong ngày"** vì chủ xưởng chưa xác nhận; 0 mẫu thì bỏ cả câu. Chưa có quận thì h1 bỏ vế "ở {district}".
45. **Mục 40 đã xử lý:** `HeaderAction` ẩn nút chính trên header khi nút chính của trang (hero, dải liên hệ) còn trong màn hình. Hook `usePrimaryInView` dùng chung với `PhoneBar`. E2E kiểm đúng một nút tô màu ở đầu mỗi khối.
46. **Dải liên hệ:** tên quận là `h2` cỡ display, để khối có tiêu đề cho trình đọc màn hình; chưa có quận thì bỏ cả dải. Ở khối Xưởng, `h2` đứng sau ảnh trong DOM (ảnh bên trái), nên e2e kiểm "mỗi khối đúng một tiêu đề" thay cho "h2 là phần tử đầu tiên của khối".
47. **Ô nhóm hàng:** ảnh lấy từ `category.image`, chưa có thì dùng ảnh mẫu đầu tiên của nhóm; "từ {giá}" là giá thấp nhất trong nhóm. Ô "Tất cả {n} mẫu" là link chữ.
48. **Thêm `ListingHeader`** (breadcrumb, h1, số mẫu) dùng chung cho `/san-pham` và trang danh mục; danh sách xếp mẫu mới trước.
49. **Viền focus trên nền ink** đổi sang `on-ink`, vì viền màu ink nằm trên nền ink thì không thấy.
50. **Unit test ProductCard** render bằng `react-dom/server` và mock `next/link`, `next/image`, `site.config`; không thêm Testing Library.
51. **Cổng taste-skill (mục 9.8) chưa chạy:** cần tải và chạy mã từ GitHub (`npx skills add ...`), chờ người làm đồng ý. Ảnh để người duyệt nằm ở `test-results/review/` (`home-*.png`, `san-pham-*.png`).

## M4 (14/11/2026)

52. **Ô số lượng và nút "Thêm vào hỏi giá" trên trang chi tiết để sang M5**, cùng với danh sách hỏi giá; M4 có link "Hỏi riêng mã {sku} qua Zalo".
53. **Cột thông tin dính theo cuộn** qua utility `stick-aside` (top 96px) khai trong `globals.css`, chỉ được dùng trong `ProductInfo.tsx` (luật `class-scope` của check-slop), vì class `sticky` bị ESLint cấm.
54. **Thêm `"use client"`** cho `ProductGallery`, `RecentlyViewed`, `ProductBrowser` ngoài danh sách ở mục 2. "Mẫu vừa xem" lưu đủ dữ liệu của thẻ trong localStorage (`th-recent-v1`, tối đa 8 mẫu, đọc ghi trong try/catch), đọc sau khi hydrate.
55. **Lưới trang danh sách 3 cột từ 768px** (nằm trong vùng 9 cột cạnh cột danh mục, theo mục 5.3), thay cho 4 cột từ 1280px ở design README; khối "Mẫu mới về" và "Cùng nhóm" vẫn 4 cột.
56. **Bộ lọc trên desktop và bảng lọc mobile là hai bản render** của cùng `FilterBar`; bản bị ẩn có `display: none` nên không vào cây trợ năng. Trạng thái lọc đổi ngay trên giao diện, URL (`router.replace`, không cuộn) theo sau; Back và reload đọc lại từ URL. Ô tìm đẩy lên URL sau 250ms.
57. **Trang đang lọc:** thẻ `<meta name="robots" content="noindex, follow">` do component client chèn (React 19 đưa lên `<head>`), để trang danh sách vẫn là trang tĩnh; canonical luôn là URL gốc. Thêm `metadataBase` từ `site.url`.
58. **Nhãn độ dày luôn có một chữ số thập phân** ("2,0 mm"), theo design README của SpecTable.
59. **E2E trên Windows:** `tests/e2e/teardown.ts` tắt server `next start` còn sót trên cổng 4310 sau mỗi lần chạy, chỉ tắt tiến trình có dòng lệnh nằm trong repo này.

## M5 (14/11/2026)

60. **Danh sách hỏi giá đọc localStorage sau khi hydrate** (`skipHydration` của zustand persist, `QuoteCount` trên header gọi `rehydrate` một lần). Trước khi đọc xong, trang `/hoi-gia` hiện dòng "Đang mở danh sách hỏi giá."; số trên header chỉ hiện khi lớn hơn 0.
61. **Store chỉ lưu mã và số lượng** (`th-quote-v1`); tên, ảnh, đơn vị lấy lại từ catalogue. Mã không còn trong catalogue thì bị bỏ qua khi hiển thị. `createQuoteStore(storage)` để unit test dùng storage trong bộ nhớ.
62. **Tin nhắn bỏ dòng "Tên", "Giao tới"** khi khách không điền (mẫu ở mục 5.5 in "..." làm chỗ trống).
63. **PhoneBar không hiện ở `/hoi-gia`:** nút Zalo của thanh chỉ mở Zalo, không copy danh sách; ở trang này hành động chính duy nhất là nút gửi.
64. **`usePrimaryInView` quét lại khi DOM đổi** (MutationObserver), vì nút gửi ở `/hoi-gia` chỉ xuất hiện sau khi hydrate; trước đó nút trên header không biết để nhường chỗ.
65. **Mở Zalo bằng `window.open` sau khi copy xong.** Trình duyệt vẫn coi là thao tác của người dùng vì chỉ cách cú bấm một lần ghi clipboard. Zalo web không nhận nội dung soạn sẵn, nên khách tự dán.

## M6 (14/11/2026)

66. **Chính sách lưu trong `src/data/policies.json`** (`slug`, `title`, `updatedAt`, `body` markdown tối giản: đoạn văn, `## `, `- `), thay cho thư mục `data/policies/*.md`: đọc bằng import nên build fixture đổi được qua alias, và không cần thư viện markdown. Nội dung render bằng React, không chèn HTML thô. Hiện chưa có chính sách thật nào (nội dung do chủ xưởng viết), nên chưa có trang và chưa có cột "Chính sách" ở footer.
67. **Bỏ `tailwind-merge`, `cn()` chỉ còn `clsx`:** tailwind-merge chiếm khoảng 8 KB gzip trong JS client của mọi trang, đẩy trang chủ vượt ngân sách (165.434 byte so với trần 163.840). Chỗ duy nhất cần ghi đè (padding nút PhoneBar) viết bằng `max-sm:px-4`.
68. **`site.config` thêm `aboutText`** cho trang giới thiệu. Trang `/gioi-thieu` luôn có (header trỏ tới), thiếu chữ hay ảnh thì chỉ còn tiêu đề và link liên hệ.
69. **Tiêu đề trang:** mẫu `%s | Thiện Hiền` ở layout. Trang chủ dùng h1 làm tiêu đề, trang chi tiết dùng "Tên Mã". `/hoi-gia` và trang 404 không có canonical và đặt `noindex`; `robots.txt` chặn `/hoi-gia` và `/dev/`.
70. **Ô tìm trên trang 404** là form GET tới `/san-pham?q=`. Nút ghi "Xem mẫu khớp" vì "tìm" không có trong `rules/button-verbs.json`.
71. **Font chuyển sang `next/font/local`** (thay mục 7): Lighthouse đo LCP 2.510 ms vì chữ hero chờ font, mà font chỉ được tải sau khi CSS về. `next/font` preload 4 file Be Vietnam Pro (latin, vietnamese; 400, 500) và tạo font dự phòng đã chỉnh cỡ; IBM Plex Mono không preload. Mỗi subset là một họ riêng có `unicode-range`, ghép trong `--font-sans`, `--font-mono`. Sau khi đổi: LCP 759 ms, performance 1. File woff2 chép từ @fontsource 5.3.0 vào `src/fonts/` kèm giấy phép OFL (Turbopack không dựng được `next/font/local` khi trỏ thẳng vào `node_modules`), và bỏ hai gói @fontsource. Bỏ `src/app/fonts.css` và ngoại lệ Stylelint của nó.

## Sau M6: dữ liệu demo và khu quản trị (16/11/2026)

72. **Dữ liệu demo trong `src/data`** (người dùng yêu cầu để xem thử catalogue khi chưa có hàng thật): 24 mẫu, 6 danh mục, 2 chính sách chép từ `tests/fixtures`; ảnh là hình vẽ nét có ghi "Ảnh demo", mã, tên, tạo bằng `pnpm demo:photos`. Đây là chỗ lệch có chủ ý với luật "không bịa ảnh, số liệu": ảnh tự ghi là demo, và `src/data/DEMO.md` làm chốt, `check:data --production` báo lỗi khi file còn. Thông tin xưởng (địa chỉ, Zalo, chữ giới thiệu) vẫn để null, không bịa.
73. **Khu quản trị `/admin`** (plan mục 2 ghi v1 không có CMS, không đăng nhập): người dùng chọn bản chạy trên máy. `/admin` chỉ mở khi `NODE_ENV=development` (`pnpm dev`), ghi thẳng vào `src/data/*.json` và `public/products`, `public/workshop`; muốn lên web thì commit và push. Bản build trả 404 cho mọi trang `/admin` và mọi server action từ chối, nên không cần đăng nhập. Có CRUD sản phẩm (kèm ảnh: tải lên, mô tả, đổi thứ tự, xoá), danh mục (đổi slug kéo theo sản phẩm và danh mục con, chặn xoá khi còn dùng), chính sách, thông tin xưởng và ba ảnh xưởng. Mọi form kiểm bằng cùng schema zod với site và các luật của `check:data`.
74. **Thông tin xưởng chuyển từ `site.config.ts` sang `src/data/site.json`** để admin sửa được; `site.config.ts` đọc file qua `SiteDataSchema`. Luật `required-null` của check-slop đọc cả hai chỗ.
75. **Trang công khai chuyển vào route group `src/app/(site)/`** (URL không đổi) để `/admin` có khung riêng, không header, footer, PhoneBar của site. Layout gốc chỉ còn `<html>`, `<body>`, font. 404 có hai bản: `(site)/not-found.tsx` cho `notFound()` trong trang công khai, `app/not-found.tsx` tự bọc `SiteChrome` cho URL không khớp route nào. check-slop bỏ `(site)/` khỏi đường dẫn khi so luật theo trang.
76. **Ảnh tải lên qua admin đặt tên `<mã>-<thời điểm>.<đuôi>`** (thay `<mã>-<số>.webp` của mục 4.3), để cache ảnh của Next không giữ ảnh cũ khi một tên bị dùng lại; vẫn bắt đầu bằng mã nên `check:data` chấp nhận. Nhận webp, jpg, png tới 8 MB (server action nâng `bodySizeLimit` lên 10 MB). Admin không tự nén hay đổi cỡ ảnh.
77. **Nhãn nút thêm động từ** "lưu", "tải", "đưa", "tạo", "huỷ" vào `rules/button-verbs.json` cho các nút của admin.

## Design 3: rebrand theo artifact design mới (16/11/2026)

78. **Thay hệ thiết kế** theo artifact "Thiện Hiền - Catalogue web (design mới)" (https://claude.ai/artifact/1KLzjUiUx8qMnmKigK88YJ), người dùng yêu cầu. Bỏ hệ "giấy xám, đồng thau, phẳng" của plan mục 7 và các luật đi kèm: nền trắng, xanh than `#1C2127`, vàng `#F5B301`, nút Zalo `#0068FF`; tiêu đề Barlow Condensed 700 viết hoa; thẻ viền bo 6px, nhãn "Mới", nút thêm vào hỏi giá trên thẻ. `design/README.md`, `design/tokens.json` viết lại; bỏ `design/components/`.
79. **Luật ESLint nới theo design**: cho `font-semibold`, `font-bold`, `uppercase`, `rounded-full`, `text-center`, và đúng một bóng `shadow-float`. Vẫn cấm gradient, blur, giá trị tuỳ ý, hex ngoài token, `sticky`/`fixed` ngoài utility, chuyển động ngoài bốn lớp m-*. Thang khoảng cách check-slop thêm 5, 10, 14, 16.
80. **Luật "một nút tô màu mỗi màn hình" đổi thành "mỗi file tối đa một nút Zalo"**: design có nút Zalo, nút tối, hộp vàng cùng lúc. Test e2e kiểm hero có đúng một nút Zalo và hai nút nổi.
81. **Trang chủ** đổi từ 5 khối cao một màn hình sang: hero tối hoa văn + cột mẫu mới và hộp "Mua sỉ theo mã", dải 3 bước (`#cach-hoi-gia`), danh mục, kệ "Hàng mới về" và một kệ cho mỗi nhóm hàng (6 thẻ, 4 trên điện thoại), "Ghé xưởng xem hàng". check-slop đòi 5 khối mới: Hero, QuoteSteps, CategoryGrid, ProductShelf, VisitWorkshop.
82. **Header không còn dính**: thanh trên cùng + hàng logo, ô tìm + thanh danh mục cao khoảng 190px. Lối liên hệ luôn có là hai nút nổi (từ 640px) và PhoneBar (dưới 640px).
83. **Ô chữ giữ chỗ của design** ([SĐT XƯỞNG], [GIỜ MỞ CỬA]) không đưa vào site: phần tử dùng dữ kiện còn null thì bỏ, như luật cũ. Hình vẽ minh hoạ sản phẩm của design (SVG trong `scripts/demo-art/`) thay ảnh demo cũ.
84. **Bỏ IBM Plex Mono**: design không dùng chữ mono. Thêm Be Vietnam Pro 600, 700 và Barlow Condensed 700 (latin, vietnamese) từ @fontsource 5.3.0, kèm giấy phép OFL.
85. **`site.config.ts` không parse zod nữa** (sửa lỗi của mục 74): file này vào component client nên zod (khoảng 31 KB nén) lên mọi trang. Giờ chỉ ép kiểu; `check:data` kiểm `site.json` bằng `SiteDataSchema`, admin kiểm khi ghi.
86. **Trần JS Lighthouse 160 KiB lên 168 KiB**: Lighthouse đếm cả JS Next tải trước cho các link trong màn hình (`/san-pham`, trang chi tiết, khoảng 8 KB). JS của riêng trang chủ khoảng 159 KB. Đo 16/11: performance 1, accessibility 1, LCP 914 ms, CLS 0.
87. **Hiện dần khi cuộn được phép (nới luật 7 của plan)** theo yêu cầu chủ xưởng 16/11: `m-reveal` dùng CSS scroll-driven animation (`animation-timeline: view()`), không JS, chỉ cho thẻ sản phẩm, ô danh mục và khối "Ghé xưởng"; hero và khối đầu trang không có. Trình duyệt chưa hỗ trợ (Firefox trước 159) hoặc bật giảm chuyển động thì hiện tĩnh.
88. **View transition giữa trang**: dùng `<ViewTransition>` có sẵn trong React 19.3 (Next 16.4 không cần cấu hình), không thêm thư viện. Ảnh thẻ biến sang ảnh chính trang chi tiết (tên `anh-{mã}`), lưới lọc chuyển mượt khi đổi kết quả. Tên chỉ đặt ở lưới mà mỗi mã xuất hiện một lần (kệ nhóm trang chủ, trang danh sách, "Cùng nhóm"), vì hai phần tử trùng tên thì trình duyệt bỏ cả hiệu ứng. Lệnh chặn import `motion`, `gsap`, `aos` giữ nguyên.
89. **`m-pop`**: số đếm hỏi giá trên header và dấu tick "Đã thêm" nảy 200 ms khi đổi.
90. **Chuyển trang có hướng** (theo hướng dẫn view transitions của Next 16.4): `PageSlide` bọc nội dung từng `page.tsx` (trang chủ, danh sách, danh mục, chi tiết) trong `<ViewTransition>`; không đặt ở `template.tsx` vì template dựng lại khi đổi tham số lọc, làm ô lọc mất trạng thái, link gắn `transitionTypes`. Thẻ sản phẩm, ô danh mục, ô danh mục con là `nav-forward` (trượt sang trái), breadcrumb là `nav-back` (trượt sang phải). Nút Back của trình duyệt và đổi tham số lọc không trượt. Header nằm ngoài khung nên đứng yên; không đặt `view-transition-name` cho header vì phần tử có tên mất cú bấm trong lúc hiệu ứng chạy. `FilterContext` bỏ qua URL do chính nó ghi, vì URL về trễ hơn state khi view transition đang chạy.
91. **Bảng lọc trên điện thoại trượt vào từ cạnh phải** (`m-drawer`, `@starting-style` và `transition-behavior: allow-discrete`). Viết `transition-*` tách lẻ vì luật stylelint cấm chữ `all` trong `transition` cũng bắt nhầm `allow-discrete`.
92. **Danh sách hỏi giá**: mỗi hàng là một `<ViewTransition>` đặt tên theo mã; mẫu bỏ trượt sang phải, mẫu mới trượt vào từ trái, hàng còn lại dồn lên. Danh sách đọc `useDeferredValue` vì store zustand đổi đồng bộ, không kích hoạt view transition.
93. **`m-reveal` mạnh hơn**: trượt 32px (trước 16px), so le theo vị trí trong nhóm 6 (`--lag` 0 đến 40% khoảng entry).
94. **Chế độ máy chủ (`CATALOGUE_SERVER=1`, Docker trên VPS)** theo yêu cầu chủ xưởng 16/11, thay cho hướng "v1 chỉ là site tĩnh": dữ liệu trong PostgreSQL (bảng `content`, mỗi bộ dữ liệu một dòng jsonb, vẫn kiểm bằng zod), `/admin` có đăng nhập (`admin_users`, `admin_sessions`), trang công khai render theo yêu cầu từ bản dữ liệu trong bộ nhớ (`src/lib/server/store.ts`). Không bật biến này thì mọi thứ như cũ: JSON trong `src/data`, trang tĩnh, `/admin` chỉ khi `pnpm dev`. Hướng dẫn: `docs/DEPLOY.md`.
95. **`site` là Proxy** (`site.config.ts`): ở chế độ máy chủ đọc thông tin xưởng từ store, để các file đang dùng `site.phone` không phải đổi sang async. Component client (`PhoneBar`, `MobileNav`) nhận `phone`, `zaloWholesale` qua props vì trên trình duyệt không có store. `metadata` phụ thuộc dữ kiện sửa được đổi thành `generateMetadata`.
96. **Ảnh tải lên ở chế độ máy chủ** nằm trong `UPLOAD_DIR` (volume), phục vụ qua route `/products/[file]`, `/workshop/[file]`; đường dẫn ảnh trong dữ liệu không đổi. Ảnh có sẵn trong `public/` vẫn do Next phục vụ trước.
97. **PGlite** (`@electric-sql/pglite`) là dependency để dev và unit test chạy được chế độ máy chủ không cần Docker (`DATABASE_URL=pglite://...`). Production dùng `pg`.
98. **Design V2** (artboard HomeV2, MobileHomeV2, HoiGia, HoiGiaMobile, Logo của artifact design, 17/11): năm kệ hàng gộp thành khối "Mẫu đang có tại xưởng" có tab theo nhóm (`ProductShowcase`, thẻ mọi nhóm render ở server, tab chỉ ẩn hiện); 3 bước hỏi giá xuống dưới khối mẫu; bỏ ô "Mới về" và hộp "Mua sỉ theo mã" ở hero, hero có hai nút Zalo và Gọi. Khối trang chủ cho `check:slop --production`: Hero, CategoryGrid, ProductShowcase, QuoteSteps, VisitWorkshop.
99. **Dữ kiện thật của xưởng** lấy từ design V2 (chủ xưởng ghi "là thật"): địa chỉ, giờ mở cửa, số chính có Zalo, hai số phụ, tên công ty, mã số thuế. Thêm vào `site.json` các trường `legalName`, `taxCode`, `contacts` (tối đa 4 người nghe máy), sửa ở /admin/xuong.
100. **Bật tắt giá theo từng sản phẩm** (`showPrice` trong products.json, mặc định bật; ô "Hiện giá" ở form sản phẩm). Tắt giá, hoặc chưa có giá, thì hiện "Liên hệ báo giá" thay cho "Giá theo số lượng".
101. **Logo A "Khối thép"** (`LogoMark`, SVG nội tuyến, màu qua token fill-*) thay ô vàng "TH"; `app/icon.svg` là favicon. Khối giảm chuyển động không xoá `transform` của phần tử trong SVG, vì logo dựng hình bằng transform.
102. **Danh sách hỏi giá là popup** (`QuoteDialog`, `<dialog>` gốc; điện thoại là tấm từ đáy). Mã popup tải lười khi mở lần đầu, dữ liệu mẫu lấy ở `/api/hoi-gia`, để không cộng JS vào mọi trang. Link tới `/hoi-gia` ở header, khối 3 bước, footer không tải sẵn (`prefetch={false}`): bấm là mở popup, trang `/hoi-gia` vẫn dùng chung `QuotePanel` cho lúc chưa có JS. Bỏ ô tên, nơi giao, chọn sỉ lẻ; thay bằng ô ghi chú. Nút trừ cộng: từ 100 mỗi lần 10. Nhãn nút "Copy danh sách, mở Zalo" (5 chữ, design viết 6).
103. **Bỏ bảng nhóm hàng khi rê chuột** (`CategoryMenu`): thanh nhóm hàng V2 chỉ là link. Footer không còn ký hiệu bản quyền (luật emoji bắt nhầm), ghi "{tên công ty}, {năm}".
104. **Ô tìm không điều khiển bằng state** (`SearchBox`, `defaultValue`): khách gõ trước khi trang gắn JS thì React không xoá chữ. `FilterContext` quay về `router.replace`: `history.replaceState` bị router của Next ghi đè lúc trang vừa tải.
105. **Bản đồ nhúng cuối footer** (`mapEmbedUrl`, chỉ nhận link `https://www.google.com/maps/embed`; ô admin nhận cả thẻ `<iframe>` và tự lấy src). iframe `loading="lazy"`, không tải tới khi cuộn gần footer. `mapUrl` là link địa điểm "Xưởng Sắt Thiện Hiền" chủ xưởng đưa, mọi nút Chỉ đường mở link này. Fixture e2e để `mapEmbedUrl` null để test không tải iframe của Google.

## Bán hàng và phiếu (M15, 27/11/2026)

Yêu cầu gốc là prompt "Tối ưu màn Bán hàng cho người lớn tuổi + Milestone 5 (Phiếu bán hàng)" viết cho repo `thien-hien-system` (NestJS + Prisma, đã xong M1 đến M4). Repo đó không có trên máy; chủ xưởng chọn làm phần bán hàng ngay trong catalogue (27/11/2026). Các mục dưới ghi chỗ khác so với prompt.

106. **Kiến trúc:** không NestJS, không Prisma. Bảng `customers`, `stock`, `orders`, `order_items`, `payments` thêm vào PostgreSQL sẵn có của chế độ máy chủ (`src/lib/server/sales/schema.ts`, chạy cùng `prepare` lúc khởi động); truy vấn SQL viết tay trong `src/lib/server/sales/`; ghi qua server action (`app/admin/_actions/sales*.ts`), đọc file qua route handler. Đổi tên theo repo này: Jest thành Vitest, `check:ui` thành `pnpm verify`, "implementation notes" là file này, "API e2e" chạy trong Playwright với bản build chế độ máy chủ, quyền ADMIN là mọi tài khoản `/admin` (repo chỉ có một loại tài khoản).
107. **M1 đến M4 bản gọn** (prompt coi là đã có, ở đây phải dựng): khách lẻ/sỉ, một "Khách lẻ" vãng lai sẵn trong database; đơn có dòng hàng, giảm giá, khoản trả ngay; thu nợ riêng; sổ nợ luỹ kế; huỷ đơn (trả hàng về kho, bỏ cả khoản trả ngay của đơn đó khỏi sổ); tạo lại từ đơn (`/admin/ban-hang?tu=<số>`); tồn kho đặt tay ở `/admin/kho`, bán tự trừ. Chưa có: phiếu nhập kho, sửa đơn đã lưu, trả hàng một phần, nhiều vai trò người dùng.
108. **Mặt hàng bán là sản phẩm của catalogue** (theo SKU, cả mẫu chưa có ảnh); giá bảng là `priceFrom`. Tên, đơn vị lưu vào dòng đơn lúc bán để đổi tên sản phẩm sau này không sửa phiếu cũ.
109. **Nợ** = tổng các đơn chưa huỷ trừ tổng khoản trả còn hiệu lực. Nợ cũ của một đơn tính các phát sinh có `created_at` nhỏ hơn của đơn; khoản trả ngay ghi cùng `created_at` với đơn nên không vào nợ cũ. Trả dư thành nợ âm, hiện "Trả dư".
110. **Giá gợi ý**: khách sỉ lấy giá đã bán cho chính khách đó lần gần nhất (giá thoả thuận), chưa có thì giá bảng; khách lẻ lấy giá bảng, chưa có giá bảng mới dùng giá lần trước. "Bán giống lần trước" và "Tạo lại từ đơn" dùng cùng quy tắc, không chép giá của đơn cũ; dòng phụ dưới ô đơn giá ghi "Lần trước bán: …" hoặc "Giá bảng: …".
111. **Khách quen**: Khách lẻ luôn đầu, rồi theo số đơn 60 ngày, thiếu thì thêm khách mới tạo gần đây (tối đa 8). **Hàng hay bán**: theo tổng số lượng 60 ngày, thiếu thì thêm mẫu nổi bật rồi các mẫu còn lại theo tên (tối đa 8). Khách sỉ chọn xong mặc định "Chưa trả", khách lẻ mặc định "Trả đủ".
112. **Đường dẫn**: màn bán ở `/admin/ban-hang`, `/admin/don-hang`, `/admin/khach-hang`, `/admin/kho` (dưới khu quản trị có đăng nhập) thay cho `/ban-hang`, `/don-hang`. Trang phiếu trơn là `/phieu/[id]` thay cho `/don-hang/[id]/phieu`, vì mọi trang dưới `/admin` dùng layout có menu và chuyển sang trang đăng nhập, Chromium không chụp được. Màn phiếu sau khi chốt là `/admin/don-hang/[id]?moi=1` (xem trước bằng chính component `Receipt`, có bốn nút). API giữ tên của prompt: `/api/orders/:id/receipt.pdf`, `receipt.png`; Excel ở `/api/export/khach-hang.xlsx`, `/api/export/khach-hang/<id>.xlsx`, `/api/export/don-hang.xlsx?<bộ lọc>`.
113. **Nhãn nút "Xong, in phiếu"** thay cho "Xong — In phiếu": check-slop cấm dấu gạch dài. Thêm động từ cho khu bán hàng vào `rules/button-verbs.json`: in, xong, trả, chưa, đổi, bán, chọn, thu, nhập, về, tiếp. Nút trừ, cộng số lượng là ký hiệu "−", "+" to 56px có tên đọc "Bớt 1 cái", "Thêm 1 cái"; mọi nút khác có chữ.
114. **Token mới** (có trong `design/tokens.json`): chữ `sale` 18/28, `sale-lg` 22/30, `sale-total` 30/36; màu `warning-surface` `#fff4cc` cho cảnh báo không chặn (viền accent, chữ ink); container `a5` 148mm. `Button` thêm cỡ `sale` (48px) và `xl` (56px). Utility mới trong `globals.css`: `num-end` (cột số canh phải, chữ số cùng bề rộng; luật cấm `text-right` vẫn giữ cho phần còn lại), `receipt-page` (trang in tên `phieu` khổ A5 dọc lề 8mm, chỉ áp cho phiếu), `stamp-cancelled` (dấu ĐÃ HUỶ chéo). `bar-bottom` được phép trong `SaleBar.tsx` (thanh chốt đơn dính đáy).
115. **Cấu hình xưởng cho phiếu (B5)**: không tạo bảng settings. Thêm `bankBin`, `bankAccount`, `bankAccountName` vào `site.json`/bảng `content` (mặc định null nên database cũ không lỗi) và form `/admin/xuong`. Tên xưởng in trên phiếu là `legalName`, địa chỉ, điện thoại lấy từ thông tin xưởng sẵn có; logo là `LogoMark` sẵn có, không có ô "logo URL". Ba trường ngân hàng không ra trang công khai.
116. **VietQR** tự sinh trong `packages/shared/src/vietqr.ts` (EMVCo TLV, GUID NAPAS `A000000727`, dịch vụ `QRIBFTTA`, CRC-16/CCITT-FALSE), vẽ bằng `qrcode`. Số tiền là phần còn thiếu của chính đơn (tổng trừ khách trả), nội dung là số phiếu `PH000123`. Chưa đối chiếu bằng app ngân hàng thật: CRC đã kiểm với giá trị chuẩn và bằng cách tính độc lập (Python `binascii.crc_hqx`).
117. **PDF, PNG**: `playwright-core` mở `/phieu/[id]` bằng Chromium headless, một trình duyệt dùng chung cả tiến trình, mỗi yêu cầu một context rồi đóng, tối đa 2 cùng lúc, 20 giây mỗi lần; PDF theo `@page phieu` (A5), PNG chụp phần tử phiếu ở deviceScaleFactor 2. Chromium gọi thẳng `http://127.0.0.1:$PORT` (đặt `RECEIPT_ORIGIN` nếu khác). Quyền vào trang phiếu: token HMAC-SHA256 cho đúng một đơn, hạn 60 giây, gửi qua header `x-th-receipt`; khoá ký sinh ngẫu nhiên mỗi lần khởi động tiến trình (một tiến trình vừa ký vừa kiểm nên không cần biến môi trường; chạy nhiều tiến trình sau load balancer thì phải chuyển sang khoá chung).
118. **Docker**: stage `run` cài `chromium-headless-shell` khớp `playwright-core` 1.65.0 kèm thư viện hệ thống và `fonts-noto-core`. Máy này không có Docker nên image chưa build và chưa chạy thử; PDF, PNG mới chạy thật trên Windows (dev và bản build chế độ máy chủ của e2e).
119. **Thư viện thêm**: `qrcode` (vẽ QR không cần mạng, nhỏ, không phụ thuộc), `playwright-core` (Chromium chụp phiếu; đã có `@playwright/test` cùng phiên bản cho e2e), `exceljs` (Excel theo yêu cầu prompt). Dev: `@testing-library/react`, `@testing-library/dom`, `jsdom` cho test RTL (`// @vitest-environment jsdom` theo từng file, các test khác vẫn chạy môi trường node). Ba thư viện chạy ở máy chủ nằm trong `serverExternalPackages`.
120. **E2E bán hàng** riêng: `playwright.sales.config.ts`, build chế độ máy chủ vào `.next-sales` (biến `CATALOGUE_DIST_DIR`), PGlite trong bộ nhớ, cổng 4320, một worker (một database chung), hai cỡ 390×844 và 1280×800, kiểm axe, không cuộn ngang, vùng chạm 44px bằng `expectPageBasics` có sẵn. Teardown dọn cả cổng 4310 và 4320.
121. **Số lần chạm đo được** (e2e, 27/11/2026): đơn 3 món cho khách quen là **6 lần chạm** ở cả 390×844 và 1280×800 (chọn Khách lẻ, chạm 3 mặt hàng, "Trả đủ", "Xong, in phiếu"); với Khách lẻ, "Trả đủ" đã bật sẵn nên tối thiểu là 5. Mục tiêu ≤ 8.
122. **Câu hỏi còn mở**: (a) máy in ở xưởng in được khổ A5 không, hay in A4 rồi cắt; (b) chủ xưởng có muốn giá gợi ý cho khách sỉ là giá lần trước (như mục 110) hay luôn giá bảng; (c) cần sửa đơn, trả hàng một phần không (chưa làm; phiếu nhập kho đã làm ở M16); (d) VietQR cần quét thử bằng app ngân hàng thật với số tài khoản thật trước khi in cho khách; (e) Docker image có Chromium chưa build lần nào.
123. **B5 không có `GET/PUT /api/settings`**: ba trường ngân hàng sửa qua form `/admin/xuong` (server action, kiểm phiên như mọi form quản trị); không có API JSON riêng.
124. **Khách vãng lai phải trả đủ** (kiểm ở cả màn bán và máy chủ): "Khách lẻ" dùng chung không có sổ nợ để thu lại, nên trả thiếu thì báo cạnh ô Khách trả; muốn ghi nợ thì chọn hoặc thêm tên khách. Khách lẻ có tên vẫn ghi nợ được.
125. **Chống lưu trùng**: lưu xong thì nút chốt giữ "Đang lưu" tới khi sang màn phiếu; gửi lỗi (mất mạng, hết phiên) thì báo trên thanh chốt, đơn còn nguyên, bấm lại được. Trang đơn, khách, kho tự gọi `requireAdmin` (không dựa vào layout); e2e kiểm cả request RSC khi chưa đăng nhập.

### Trạng thái

| Phần | Trạng thái | Kiểm bằng |
|---|---|---|
| M1 đến M4 bản gọn (khách, đơn, thanh toán, sổ nợ, kho) | Xong | `sales-db.test.ts` (PGlite), e2e |
| A. Màn `/admin/ban-hang` cho người lớn tuổi | Xong | RTL `sale-screen.test.tsx`, e2e 390×844 và 1280×800, axe |
| Milestone 5 (B1 đến B6): phiếu A5, in, PNG, PDF, VietQR, số thành chữ | Xong | unit `so-thanh-chu`, `vietqr`, e2e PDF A5, PNG, bản in một trang |
| C. Excel khách, sổ nợ, đơn | Xong | unit `sales-excel.test.ts`, e2e số dòng |
| Docker image có Chromium | Xong | workflow `docker.yml`, mục 155 |
| VietQR quét bằng app ngân hàng thật | Chưa thử | cần số tài khoản thật |
| `pnpm lhci` | Không chạy lại | không đổi trang công khai |
| M16 phiếu nhập kho, lịch sử kho | Xong | `stock-receipts-db.test.ts` (PGlite), e2e `kho.spec.ts` 390×844 và 1280×800, axe |
| CRM: khách, công nợ, kho, hoá đơn, sản phẩm lên web | Xong trên máy, chưa chạy với PostgreSQL thật | `crm-db`, `migrations` (nâng từ M15, M16), `aging` (PGlite), e2e `crm.spec.ts` 390×844 và 1280×800, axe |
| Quy cách mặt hàng, nhập và xuất Excel | Xong trên máy | `quy-cach`, `product-import` (xuất rồi nhập lại không đổi gì), e2e `nhap-excel.spec.ts` 390×844 và 1280×800, axe |

## Kho: phiếu nhập và lịch sử (M16, 01/12/2026)

126. **Phiếu nhập kho** ở `/admin/kho/nhap` (người làm chọn trong các phần còn thiếu của mục 107). Chọn hàng bằng chính lưới chạm và ô tìm của màn bán hàng (`ProductPicker`), gõ số lượng (số lẻ tới 3 chữ số), giá nhập mỗi đơn vị không bắt buộc, nơi nhập và ghi chú không bắt buộc. Lưu là cộng tồn ngay trong một transaction; tên, đơn vị lưu vào dòng phiếu lúc nhập như dòng đơn (mục 108). Số phiếu `PN000001`. Lưới chọn nhanh: hàng nhập gần đây trước, thiếu thì mẫu nổi bật rồi theo tên. Ô giá điền sẵn giá nhập lần gần nhất (bỏ lần không ghi giá).
127. **Huỷ phiếu nhập** (nhập nhầm) ở `/admin/kho/phieu-nhap/[id]`: giữ phiếu để tra, trừ lại đúng số đã cộng. Có hỏi lại như huỷ đơn, vì không nằm trong luồng bán. Không có sửa phiếu nhập: nhầm thì huỷ rồi nhập phiếu khác.
128. **Đếm kho có ghi lại**: lưu số tồn ở trang Kho ghi một dòng `stock_counts` (số trước, số sau, người ghi) khi số đổi; lưu cùng số thì không ghi.
129. **Lịch sử mặt hàng** ở `/admin/kho/mat-hang/[sku]`: ghép từ bảng có sẵn (phiếu nhập, đơn bán, lần huỷ đơn, huỷ phiếu nhập, đếm kho), không thêm bảng "xuất nhập" riêng, nên đơn bán trước M16 vẫn hiện đủ. Lần huỷ lấy giờ `cancelled_at`. Đếm kho trước M16 không có trong lịch sử vì lúc đó chưa ghi.
130. **Giá nhập chưa dùng để tính lãi**: chỉ lưu và hiện trên phiếu. Báo cáo lãi lỗ cần quyết định cách tính giá vốn (lần nhập gần nhất hay bình quân), để lại sau.
131. **E2E trên máy không có Chromium của Playwright 1.65**: chạy bằng config tạm trỏ `launchOptions.executablePath` và `CHROMIUM_PATH` tới Chromium có sẵn trên máy; không commit config đó.

## Trang quản lý tách thành ứng dụng riêng (23/12/2026)

132. **`apps/admin`** theo yêu cầu chủ dự án: toàn bộ `/admin`, `/dang-nhap`, `/phieu/[id]`, API phiếu và Excel rời `apps/catalogue`. Thay các mục 73, 75, 94, 112, 120 ở phần đường dẫn: `/admin/ban-hang` thành `/ban-hang` trên cổng 4311 (dev) hoặc `quanly.<tên miền>` (VPS). Địa chỉ `/admin/...` cũ được chuyển hướng ở Caddy và khi `pnpm dev`.
133. **Phần dùng chung để ở catalogue**, khai trong `exports` của `package.json`, không tách thêm package: trang quản lý sửa đúng nội dung và dùng đúng design token của catalogue nên catalogue là nơi giữ bản gốc.
134. **Trang khách nhận bản sửa bằng cách hỏi database mỗi 2 giây** (`watchStore`), vì hai ứng dụng là hai tiến trình nên không nạp lại trực tiếp được như trước. Database lỗi hoặc dữ liệu sai thì trang khách giữ bản đang có.
135. **Trang khách không còn tạo bảng tài khoản, bảng bán hàng**, không cần `ADMIN_USERNAME`, `ADMIN_PASSWORD`, không cài Chromium trong image.
136. **Docker chưa build thử**: môi trường làm việc không có Docker. Bản standalone của hai ứng dụng đã chạy thử trực tiếp bằng Node.

## CRM: khách, công nợ, kho, hoá đơn, sản phẩm (24/12/2026), đưa sang `apps/admin` (25/12/2026)

137. **Migration** thay cho `CREATE TABLE IF NOT EXISTS` ở `apps/admin`: `src/lib/server/migrations/`, bảng `schema_migrations`, tự chạy khi trang quản lý khởi động, trong cùng transaction và khoá với `prepare` của trang khách nên lỗi giữa chừng thì không đổi gì. Bước đã merge thì không sửa, chỉ thêm bước mới. Các lệnh trong một bước ngăn nhau bằng dấu chấm phẩy, không đặt dấu chấm phẩy trong thân lệnh. Bảng `content` vẫn do `catalogue/server/db` tạo.
138. **Một sổ kho duy nhất** (thay mục 128, 129): tồn là tổng các phát sinh trong `stock_moves` (tồn ban đầu, xưởng làm ra, mua về, huỷ phiếu nhập, bán, trả về do huỷ đơn, đếm lại kho). Bỏ bảng `stock` và `stock_counts`. **Mọi lần nhập là một phiếu nhập** của mục 126, thêm nguồn hàng "Xưởng làm ra" hoặc "Mua về"; chỉ hàng mua về mới hỏi giá nhập, nơi nhập; phiếu nào cũng huỷ được và ghi cả người huỷ. Khi nâng cấp, lịch sử cũ được dựng lại từ phiếu nhập, đơn, lần huỷ, lần đếm; phần còn chênh với số tồn đang có thành dòng "Tồn ban đầu", nên tồn trước và sau nâng cấp bằng nhau (`migrations.test.ts` thử từ bản M15 và M16). Danh sách phiếu nhập chuyển sang trang riêng `/kho/phieu-nhap`; đếm lại kho nằm ở trang từng mặt hàng `/kho/mat-hang/[sku]`.
139. **Nợ cũ từ sổ tay** là hai trường trên khách (số tiền, ngày chốt), không phải "đơn giả": doanh thu tháng đầu không bị sai. Vào nợ của khách, sổ nợ, phiếu và Excel.
140. **Tuổi nợ**: khoản trả ngay trừ vào chính đơn đó; tiền trả nợ riêng và phần trả dư trừ vào khoản cũ nhất trước. Ba nhóm: trong 30 ngày, 31 đến 60, trên 60. Tính lúc xem, không lưu.
141. **Hoá đơn**: app không phát hành hoá đơn điện tử (việc đó cần nhà cung cấp được cơ quan thuế chấp nhận). App chỉ theo dõi: đơn chờ xuất, số, ngày, số tiền, file PDF. File nằm ở `UPLOAD_DIR/invoices`, chỉ `/api/hoa-don/[id]` đọc sau khi kiểm đăng nhập. Bỏ hoá đơn ghi nhầm thì giữ dòng và file cũ trong database để tra.
142. **`showOnWeb`** trên sản phẩm (mặc định bật): một danh sách sản phẩm dùng cho cả xưởng và trang web; tắt thì chỉ bán trong khu quản trị. Vẫn cần có ảnh mới lên web. Mã đã có đơn hoặc phát sinh kho thì không đổi, không xoá được, vì sổ nối theo mã.
143. **Mức tồn tối thiểu** nằm ở bảng `stock_minimums` theo mã, không thêm vào `ProductSchema`: đây là số nội bộ, không được lọt ra trang công khai.
144. **`Input`, `Select`, `Textarea` có thêm `big`** (chữ 18px, ô 56px) cho khu xưởng; mặc định không đổi nên form trang web giữ nguyên.
145. **Chưa làm ở đợt này**: nhiều tài khoản, nhật ký thao tác riêng (mới ghi người làm trên đơn, phát sinh kho, khoản thu, huỷ đơn, hoá đơn, ghi chú), chi tiêu. Xem `../../docs/PLAN-VAN-HANH.md`.
146. **Quy chuẩn mặt hàng tự đặt** (chủ dự án: "Tự thêm luôn", không gửi mẫu master data). Mã `TH-` rồi 2 chữ nhóm và số, ví dụ `TH-PN07`, như đang dùng, để trống thì cấp số kế tiếp của nhóm; tên không trùng nhau vì phiếu chỉ in tên; vật liệu, bề mặt gõ kiểu nào cũng về đúng cách viết đang dùng. Vẫn 5 đơn vị tính. Nằm ở `apps/admin/src/lib/admin/standards.ts`.
147. **Quy cách nhập thành từng ô** (đường kính, khổ ngang, dài, dày, vật liệu, bề mặt, khối lượng, đóng gói). Bảng thông số, bộ lọc, dòng ngắn trên thẻ và mô tả đều sinh từ các ô này, thay cho việc gõ cùng một số ở 3 chỗ. **Không đổi `ProductSchema`**: `readSpec` đọc ngược từ dữ liệu đã lưu, nên dữ liệu cũ và trang công khai không phải sửa. Dòng thông số viết tay ("Theo yêu cầu") vẫn được giữ và được ưu tiên hiện.
148. **Nhập mặt hàng từ Excel** ở `/san-pham/nhap` (không phải `/admin/nhap-du-lieu` như plan V4.1, vì mới có mặt hàng). Hai bước: xem trước rồi mới ghi; còn một dòng sai thì không ghi dòng nào. Bước ghi tính lại từ đầu trên máy chủ, dữ liệu vừa bị người khác sửa thì cho xem lại. Ô trống giữ như cũ nên **không xoá được giá trị bằng Excel**, phải sửa trong form. Ngoại lệ là ba cột kích thước: một ô có số thì ô trống còn lại coi như không có (đổi từ khổ ngang sang đường kính), cột không có trong file thì giữ. Mẫu vắng mặt trong file không bị xoá. Ảnh vẫn thêm từng mẫu trong form.
149. **Chặn đổi đơn vị tính** của mã đã có đơn hoặc phát sinh kho, cả ở form lẫn khi nhập Excel: 50 tấm không thể thành 50 kg.
150. **Chưa nhập được từ Excel**: khách kèm nợ cũ, tồn ban đầu. Hiện nhập khách ở `/khach-hang`, tồn ở `/kho/nhap`.
151. **Trang khách không biết gì về phần này** ngoài `showOnWeb`: hàng ẩn bị lọc ở `createCatalog`. Vì là hai tiến trình, e2e của trang quản lý chỉ kiểm trạng thái "Đang hiện", "Đang ẩn" và địa chỉ link sang trang khách; việc lọc kiểm bằng `catalog.test.ts`, việc nhận bản sửa kiểm bằng `store.test.ts`.

## Vận hành: tài khoản, nhật ký, chi tiêu, Docker, sao lưu (25/12/2026)

152. **Tài khoản** (plan V2): mọi tài khoản có quyền như nhau, không có cột tên hiển thị. Phiên cố định 90 ngày thay cho phiên tự gia hạn, vì server component của Next không ghi được cookie; bù lại đổi mật khẩu hay tắt tài khoản thì phiên hết hiệu lực ngay. Không ai tự tắt được tài khoản mình, và luôn còn một tài khoản bật. Chưa chặn dò mật khẩu theo IP, chỉ có theo tên đăng nhập.
153. **Nhật ký** (plan V1.3): `detail` là một câu chữ, không phải `jsonb`, vì chỉ để người đọc. Ghi sau khi việc đã lưu; ghi nhật ký lỗi thì báo ra log máy chủ, không làm hỏng việc chính. Nhập sai mật khẩu cũng được ghi, nhưng chỉ khi tên đăng nhập có thật: người gõ nhầm mật khẩu vào ô tên thì mật khẩu không lọt vào nhật ký. Chưa ghi: ghi chú khách, mức tồn tối thiểu, ảnh, đánh dấu đơn chờ hoá đơn.
154. **Tổng kết tháng** (plan V6): "thu trừ chi" là tiền vào trừ tiền ra, không phải lãi. Tiền hàng trên phiếu nhập kho không tự cộng vào chi, vì có thể đã ghi ở trang Chi tiêu; trang ghi rõ điều này. Nợ của khách là số hôm nay, không phải số cuối tháng đang xem.
155. **Docker đã chạy thật** (thay mục 118, 136): lần chạy đầu với PostgreSQL 17 lộ một lỗi mà e2e không thấy, phiếu PDF và PNG trả 503 vì bản standalone thiếu `browsers.json` của `playwright-core`. Đã khai cả gói trong `outputFileTracingIncludes`. Workflow `docker.yml` dựng stack, bán thử một đơn, tải PDF, sao lưu rồi khôi phục.
156. **Sao lưu** (plan V3.3): `pg_dump -Fc` và `tar` trong một thư mục theo giờ, giữ 14 bản; khôi phục tự sao lưu trước. Chưa tự chép ra ngoài VPS.

## Design system của trang quản lý (25/12/2026)

157. **Trang quản lý có design riêng** (thay phần giao diện của mục 133): chủ dự án đưa một design system có sẵn để dùng lại. Áp cho `apps/admin`, vì nó viết cho màn hình quản lý; trang khách giữ nguyên design 3. Bảng quy đổi và cách ghép trang ở `apps/admin/design/README.md`. Hai app chung font Be Vietnam Pro, logo Thiện Hiền và mẫu phiếu.
158. **Khác chuẩn gốc vì người dùng lớn tuổi**: chữ thân 18px thay cho 14 đến 15, ô nhập cao 56, viền ô nhập đậm hơn (chuẩn gốc chỉ đạt tương phản 1,33:1), ô chọn và ô ngày dùng của trình duyệt. Bộ component gốc cần React gắn trên `window` nên không nhúng; dựng lại bằng component của app, không thêm thư viện, icon là SVG nằm trong code.
159. **Màu đỏ có hai nghĩa**: nền đỏ là nút chính và mục menu đang mở, chữ đỏ đậm là nợ, lỗi, huỷ, xoá. Nút huỷ, xoá luôn là nút viền.
160. **Thêm và sửa ở trang riêng**: thêm `/khach-hang/moi`, `/khach-hang/[id]/sua`, `/tai-khoan/moi`; trước đây hai form này mở ngay trong trang danh sách và trang khách. Nhập nhanh khách mới trong màn bán hàng giữ nguyên. Khách vãng lai không có trang sửa.
161. **Phiếu in** giữ nguyên bố cục, cỡ chữ; mực đổi từ đen sang xanh đen rất đậm theo `ink` của trang quản lý, in ra gần như không phân biệt được.
162. **Lỗi có từ trước, sửa luôn**: số điện thoại hoặc tên người nghe máy sai ở trang Thông tin xưởng làm form không lưu mà không báo gì; giờ báo ngay tại ô của đúng người đó.
163. **`rules/button-verbs.json`** thêm động từ "sửa". `Button`, `Input` cỡ lớn (`xl`, `sale`, `big`) của trang khách không còn được trang quản lý dùng; để lại, dọn ở lần sửa trang khách kế tiếp.
164. **Đầu trang, menu, thanh lưu dính theo màn hình và thẻ có bóng nhẹ**, khác luật chung cấm `sticky` và `shadow-*`. Chỉ có qua các utility đặt tên trong `apps/admin/src/app/globals.css` (`head-bar`, `side-rail`, `bar-save`, `lift-card`, `lift-footer`); ESLint vẫn chặn viết thẳng class gốc trong component.

## Trang chủ 3D (25/12/2026)

Chủ dự án yêu cầu tìm web xây dựng, trang trí, thiết kế có 3D và motion graphic mượt rồi đưa lên trang chủ của khách. Đã mở xem: Q Industrial (vật 3D xoay theo cuộn), Armory (tách rời từng bộ phận), Edelstahlschlosserei (xưởng cơ khí, vật thép cạnh chữ và nút), Métaltek (mặt cắt tấm tôn nhiều lớp). Chỉ lấy cách kể, không lấy hình, chữ hay mã.

165. **Hero là cánh cửa sắt 3D** (`GateScene`, `GateArt`, `GateScene.module.css`) thay ô ảnh kho hàng: ráp từ đúng bốn nhóm hàng, mở trang thì cửa khép lại, cuộn thì tháo rời theo thứ tự pano, bản lề, tôn, mâm. Mỗi món có link nhóm hàng với vạch vàng chạy đầy theo; rê chuột vào link thì món đó ngả vàng. Ảnh kho hàng vẫn hiện ở khối "Ghé xưởng" và trang giới thiệu; ghi chú ảnh ở trang quản lý sửa theo.
166. **Làm bằng CSS thuần** (`preserve-3d`, scroll-driven animation), không WebGL, không thư viện: các web mẫu chạy canvas, video hoặc GSAP, trong khi trang chủ có trần JS 168 KiB và luật cấm thư viện chuyển động. Độ dày của thép là cùng một hình SVG chồng nhiều lớp, tô mặt phẳng ba tông như logo khối thép.
167. **Hình học và chuyển động của cảnh nằm trong CSS module riêng**, khác luật "mọi chuyển động ở `globals.css`": khoảng 400 dòng chỉ trang chủ dùng, `globals.css` thì trang nào cũng tải, kể cả trang quản lý. `position: sticky` của hero cũng nằm ở đó.
168. **Hero đứng yên thêm 560px cuộn** trên máy tính cao từ 720px để xem cửa tháo rời; chữ và hai nút vẫn trong màn hình. Điện thoại không giữ hero lại, cửa tháo rời trong lúc cảnh trôi qua, nên trang không dài thêm vì hiệu ứng. Bật giảm chuyển động hoặc trình duyệt chưa có scroll-driven animation thì cửa đứng yên, ráp nguyên.
169. **Lỗi có từ mục 87**: ảnh trong `m-reveal` chưa bao giờ mờ dần, vì `view()` đặt trên ảnh đo theo ô ảnh `overflow: hidden` chứ không theo trang. Giờ ảnh dùng mốc cuộn của khối (`--reveal`) và dựng đứng dần lên trong không gian 3D. Bản in bỏ mọi hiệu ứng, nếu không ảnh chưa cuộn tới sẽ in ra trống.
170. **Thêm `m-draw`** (vạch vàng dưới tiêu đề khối kéo dài) và **`m-flip`** (ô số của ba bước hỏi giá lật lên); `m-zoom` nghiêng ảnh theo phối cảnh khi rê chuột (điện thoại không có, vì chạm xong ảnh sẽ kẹt ở dáng nghiêng). Chữ, link và nút không bị xoay hay đổi độ mờ, để tương phản và vùng chạm 44px luôn đúng.

## Cửa 3D xoay bằng tay (25/12/2026)

Chủ dự án duyệt thêm thư viện để khách xoay được cửa ở hero.

171. **Thêm `three` 0.187.0** (và `@types/three`), khác luật "không thêm thư viện chuyển động". Bản 0.188.0 mới ra 4 ngày nên chưa lấy. Chỉ `gate-model.ts` (dựng khối) và `gate-view.ts` (vẽ) được import, ESLint chặn chỗ khác.
172. **three.js chỉ tải khi khách đưa chuột vào cửa, kéo ngang hoặc bấm nút xoay** (khoảng 145 KB). Mở trang vẫn là cửa CSS của mục 165, JS lượt đầu tăng khoảng 1,1 KB, còn dưới trần 168 KiB khoảng 0,8 KB nên trần giữ nguyên. Máy không có WebGL thì ở lại cửa CSS và nút xoay ẩn đi.
173. **CSS vẫn là nơi duy nhất quyết định cỡ, góc nhìn, quãng tháo rời và màu khi rê chuột**: bản WebGL dùng cùng số đo px và đọc lại các giá trị đó mỗi lần vẽ, nên hai bản trùng cạnh nhau và chỉnh một chỗ là đủ. Vì vậy cảnh CSS bị ẩn chứ không gỡ. `scale` của cảnh đổi thành `scale3d` để độ sâu hai bản bằng nhau.
174. **Kéo dọc trên điện thoại vẫn là cuộn trang** (`touch-action: pan-y`) và không tải gì, không có phóng to bằng lăn chuột hay chụm tay. Có hai nút "Xoay cửa sang trái", "Xoay cửa sang phải" cho người không kéo được và cho bàn phím. Giảm chuyển động thì xoay ngay, không trôi theo đà.
175. **Mặt tròn (trụ, cối, cánh hoa) sáng tối dần theo đèn**, khác luật tô phẳng ba tông: để xoay thì thấy ánh thép. Mặt phẳng vẫn một tông. Bản in dùng cửa CSS.

## Màn bán hàng kiểu quầy (25/12/2026)

Chủ dự án đưa ảnh màn bán hàng của một phần mềm quầy và muốn bố cục như vậy, giữ design system của trang quản lý. Thay bố cục "Khách, Hàng, Tiền xếp dọc" của mục 106 đến 125; các luật cho người lớn tuổi (chữ 18px, nút có chữ, lỗi cạnh ô, không hỏi lại) giữ nguyên.

176. **Màn bán hàng có khung riêng** (`src/app/(quay)/ban-hang`), không có menu trái: đầu trang là nút menu, ô tìm hàng, các đơn đang mở. Từ 1024px trang vừa khít màn hình, bên trái là các dòng của đơn, bên phải là khách, tiền và nút chốt, mỗi bên tự cuộn. Dưới 1024px xếp dọc theo thứ tự Khách, Hàng, Tiền; cuộn xuống thì ô tìm dính lại trên cùng, nút chốt dính dưới đáy.
177. **Tối đa 4 đơn mở cùng lúc**, mỗi đơn giữ khách, hàng, tiền riêng (`src/lib/sales/sale-book.ts`). Nháp trong localStorage lên bản 2, vẫn đọc được bản 1. "Tạo lại từ đơn này" và "Bán cho khách này" mở thành đơn mới cạnh đơn dở, trước đây đè lên. "Bỏ đơn này" không hỏi lại mà cho lấy lại đơn vừa bỏ.
178. **Khách đưa dư là thối lại**: đơn chỉ ghi đúng số cần trả, màn hình hiện "Tiền thừa trả khách". Trước đây phần dư luôn thành nợ âm (mục 109), kể cả với Khách lẻ dùng chung. Khách có sổ nợ thì người bán chọn được "Trừ vào nợ" để giữ cách cũ. Có nút số tiền chẵn tròn 10, 50, 100, 500 nghìn.
179. **Chọn hàng trước rồi mới chọn khách** cũng ra đúng giá: có khách thì các dòng chưa tự gõ giá được điền lại theo mục 110, dòng đã gõ giá thì giữ.
180. **Cách trả** là Tiền mặt hoặc Chuyển khoản, ghi vào `payments.method` (migration 004), in trên phiếu. Đơn cũ và khoản thu nợ riêng để trống. Không có "Thẻ" vì xưởng chưa nói có máy quẹt thẻ.
181. **Ghi chú đơn in trên phiếu**. Cột `orders.note` có từ M15 nhưng chưa có chỗ nhập và chỗ hiện.
182. **Không làm theo ảnh mẫu**: bảng giá, bán giao hàng, nút quét mã vạch (chưa có dữ liệu hay nghiệp vụ phía sau, không đặt nút không chạy). Ô tìm nhận Enter và ưu tiên đúng mã hàng.
183. **Chạm nút chọn nhanh số tiền thì cụm nút tự kéo lên khỏi thanh chốt** (`PaymentBox`): lúc đó thanh chốt cao thêm một dòng "Tiền thừa trả khách" và hai nút "Trả lại khách", "Trừ vào nợ" hiện ra bên dưới, không kéo thì chúng nằm khuất dưới thanh chốt, ở 1280×800 lẫn trên điện thoại. Gõ tay vào ô Khách trả thì không tự cuộn.

## Hai cỡ chữ của trang quản lý (26/12/2026)

Chủ dự án muốn giao diện thường theo đúng cỡ chữ của design system, và có bố cục riêng cho người lớn tuổi.

184. **Cỡ thường là mặc định, chữ lớn là lựa chọn của từng máy**: trước đây cả trang quản lý dùng một cỡ phóng to (mục 157 đến 164). Cỡ thường lấy đúng design gốc; cỡ phóng to cũ thành chế độ chữ lớn, chữ phụ đậm hơn. Nhớ bằng cookie chứ không theo tài khoản, vì người nhà có thể dùng chung tài khoản trên nhiều máy.
185. **Chữ lớn đổi cả bố cục**: trang chủ mở đầu bằng sáu ô việc hay làm, bỏ khối "Trang web"; menu còn sáu mục, phần còn lại trong "Mục khác". Không bớt chức năng nào.
186. **`setTypeSize` không gọi `assertAdmin`**: trang đăng nhập cũng cần nút này và nó chỉ đặt cookie cỡ chữ cho chính người bấm.
187. **Tổng tiền ở màn bán hàng 24px**, lớn hơn số liệu 20 của design gốc: đây là con số người bán đọc cho khách.

## Trưng bày sản phẩm (26/12/2026)

Chủ dự án muốn có trang trưng bày sản phẩm và tự sắp được từ trang quản lý.

188. **Trang `/trung-bay`** (ngoài plan mục 5): các bộ chủ xưởng tự xếp (`showcase.json`, sửa ở trang quản lý mục "Trưng bày"), sau đó từng nhóm hàng, 5 mẫu mỗi nhóm. Ảnh là chính, không ghi giá. Chưa có bộ nào thì chỉ còn các nhóm hàng.
189. **"Đưa lên trang chủ" nay có tác dụng**: trước đây trang chủ luôn lấy 6 mẫu đầu file của mỗi nhóm, ô này chỉ đổi mẫu trong menu. Nay mẫu được tick đứng đầu nhóm ở trang chủ và trang trưng bày, rồi tới mẫu mới.
190. **Phóng to ảnh ở trang chi tiết**, khác design 3 ("không zoom, không lightbox"): hoa văn dập nhỏ, khách cần nhìn gần. Dùng `<dialog>` gốc, không thêm thư viện, ảnh lớn chỉ tải khi mở.
191. **Lật mẫu trước, mẫu sau** dưới ảnh trang chi tiết, theo đúng thứ tự trang danh mục khi chưa đổi cách sắp xếp. Đổi cách sắp xếp hay lọc ở danh sách thì hàng này không theo.
192. **Bảng mẫu `/bang-mau`** in khổ A4: chọn nhóm, có hoặc không có giá lẻ, lưu PDF bằng hộp in của trình duyệt nên máy chủ không phải dựng file. Ảnh ở đây tải ngay (`Photo eager`), nút in chờ đủ ảnh, vì ảnh lười sẽ in ra ô trống. Trang không đưa lên máy tìm kiếm.
193. **Mã hàng trong bộ trưng bày**: đổi mã hay xoá sản phẩm thì các bộ đi theo; mẫu đang ẩn hoặc chưa có ảnh vẫn nằm trong bộ nhưng khách không thấy.

## Tiện ích CRM (26/12/2026)

194. **Sổ tiền `/so-tien`**: tiền thu, chi của một ngày chia theo cách trả, kèm ô đếm két. Số đếm két không lưu: chỉ để đối chiếu tại chỗ, chưa có yêu cầu giữ lịch sử chốt két.
195. **Khoản thu không ghi cách trả đứng riêng**, không cộng vào tiền mặt: đó là các khoản ghi trước khi có ô chọn, cộng vào thì số trong két sẽ sai. Khoản chi chưa ghi cách trả nên ô "Đã chi bằng tiền mặt" điền sẵn cả ngày và sửa được.
196. **Tổng kết tháng** thêm bảng từng ngày và file Excel (plan V6). Dòng cuối của file là "Cả tháng", nên cộng cả cột sẽ ra gấp đôi.
197. **Dán tin Zalo thành đơn** (ngoài plan): đọc tin do trang khách soạn và tin khách tự gõ. Tên khớp nhiều mặt hàng, mã lạ thì nêu nguyên dòng để người bán tự tìm, không đoán. Tin không ghi số lượng thì để ô trống, không tự điền 1.
198. **Copy báo giá** là đoạn chữ soạn từ đơn đang mở, không lưu, không có số báo giá. Cần lưu và theo dõi báo giá thì làm bảng riêng, không dùng bảng `orders`: mọi phép tính nợ, kho, tổng kết đọc từ đó.
199. **Tìm nhanh `/tim`** tìm khách, mặt hàng, số phiếu cùng lúc. Nhân đó sửa lỗi tìm đơn chỉ quét 500 đơn mới nhất, đơn cũ hơn không ra.

## Đăng nhập (26/12/2026)

200. **Chặn dò mật khẩu theo địa chỉ mạng** (plan V2 mục 5): 20 lần sai trong 10 phút, đếm chung mọi tên. Bỏ qua địa chỉ nội bộ, vì khi Docker không giữ được địa chỉ thật thì mọi người hiện ra cùng một địa chỉ và một kẻ dò sẽ khoá cả nhà. IPv6 tính theo dải /64. Lần thử được đếm trước khi so mật khẩu, để gửi nhiều lần cùng lúc không lách được.
201. **Phiên tự gia hạn**, thay phần "phiên cố định 90 ngày" của mục 152: cookie sống 400 ngày, hạn thật nằm trong database, còn dưới 60 ngày thì đặt lại đủ 90 ngày. Chỉ ghi database nên làm được trong server component. Ai còn mở trang quản lý thì không phải đăng nhập lại cho tới khi cookie hết 400 ngày.

## Nhập sổ sách từ Excel (26/12/2026)

202. **Ba trang nhập riêng thay cho một trang `/nhap-du-lieu`** (plan V4.1): khách ở `/khach-hang/nhap`, tồn đầu kỳ ở `/kho/dau-ky`, mặt hàng ở `/san-pham/nhap`, vì người dùng tìm ở đúng mục đó. Nhật ký là `khach.excel`, `kho.dau-ky`, `san-pham.excel` thay cho `nhap.<loại>`, để lọc theo Khách hàng hay Kho đều thấy. Hai bước xem trước rồi ghi dùng chung `import-step.ts`.
203. **Nhận khách theo tên có dấu và số điện thoại**: bỏ dấu thì Hùng và Hưng thành một người. Dòng không rõ là khách nào thì báo lỗi, không tự tạo khách mới. Số điện thoại, mã số thuế bị Excel bỏ số 0 đầu thì thêm lại.
204. **Cột "Đang nợ", "Công nợ" không được nhận làm nợ cũ**, trang nêu rõ tên cột bị bỏ: nợ hiện tại đã gồm đơn bán trong phần mềm, nhận vào là tính hai lần. Khách đã có đơn hoặc đã trả tiền thì không sửa nợ cũ bằng Excel.
205. **Tồn đầu kỳ bỏ qua mã đã có phát sinh** thay vì báo lỗi, để một mã đã bán không chặn cả file. File tải về điền sẵn đúng các mã còn lại; khi mã nào cũng có phát sinh thì nút ở trang Kho tự mất. Chữ "1.200" không rõ là một nghìn hai hay một phẩy hai nên bị báo lỗi, ô số thật thì nhận.

## Thêm hàng nhanh lúc bán (26/12/2026)

Chủ dự án muốn đang lập đơn mà gặp món chưa có thì thêm được ngay bằng tên, đơn giá, đơn vị; mã máy cấp, không ảnh, không lên trang khách.

206. **Hàng thêm nhanh là mặt hàng thật trong `products.json`**, không phải dòng chữ tự do trong đơn: bán lại, nhập kho, xem tồn, Excel, tìm kiếm dùng được ngay. Vì vậy `ProductSchema` nhận một dòng thông số (trước là hai), và luật "có kích thước hoặc độ dày" chỉ áp dụng cho hàng hiện trên web, ở cả form, Excel lẫn `check:data`. Đưa hàng này lên web thì phải bổ sung quy cách trước.
207. **Nhóm "Hàng khác", mã `TH-HK`**: form không hỏi danh mục. Tên bắt đầu bằng tên một nhóm thì vào nhóm đó ("Bản lề cối 25 ly" lấy mã `TH-BL`), còn lại vào "Hàng khác", nhóm này tự tạo khi cần. Đã bán thì mã không đổi được, nên đổi danh mục sau này vẫn giữ mã cũ.
208. **Giá gõ ở form thành giá lẻ của mặt hàng, ô "Hiện giá" tắt sẵn**: giá lúc bán có thể là giá riêng cho khách đó, không để tự hiện ra khi sau này đưa hàng lên web.
209. **Ghi danh sách sản phẩm có khoá**: danh sách là một dòng jsonb, trước đây mỗi lần sửa là đọc cả danh sách rồi ghi đè. Hai quầy cùng thêm hàng sẽ trùng mã hoặc mất món. Nay mọi chỗ ghi sản phẩm và danh mục (từng sản phẩm, nhập Excel, đổi hay xoá danh mục) đi qua `changeProducts`, `changeCategories`; hàng mới từ form được cấp mã lại trong lúc khoá. Bộ trưng bày, chính sách, thông tin xưởng vẫn ghi cả tệp như cũ vì chỉ sửa ở một trang.
210. **Mặt hàng chưa có phát sinh kho ghi "Chưa nhập kho"** ở màn bán hàng thay cho cảnh báo "Kho đã hết". Bán rồi mới nhập thì tồn là số âm như mục bán vượt tồn.
211. **Hỏi nhập kho sau khi bán** (chủ dự án yêu cầu ngày 26/12/2026): đơn vừa chốt làm kho âm thì trang phiếu hỏi "Nhập kho luôn cho đơn này?" (`StockPrompt`). Hỏi sau khi lưu đơn chứ không chặn giữa chừng, vì luồng bán không có hộp thoại xác nhận. Số nhập là phần còn thiếu, nhiều nhất bằng số trên đơn; hàng chưa nhập kho lần nào thì đúng bằng số trên đơn. "Nhập hàng xưởng làm" lập phiếu ngay, "Nhập hàng mua về" mở phiếu điền sẵn để ghi nơi nhập và giá. Chỉ hỏi ngay sau khi chốt (`?moi=1`), mở lại đơn cũ thì không hỏi.

## Danh sách dài (31/12/2026)

212. **Danh sách hiện dần 50 dòng, có số tổng và link "Hiện thêm".** Trước đây trang Đơn hàng vẽ cả 500 dòng rồi lặng lẽ cắt, file Excel cắt ở 5.000, hoá đơn ở 1.000, phiếu nhập và lịch sử kho ở 100, nên đơn cũ như thể không có. Nay `MoreRows` luôn nói "Đang hiện 50 trong 1.520 đơn"; số dòng nằm trên địa chỉ trang (`?dong=100`) nên mở một đơn rồi quay lại vẫn còn nguyên. Không chia trang 1, 2, 3 vì người dùng tìm bằng ô lọc chứ không nhớ số trang. File Excel lấy hết.
213. **Tìm đơn theo tên thì tìm khách trước.** SQL không so được chữ không dấu, nên bản cũ đọc mọi đơn lên rồi mới lọc. Nay lọc bảng khách (nhỏ hơn nhiều) ra mã khách, rồi để SQL lọc đơn, đếm và cộng tiền.
214. **Đơn của một khách mở từ trang khách** (`/don-hang?khach=...`): trang khách chỉ hiện 6 đơn gần nhất, "Xem hết đơn" dẫn sang danh sách đơn đã lọc sẵn. Khách lẻ không có sổ nợ nên trang của khách lẻ bỏ bảng sổ nợ: trước đây bảng đó vẽ mọi đơn bán lẻ từ trước tới nay. Còn số dư từ trước mục 178 thì bảng vẫn hiện.
215. **Trang hoá đơn chia hai nhãn "Chờ xuất" và "Đã xuất"** kèm số đếm, thay cho hai bảng nối nhau: việc phải làm nằm trên, tờ đã xuất cũ không đẩy nó ra khỏi màn hình.
216. **File Excel khách và công nợ theo đúng bộ lọc đang xem.** Trước đây lọc "Khách sỉ" rồi bấm tải thì vẫn ra hết. Trang và file dùng chung `list-filter.ts` nên không lệch nhau được.
217. **Tuổi nợ đếm theo ngày trên lịch Việt Nam**, không theo từng 24 giờ: đơn bán chiều hôm qua thì sáng nay là "1 ngày", đúng cách người ta đếm.

## An toàn khi ghi tiền (31/12/2026)

218. **Mỗi lần ghi tiền hay ghi kho mang một khoá do trình duyệt sinh** (`client_key`, migration 005). Trước đây máy chủ lưu xong đơn mà mạng rớt trước khi trả lời thì màn hình báo "Chưa lưu được, bấm lại", bấm lại là thành hai đơn, trừ kho hai lần. Nay khoá nằm trong nháp của đơn nên bấm lại, kể cả sau khi tải lại trang, vẫn ra đúng đơn cũ. Không đoán trùng theo nội dung (cùng khách, cùng số tiền, cách nhau vài phút) vì khách mua hai lần giống hệt nhau là chuyện có thật. Đã sửa đơn sau lần bấm trước thì máy nói số phiếu đã lưu, không lặng lẽ bỏ phần sửa. Áp dụng cho đơn bán, phiếu nhập kho, khoản thu nợ, khoản chi, khách mới (nợ cũ không cộng hai lần), ghi chú của khách và lần đếm kho. Khoá có từ lúc đơn có hàng, nên cùng một đơn dở mở ở hai tab cũng chỉ chốt được một lần. Khi máy nhận ra đơn cũ, màn phiếu ghi "Đơn này đã lưu từ ..., lần bấm vừa rồi không ghi thêm" và chỉ chỗ tạo đơn mới, để đơn thật giống hệt không bị nuốt mất.
219. **Huỷ được khoản thu nợ ghi nhầm** ngay trong sổ nợ của khách, giữ dòng để tra và ghi nhật ký. Khoản trả lúc mua không huỷ riêng: nó đi theo đơn.
220. **Huỷ đơn đã thu tiền của ngày trước thì sổ tiền ngày huỷ có lời nhắc** ở ô đếm két. Trước đây huỷ đơn hôm qua thì két hôm nay thiếu tiền mà sổ không nói vì sao. Huỷ khoản trả nợ ghi từ hôm trước cũng được nhắc như vậy. Máy không tự trừ, vì không biết đã trả lại tiền thật hay chỉ ghi nhầm. Tổng kết tháng ghi rõ khi có đơn hoặc khoản trả nợ của tháng đó bị huỷ sau khi hết tháng.
221. **Nhãn "Nợ X" của đơn đổi thành "Mua thiếu X"**: tiền trả nợ sau này trừ vào nợ chung của khách, không trừ vào từng đơn, nên chữ "Nợ" ở đơn đã trả hết làm người xem tưởng còn nợ. File Excel đơn hàng đổi tên cột theo ("Trả khi mua", "Thiếu lúc mua").
222. **Mất mạng khi bấm lưu thì báo ngay trong form, giữ chữ đã gõ**, qua `useFormAction` dùng chung cho mọi form; phiếu nhập kho gửi hỏng được giữ trong phiên của tab nên tải lại trang vẫn còn; chỗ nào không bao được thì hiện trang lỗi tiếng Việt (`error.tsx`, `global-error.tsx`) thay cho màn tiếng Anh của Next.

## Trang khách: số đo là hình ảnh chính (31/12/2026)

Hướng chung: người mua hàng xưởng chọn theo số đo, nên số đo to và đứng đầu ở mọi chỗ bày hàng; mảng tối hoa văn là phòng trưng bày, mỗi màn hình nhiều nhất một mảng lớn và ảnh hàng luôn nằm trên nền sáng; màu vàng chỉ dành cho thứ cần để ý. Bảng màu, font, cổng 3D và thanh vàng cạnh tiêu đề giữ nguyên.

223. **Thẻ mẫu hàng to hơn, 4 thẻ một hàng** từ 768px và 2 cột trên điện thoại, mỗi khối 4 thẻ (thay mục 81, trước là 6 thẻ một hàng làm số đo và nút hỏi giá phải xuống dòng). Dòng số đo dùng Barlow Condensed màu mực, các dòng của thẻ cùng hàng thẳng nhau bằng subgrid. Thêm xong nút chỉ hiện "Đã thêm", trình đọc màn hình vẫn đọc đủ "Đã thêm vào hỏi giá".
224. **Trang chi tiết: mã, tên, số đo chính và giá đứng trước ảnh trong DOM**, nên điện thoại thấy tên và giá ngay màn hình đầu; máy tính vẫn hai cột. Bảng số đo là `<dl>` có kẻ mực trên dưới, số cỡ h2, thay các chip xám. Từ 1280px xếp một hàng bốn ô khi tổng chữ từ 34 ký tự trở xuống, dài hơn thì giữ 2x2 để không ô nào rớt dòng. Thông số nào chưa có thì bỏ ô đó, không ghi chữ thay thế. Token mới trong `globals.css`: mốc `2xl` 1408px (bề rộng mà lề trang đủ chỗ cho nút nổi 56px) và kiểu hàng lưới `fill`.
225. **Nút Zalo nổi ẩn khi trong màn hình đã có một nút Zalo khác** (sửa mục 82), nút Gọi nổi luôn có mặt. Dưới 1408px hai nút cao 48px. Khối mua chừa lề phải cho nút nổi (48px từ 640 tới 1023px, 40px tới 1407px). Ở khổ 640 tới 1280px nút Gọi vẫn có thể che một góc thẻ hàng trong lúc cuộn.
226. **Màn hình đầu không có thẻ mờ:** hai hàng thẻ trên cùng của trang danh sách và kệ đầu tiên của trang trưng bày không có hiệu ứng hiện dần (làm rõ mục 87, 93, 169).
227. **Trang chủ** (bổ sung mục 98, 165): tiêu đề một màu trắng, nhãn vàng phía trên chỉ nói nơi sản xuất và bỏ hẳn khi chưa nhập quận; hai nút Zalo và Gọi nằm trong màn hình đầu ở 360x740, 1024x768 và cửa sổ laptop thấp (1366x625). Khối nhóm hàng là thẻ nằm ngang để khác lưới mẫu ngay bên dưới. Khối 3 bước nằm trên mảng tối. Tab nhóm hàng dưới 768px là một hàng cuộn ngang.
228. **Trang trưng bày** (thay phần trình bày của mục 188, thứ tự mẫu theo mục 189 giữ nguyên): các bộ chủ xưởng xếp nằm trong mảng tối ở đầu trang, số đo to hơn mã hàng, nút chọn kệ một dòng cuộn ngang. Trên điện thoại bộ có một hoặc ba mẫu thì mẫu đầu rộng cả hàng, không để ô trống trên nền tối.
229. **Dữ liệu demo không còn ảnh kho, xưởng, mặt tiền** (thay phần ảnh của mục 72 và câu về ảnh kho ở mục 165). Hình vẽ thay cho ảnh xưởng làm khách hiểu lầm; chưa có ảnh thật thì khối Ghé xưởng dùng bố cục không ảnh. Menu chỉ hiện "Giới thiệu xưởng" khi đã có lời giới thiệu hoặc ít nhất một ảnh xưởng (sửa mục 68).
230. **Đầu trang theo khổ màn hình** (bổ sung mục 82): dưới 1280px nút Danh sách hỏi giá chỉ còn biểu tượng và số, dưới 1024px thanh trên cùng bỏ giờ mở cửa khi đã có địa chỉ, để không nút nào rớt xuống hàng riêng. Menu điện thoại đổi "Hàng mới về" thành "Tất cả sản phẩm", vì danh sách vốn đã xếp mới nhất trước.
231. **Trang danh sách dưới 1024px:** hộp "Không thấy mẫu cần tìm?" nằm dưới lưới hàng. Trên điện thoại thanh lọc gọn một hàng, chip lọc đang bật xuống hàng riêng dưới 768px.
232. **Danh sách hỏi giá** (thay phần trình bày của mục 102): đếm bằng "mẫu" ở mọi nơi, `/hoi-gia` hai cột trên máy tính, số đo là dòng chính của mỗi mẫu. Tin nhắn Zalo để số đo trong ngoặc: "1. TH-BL03 Bản lề cối 16 ly (Ø16 × 100 mm), SL: 50 cái"; trang quản lý đọc được cả tin kiểu mới lẫn kiểu cũ. Trình duyệt không cho copy (http, trình duyệt trong vài app nhắn tin) thì hiện sẵn tin nhắn để chép tay; tải danh sách hỏng thì có nút tải lại; sửa số lượng sau khi copy thì cất câu "Đã copy" vì bản trong máy đã cũ. Mẫu chủ xưởng đã ẩn hoặc xoá thì tự rời danh sách khách đã lưu, trước đây đầu trang vẫn đếm mẫu đó. Dải cuối lưới là nền sáng vì chân trang tối nằm ngay dưới.
233. **Không nối các mẩu thông tin bằng dấu chấm giữa** ở trang khách, dùng dấu phẩy hoặc xuống dòng.
234. **Ẩn hay hiện giá do máy chủ quyết** (mở rộng mục 208). Mẫu tắt "Hiện giá", hoặc tắt giá toàn trang, thì giá không rời máy chủ: không có trong JSON-LD, không có trong dữ liệu gửi xuống trình duyệt; khi sắp theo giá, mẫu này đứng cuối. Trước đây tắt giá toàn trang ở trang quản lý thì HTML hết giá nhưng trình duyệt đọc giá trị lúc build và vẽ giá trở lại. `ProductCard` nay chỉ nhận sản phẩm đã qua `withShownPrice` (kiểu `Shown`), quên lọc thì typecheck báo.
235. **Bản đồ chân trang gắn iframe bằng IntersectionObserver**, cách khung nhìn khoảng 200px (thay phần `loading=lazy` của mục 105). Chrome tính "gần" tới vài nghìn px nên trang nào cũng tải Google Maps ngay lúc mở. Test e2e chặn mọi yêu cầu tới Google.
236. **Gửi link qua Zalo, Facebook:** mọi trang công khai khai metadata qua `shareMeta` (`src/lib/share.ts`), vì `openGraph` ở trang thay cả khối của layout chứ không gộp. Ảnh chung là PNG nền mực đặc, logo và tên nằm gọn trong ô vuông 630px ở giữa để khung xem trước hình vuông không cắt chữ. Trang sản phẩm đưa ảnh gốc của mẫu. `og:title` tự ghép tên xưởng, để link "Liên hệ" dán vào Zalo còn biết của ai.
237. **Trang 404 và trang lỗi:** 404 dựng theo yêu cầu ở chế độ máy chủ, trước đó dựng lúc build nên giữ số điện thoại cũ. `(site)/error.tsx` có nút tải lại, `global-error.tsx` dùng chữ của máy vì mọi trang đều phải tải nó từ lượt đầu.
238. **JS trang chủ** (bổ sung mục 172, trần 168 KiB giữ nguyên): `SiteChrome` tham chiếu `next/image` để mã ảnh nằm trong phần dùng chung, trước đó trang chủ tải hai bản. Popup hỏi giá tải bằng `import()` thường thay cho `next/dynamic` (mục 102): nhẹ hơn, và rớt mạng lúc mở lần đầu thì popup không mở chứ không làm hỏng cả trang.

## Trang quản lý gọn hơn trên điện thoại (31/12/2026)

239. **Menu gom nhóm ở cả hai cỡ chữ:** sáu việc hay làm luôn hiện, mười một mục còn lại nằm trong "Sổ sách", "Trang khách", "Người dùng", mỗi lúc mở một nhóm, nhóm có trang đang xem tự mở. Mỗi mục cao từ 44px để dễ chạm nên 17 mục dài hơn màn 1280x800. Thay mục "Mục khác" trước đây chỉ có ở chữ lớn. Đầu trang dính ở mọi bề rộng, menu điện thoại là lớp phủ mở được từ giữa trang; không làm thanh đáy vì chồng lên thanh lưu của form và thanh chốt đơn.
240. **Danh sách trên điện thoại chỉ giữ thứ cần để nhận ra dòng.** Số món của đơn, số đơn đã mua, "Chi 0 đ" ẩn khi hẹp, thành bảng thì hiện lại. Nút trong dòng ghi động từ ngắn ("Ẩn", "Đưa lên", "Thu nợ"), câu đủ việc kèm tên nằm trong nhãn cho trình đọc màn hình. Ngày cùng năm nay chỉ ghi ngày và tháng. Số tiền trong câu dùng component `Money`, chữ "đ" không rớt xuống dòng dưới. Sản phẩm có ảnh nhỏ 48px.
241. **Ô lọc ít dùng nằm sau "Lọc thêm"** trên điện thoại, bằng thẻ `details` nên tắt JavaScript vẫn lọc được; đang lọc bằng ô bên trong thì mở sẵn. Nút lọc nói đúng việc: "Xem tháng", "Xem ngày", "Về hôm nay". Nút chỉ ghi "Lọc" khi đứng cạnh ô tìm hoặc khi đang lọc, để ba nút vừa một hàng ở 360px.
242. **Công nợ có ô tìm theo tên hoặc số điện thoại.** Đang tìm thì ẩn bốn số tổng, hiện một dòng "N khách, đang nợ X đ", file Excel theo đúng chữ tìm và tab. Mở khách từ Công nợ thì địa chỉ mang tham số `tu` để thu nợ, huỷ khoản thu hay ghi chú xong vẫn quay lại đúng bộ lọc; máy chủ chỉ nhận đường dẫn `/cong-no` và dựng lại từ ba tham số, giá trị lạ thì bỏ qua.
243. **Việc cần làm:** hiện 3 lời hẹn cũ nhất, rồi các dòng tổng, phần còn lại sau "Hiện thêm N lời hẹn", có nút Gọi. Bấm "Xong việc này" thì dòng đứng nguyên chỗ và nút đổi thành "Lấy lại việc này", kẻo bấm nhầm là mất lời hẹn.
244. **Phiếu bán xem trên màn hẹp dưới 480px chỉ còn cột Tên hàng và Thành tiền**, số lượng và đơn giá xuống dưới tên hàng, trước đây cột tiền bị cắt. Mốc là 480px vì ảnh gửi Zalo chụp ở khung 560px. Bản in, PDF và ảnh giữ nguyên từng nét, nên hai dấu chấm giữa trong phiếu cũng để nguyên. Chụp phiếu chờ sự kiện `load` và phông chữ, không chờ mạng rảnh. Phiếu nhập kho trên điện thoại cũng viết số lượng dưới tên hàng.
245. **Trang khách hàng bỏ thẻ tổng nợ riêng**, số nợ nằm ngay trong ô Thu nợ. Trang đơn chỉ tách cột nút bên phải từ 1280px, vì ở 1024px chữ lớn cột đó hẹp hơn chữ trên nút.
246. **Chọn ngân hàng theo tên**, có "Ngân hàng khác" để gõ mã 6 số. Danh sách có 14 ngân hàng hay gặp.
247. **Thêm sản phẩm xong thấy ngay khối Ảnh ở đầu trang.** Khối này chỉ lên đầu khi vừa tạo hàng hoặc khi hàng đang hiện trên trang khách mà chưa có ảnh. Ảnh và PDF được kiểm loại, dung lượng (8 MB) ngay lúc chọn, máy chủ kiểm lại bằng cùng một hàm. File không bắt buộc (PDF hoá đơn, ảnh xưởng) vừa bị bỏ vì quá nặng thì lần bấm lưu đầu đứng lại để nhắc, bấm lần nữa mới lưu không kèm file; vì vậy form có ô chọn file không đặt `noValidate`.
248. **Một tên gọi "trang khách"** thay cho "web", "trang web" trong trang quản lý; "Tồn đầu kỳ" trên màn hình gọi là "Ghi số hàng đang có". Tên cột trong file Excel giữ nguyên để file đã tải trước đó vẫn nhập được. Không nối thông tin bằng dấu chấm giữa.
249. **Phép đo tràn ngang trong e2e so với khổ màn hình của phép thử**, không so với `innerWidth`: Chromium giả lập điện thoại tự nới `innerWidth` theo phần tràn nên cách cũ không bao giờ thấy lỗi.
250. **Chỉ một ảnh xưởng thì ảnh đó đứng một mình.** Ảnh nằm ở ô nào (mặt tiền, máy dập, kho hàng) cũng hiện lớn: cao bằng cột địa chỉ ở trang chủ, và ở trang Giới thiệu nằm cạnh địa chỉ, giờ mở cửa và người nghe máy. Trước đó một ảnh kho bị thu còn nửa cột và cắt cụt. Trang quản lý xếp ô mặt tiền lên đầu, ghi đúng chỗ từng ảnh hiện ra.
