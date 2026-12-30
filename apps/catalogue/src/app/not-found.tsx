import type { Metadata } from "next";
import { NotFoundContent } from "@/components/layout/NotFoundContent";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { freshData } from "@/lib/server/fresh";

export const metadata: Metadata = { title: "Không có trang này", robots: { index: false, follow: true } };

// URL không khớp route nào: layout gốc không có khung site nên tự bọc SiteChrome, và tự lấy dữ liệu mới như (site)/layout
export default async function NotFound() {
  await freshData();
  return (
    <SiteChrome>
      <NotFoundContent />
    </SiteChrome>
  );
}
