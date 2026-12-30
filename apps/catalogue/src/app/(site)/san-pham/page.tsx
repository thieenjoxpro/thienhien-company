import type { Metadata } from "next";
import { Listing } from "@/components/catalogue/Listing";
import { PageSlide } from "@/components/layout/PageSlide";
import { getProducts } from "@/lib/catalog";
import { shareMeta } from "@/lib/share";
import { site } from "@/lib/site.config";

export async function generateMetadata(): Promise<Metadata> {
  const { length } = await getProducts();
  return shareMeta({
    title: "Tất cả sản phẩm",
    description: `${length ? `${length} mẫu` : "Mẫu"} pano, bản lề, tôn, mâm cầu thang của xưởng ${site.name}. Lọc theo độ dày, vật liệu, bề mặt, chọn mẫu rồi gửi hỏi giá sỉ.`,
    path: "/san-pham",
  });
}

// Cửa hàng (mục 5.3): mọi mẫu, có tìm, lọc, sắp xếp.
export default async function ShopPage() {
  return (
    <PageSlide>
      <Listing
        crumbs={[
          { name: "Trang chủ", href: "/" },
          { name: "Tất cả sản phẩm", href: "/san-pham" },
        ]}
        title="Tất cả sản phẩm"
        products={await getProducts()}
        current={null}
      />
    </PageSlide>
  );
}
