import { Button } from "@/components/ui/Button";
import { Money } from "@/components/ui/Money";

interface Props {
  /** Số mặt hàng trong phiếu. */
  count: number;
  /** Hàng sắp nhập kèm số lượng: ô số lượng hay nằm khuất, đọc ở đây là biết có gõ thiếu không. */
  summary: string;
  /** Tiền hàng, chỉ có khi mua về. */
  total: number | null;
  /** Lời báo lỗi, nằm yên tới lần bấm sau. */
  alert: string | null;
  saving: boolean;
  onSave: () => void;
}

/** Thanh lưu dính đáy của phiếu nhập kho. */
export function ReceiptSaveBar({ count, summary, total, alert, saving, onSave }: Props) {
  return (
    <div className="bar-save -mx-4 flex flex-col gap-3 bg-ground px-4 py-3 lift-footer sm:flex-row sm:items-center sm:justify-between lg:mx-0 lg:rounded-card lg:px-6">
      <div className="min-w-0 tabular-nums">
        <p className="font-semibold">{count ? `${count} mặt hàng` : "Chưa chọn hàng"}</p>
        {count ? <p className="truncate text-meta">{summary}</p> : null}
        {total === null ? null : (
          <p>
            Tiền hàng: <Money value={total} />
          </p>
        )}
      </div>
      {alert ? (
        <p role="alert" className="font-semibold text-danger">
          {alert}
        </p>
      ) : null}
      <Button variant="primary" size="lg" onClick={onSave} disabled={saving}>
        {saving ? "Đang lưu" : "Lưu phiếu nhập kho"}
      </Button>
    </div>
  );
}
