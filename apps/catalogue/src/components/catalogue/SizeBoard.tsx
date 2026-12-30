import { cn } from "@/lib/cn";
import type { Product } from "@/lib/schema";

const LABELS = ["Kích thước", "Độ dày", "Vật liệu", "Bề mặt"];

/** Số đo gọn ("400 × 600 mm"): tách đơn vị ra in nhỏ cho con số nổi lên. Chữ viết tay dài thì để nguyên cho xuống dòng. */
const MEASURE = /^(.{0,14}\d)\s*(mm|cm|m|kg)$/u;

/** Cột phải ở 1280px chứa được chừng này chữ trên một hàng (đo với mọi mẫu demo); dài hơn thì chữ bị bẻ từng tiếng. */
const ROW_CHARS = 34;

/**
 * Bảng số đo trang chi tiết: thợ liếc là ra kích thước, độ dày, vật liệu, bề mặt. Hai cột ở điện thoại và cột hẹp,
 * một hàng bốn ô từ 1280px nếu chữ đủ ngắn, ô rộng theo chữ. Thiếu dữ liệu thì bỏ ô, ô lẻ cuối chiếm cả hàng.
 */
export function SizeBoard({ specs }: { specs: Product["specs"] }) {
  const cells = LABELS.flatMap((label) => {
    const value = specs.find((spec) => spec.label === label)?.value.trim();
    return value ? [{ label, value }] : [];
  });
  if (!cells.length) return null;
  const oneRow = cells.reduce((sum, { value }) => sum + value.length, 0) <= ROW_CHARS;
  return (
    <dl className={cn("grid grid-cols-2 border-y-2 border-ink", oneRow && "xl:flex")}>
      {cells.map(({ label, value }) => {
        const [, number, unit] = value.match(MEASURE) ?? [];
        return (
          <div
            key={label}
            className={cn(
              "flex flex-col gap-1 border-line py-3 pr-3 odd:last:col-span-2 even:border-l even:pl-4",
              oneRow ? "max-xl:nth-3:border-t max-xl:nth-4:border-t xl:grow xl:not-first:border-l xl:not-first:pl-3" : "nth-3:border-t nth-4:border-t",
              unit && "whitespace-nowrap",
            )}
          >
            <dt className="text-label text-ink-muted">{label}</dt>
            <dd className="font-display text-h2">
              {number ?? value}
              {unit ? <span className="text-h3 text-ink-muted"> {unit}</span> : null}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
