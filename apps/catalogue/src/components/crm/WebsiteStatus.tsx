import Link from "next/link";
import { dataFileExists } from "@/lib/admin/files";
import { loadCategories, loadProducts, loadSite } from "@/lib/admin/repo";
import { serverMode } from "@/lib/server/mode";

/** Tình trạng trang web công khai: bao nhiêu mẫu đang hiện, còn thiếu gì. Chạy được cả khi chưa có database. */
export async function WebsiteStatus() {
  const [products, categories, site] = await Promise.all([loadProducts(), loadCategories(), loadSite()]);
  const live = products.filter((p) => p.showOnWeb && p.images.length > 0).length;
  const noPhoto = products.filter((p) => p.showOnWeb && !p.images.length).length;
  const todo = [
    !serverMode() && dataFileExists("DEMO.md") && "Dữ liệu và ảnh đang là demo: thay hàng thật rồi xoá src/data/DEMO.md.",
    noPhoto > 0 && `${noPhoto} mẫu chưa có ảnh nên chưa hiện trên web.`,
    !site.district && "Chưa có quận (Thông tin xưởng).",
    !site.zaloWholesale && "Chưa có số Zalo sỉ (Thông tin xưởng).",
    !(site.bankBin && site.bankAccount) && "Chưa có tài khoản ngân hàng nên phiếu chưa in mã chuyển khoản (Thông tin xưởng).",
  ].filter((item): item is string => Boolean(item));
  return (
    <section aria-labelledby="trang-web" className="flex flex-col gap-4">
      <h2 id="trang-web" className="text-h3">
        Trang web
      </h2>
      <p>
        Đang hiện{" "}
        <Link href="/admin/san-pham?web=hien" className="font-semibold underline underline-offset-4">
          {live} mẫu
        </Link>{" "}
        trong tổng số {products.length} mặt hàng, {categories.length} danh mục.
      </p>
      {todo.length ? (
        <ul className="list-disc pl-6">
          {todo.map((item) => (
            <li key={item} className="py-1">
              {item}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
