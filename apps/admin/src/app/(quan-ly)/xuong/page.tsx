import type { Metadata } from "next";
import { removeSitePhoto, saveSitePhoto } from "@/actions/content";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { SiteForm } from "@/components/admin/SiteForm";
import { Section } from "@/components/ui/Card";
import { PageHead } from "@/components/ui/PageHead";
import { noticeFrom } from "@/lib/admin/notice";
import { loadSite } from "@/lib/admin/repo";
import type { SitePhotoSlot } from "catalogue/site-schema";
import { Photo } from "catalogue/ui/Photo";

export const metadata: Metadata = { title: "Thông tin xưởng" };

const SLOTS: { slot: SitePhotoSlot; label: string; ratio: "4/3" | "3/2"; note: string }[] = [
  { slot: "warehouse", label: "Kho hàng", ratio: "4/3", note: "Ảnh nhỏ ở khối Ghé xưởng. Tỉ lệ 4:3, hàng xếp chồng hoặc kho." },
  { slot: "workshop", label: "Máy dập", ratio: "3/2", note: "Khối Xưởng ở trang chủ. Tỉ lệ 3:2, máy đang chạy." },
  { slot: "storefront", label: "Mặt tiền", ratio: "3/2", note: "Trang giới thiệu và liên hệ. Tỉ lệ 3:2." },
];

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminSite({ searchParams }: Props) {
  const site = await loadSite();
  return (
    <>
      <PageHead title="Thông tin xưởng" notice={await noticeFrom(searchParams)} />
      <SiteForm site={site} />
      <div id="anh">
        <Section id="anh-xuong" title="Ảnh xưởng" card>
          <ul className="divide-y divide-line">
            {SLOTS.map(({ slot, label, ratio, note }) => {
              const photo = site.photos[slot];
              return (
                <li key={slot} className="grid gap-4 py-6 last:pb-0 lg:grid-cols-3 lg:gap-8">
                  <div>
                    <h3 className="text-sale-lg font-semibold">{label}</h3>
                    <p className="mt-1 mb-4 text-meta text-ink-muted">{note}</p>
                    {photo ? <Photo src={photo.src} alt={photo.alt} ratio={ratio} sizes="(min-width: 1024px) 320px, 100vw" className="rounded-input" /> : <p className="text-ink-muted">Chưa có ảnh; khối dùng ảnh này đang bị bỏ.</p>}
                  </div>
                  <div className="flex flex-col gap-4 lg:col-span-2">
                    <ImageUpload action={saveSitePhoto} hidden={{ slot }} alt={photo?.alt} fileOptional={Boolean(photo)} submitLabel="Lưu ảnh" />
                    {photo ? (
                      <form action={removeSitePhoto} className="action-row">
                        <input type="hidden" name="slot" value={slot} />
                        <ConfirmButton question={`Bỏ ảnh ${label}? File ảnh bị xoá.`}>Bỏ ảnh này</ConfirmButton>
                      </form>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>
      </div>
    </>
  );
}
