import type { Metadata } from "next";
import { QuotePanel } from "@/components/quote/QuotePanel";
import { PageTitle } from "@/components/ui/PageTitle";
import { Section } from "@/components/ui/Section";
import { telLink, zaloLink } from "@/lib/contact";
import { getQuoteProducts } from "@/lib/quote-products";
import { shareMeta } from "@/lib/share";
import { site } from "@/lib/site.config";

export const metadata: Metadata = {
  ...shareMeta({
    title: "Danh sách hỏi giá",
    description: `Ghi số lượng các mẫu cần mua rồi gửi cho xưởng ${site.name} qua Zalo, xưởng báo giá sỉ.`,
    path: "/hoi-gia",
  }),
  alternates: null, // danh sách của riêng từng khách, không đưa lên máy tìm kiếm
  robots: { index: false, follow: true },
};

// Trang của danh sách hỏi giá: cùng nội dung với popup, cho lúc mở bằng link hoặc JS chưa chạy.
export default async function QuotePage() {
  return (
    <Section>
      <PageTitle>Danh sách hỏi giá</PageTitle>
      <QuotePanel split products={await getQuoteProducts()} contact={{ zalo: zaloLink(site.zaloWholesale), tel: telLink(site.phone), phone: site.phone }} />
    </Section>
  );
}
