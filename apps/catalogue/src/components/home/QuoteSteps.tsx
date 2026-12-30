import { OpenQuoteButton } from "@/components/quote/OpenQuoteButton";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

const STEPS = [
  { title: "Chọn mẫu theo mã", text: "Mỗi mẫu có mã TH, kích thước và độ dày." },
  { title: "Ghi số lượng từng mẫu", text: "Bấm Thêm vào hỏi giá, rồi ghi số lượng trong danh sách hỏi giá." },
  { title: "Gửi Zalo hoặc gọi xưởng", text: "Bấm gửi qua Zalo: danh sách tự copy, Zalo mở ra, chỉ cần dán và gửi." },
];

/**
 * Khối "Hỏi giá sỉ trong 3 bước" dưới khối mẫu, mảng tối thứ hai của trang chủ sau hero; footer trỏ tới
 * #cach-hoi-gia. Ba bước là ba cột ngăn bằng đường kẻ, không phải ba hộp; kẻ màu ink-soft vì ink-line trùng
 * màu nét hoa văn. m-flip lật phần tử đầu của mỗi bước nên ô số phải đứng đầu.
 */
export function QuoteSteps() {
  return (
    <Container as="section" id="cach-hoi-gia" aria-labelledby="buoc" className="mt-14 scroll-mt-6">
      <div className="bg-pattern rounded-card px-4 py-5 text-on-ink sm:p-6 lg:p-12">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-3">
            <SectionHeading id="buoc" rule={false}>
              Hỏi giá sỉ trong 3 bước
            </SectionHeading>
            <p className="text-base text-balance text-on-ink-muted">Không cần tài khoản. Danh sách lưu ngay trên máy của anh chị.</p>
          </div>
          <OpenQuoteButton />
        </div>
        <ol className="mt-6 grid md:grid-cols-3 lg:mt-8">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="m-flip flex flex-col border-t border-ink-soft py-5 last:pb-0 md:border-t-0 md:border-l md:px-6 md:py-0 md:first:border-l-0 md:first:pl-0 md:last:pr-0 lg:px-8"
            >
              <span aria-hidden className="self-start font-display text-hero text-accent">
                {index + 1}
              </span>
              <span className="mt-2 text-lead font-bold text-balance">{step.title}</span>
              <span className="mt-1 text-base text-pretty text-on-ink-muted">{step.text}</span>
            </li>
          ))}
        </ol>
      </div>
    </Container>
  );
}
