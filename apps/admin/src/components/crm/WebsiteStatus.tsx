import Link from "next/link";
import { Section } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { dataFileExists } from "@/lib/admin/files";
import { loadCategories, loadProducts, loadSite } from "@/lib/admin/repo";
import { serverMode } from "catalogue/server/mode";

/** Tình trạng trang web công khai: bao nhiêu mẫu đang hiện, còn thiếu gì. Chạy được cả khi chưa có database. */
export async function WebsiteStatus() {
  const [products, categories, site] = await Promise.all([loadProducts(), loadCategories(), loadSite()]);
  const live = products.filter((p) => p.showOnWeb && p.images.length > 0).length;
  const noPhoto = products.filter((p) => p.showOnWeb && !p.images.length).length;
  const todo = [
    !serverMode() && dataFileExists("DEMO.md") && "Dữ liệu và ảnh đang là demo: thay hàng thật rồi xoá src/data/DEMO.md.",
    noPhoto > 0 && `${noPhoto} mẫu chưa có ảnh nên chưa hiện trên trang khách.`,
    !site.district && "Chưa có quận (Thông tin xưởng).",
    !site.zaloWholesale && "Chưa có số Zalo sỉ (Thông tin xưởng).",
    !(site.bankBin && site.bankAccount) && "Chưa có tài khoản ngân hàng nên phiếu chưa in mã chuyển khoản (Thông tin xưởng).",
  ].filter((item): item is string => Boolean(item));
  return (
    <Section id="trang-web" title="Trang web" card>
      <p>
        Đang hiện{" "}
        <Link href="/san-pham?web=hien" className="font-semibold underline underline-offset-4">
          {live} mẫu
        </Link>{" "}
        trong tổng số {products.length} mặt hàng, {categories.length} danh mục.
      </p>
      {todo.length ? (
        <ul className="flex flex-col gap-2">
          {todo.map((item) => (
            <li key={item} className="flex items-start gap-3">
              <Icon name="circle-dashed" className="size-5 text-ink-muted line-icon" />
              <span className="min-w-0">{item}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </Section>
  );
}
