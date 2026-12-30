import type { Metadata } from "next";
import { removeSitePhoto, saveSitePhoto } from "@/actions/content";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { SiteForm } from "@/components/admin/SiteForm";
import { FormSection } from "@/components/ui/Form";
import { PageHead } from "@/components/ui/PageHead";
import { noticeFrom } from "@/lib/admin/notice";
import { loadSite } from "@/lib/admin/repo";
import type { SitePhotoSlot } from "catalogue/site-schema";
import { Photo } from "catalogue/ui/Photo";

export const metadata: Metadata = { title: "Thông tin xưởng" };

const SLOTS: { slot: SitePhotoSlot; label: string; ratio: "4/3" | "3/2"; note: string }[] = [
  { slot: "storefront", label: "mặt tiền", ratio: "3/2", note: "Ảnh lớn ở mục Ghé xưởng trên trang chủ và ở trang Giới thiệu. Nên chụp ngang, thấy cổng và số nhà." },
  { slot: "workshop", label: "máy dập", ratio: "3/2", note: "Ảnh nhỏ dưới ảnh mặt tiền. Nên chụp ngang, lúc máy đang chạy." },
  { slot: "warehouse", label: "kho hàng", ratio: "4/3", note: "Ảnh nhỏ cạnh ảnh máy dập. Nên chụp ngang, hàng xếp chồng hoặc trong kho." },
];

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminSite({ searchParams }: Props) {
  const site = await loadSite();
  return (
    <>
      <PageHead title="Thông tin xưởng" notice={await noticeFrom(searchParams)} />
      <SiteForm site={site} />
      <div id="anh" className="flex flex-col gap-8">
        {SLOTS.map(({ slot, label, ratio, note }) => {
          const photo = site.photos[slot];
          return (
            <FormSection key={slot} title={`Ảnh ${label}`} note={note}>
              {photo ? <Photo src={photo.src} alt={photo.alt} ratio={ratio} sizes="320px" className="w-full max-w-xs rounded-input" /> : <p className="text-ink-muted">Chưa có ảnh, trang khách bỏ qua ô này.</p>}
              <ImageUpload action={saveSitePhoto} hidden={{ slot }} alt={photo?.alt} fileOptional={Boolean(photo)} submitLabel="Lưu ảnh" />
              {photo ? (
                <form action={removeSitePhoto} className="action-row border-t border-line pt-4">
                  <input type="hidden" name="slot" value={slot} />
                  <ConfirmButton question={`Bỏ ảnh ${label}? Ảnh bị xoá, không lấy lại được.`}>Bỏ ảnh này</ConfirmButton>
                </form>
              ) : null}
            </FormSection>
          );
        })}
      </div>
    </>
  );
}
