import { Money } from "@/components/ui/Money";

/** Khách đang nợ bao nhiêu, số to nhất của trang khách. */
export function DebtLine({ debt }: { debt: number }) {
  return (
    <span className={debt > 0 ? "block text-sale-total font-bold text-danger" : "block text-sale-total font-bold"}>
      {debt > 0 ? "Đang nợ " : debt < 0 ? "Trả dư " : "Không nợ"}
      {debt ? <Money value={Math.abs(debt)} /> : null}
    </span>
  );
}
