"use client";

import { formatPrice } from "@thien-hien/shared";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { addProduct } from "@/actions/sales";
import { Button } from "@/components/ui/Button";
import { ChoiceRadio } from "@/components/ui/Choice";
import { GroupError } from "@/components/ui/Field";
import { UNITS } from "@/lib/admin/units";
import { parseMoney } from "@/lib/sales/money";
import type { OrderErrors } from "@/lib/sales/order";
import type { SaleProduct } from "@/lib/sales/types";
import { MoneyInput } from "./MoneyInput";
import { PickButton } from "./PickButton";
import { TextField } from "./TextField";

interface Props {
  /** Chữ vừa gõ ở ô Tìm hàng. */
  initialName: string;
  /** Lưu xong. */
  onSaved: (product: SaleProduct) => void;
  /** Tên này đã có, người bán chọn dùng mặt hàng cũ. */
  onUse: (product: SaleProduct) => void;
  onCancel: () => void;
}

/** Thêm mặt hàng chưa có ngay trong màn bán hàng (không mở hộp thoại): ba ô, máy tự cấp mã. */
export function NewProductForm({ initialName, onSaved, onUse, onCancel }: Props) {
  const [name, setName] = useState(initialName);
  const [price, setPrice] = useState("");
  const [unit, setUnit] = useState<string>(UNITS[0]);
  const [errors, setErrors] = useState<OrderErrors>({});
  const [existing, setExisting] = useState<SaleProduct | null>(null);
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  // Mở ra là gõ được ngay ô còn trống
  useEffect(() => {
    const field = form.current?.querySelector<HTMLInputElement>(initialName ? "[name=don-gia]" : "[name=ten-hang]");
    form.current?.scrollIntoView({ block: "center" });
    field?.focus({ preventScroll: true });
  }, [initialName]);

  /** Sửa ô nào thì lỗi của ô đó hết. */
  const edit = (key: string, set: (text: string) => void) => (text: string) => {
    set(text);
    setErrors((found) => Object.fromEntries(Object.entries(found).filter(([k]) => k !== key && k !== "form")));
    if (key === "name") setExisting(null);
  };
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    start(async () => {
      try {
        const result = await addProduct({ name, price: parseMoney(price), unit });
        if (result.ok) return onSaved(result.product);
        setErrors(result.errors);
        setExisting(result.existing);
      } catch {
        setErrors({ form: "Chưa lưu được. Kiểm tra mạng hoặc đăng nhập lại, rồi bấm lại." });
      }
    });
  };

  return (
    <form ref={form} onSubmit={save} noValidate aria-labelledby="hang-moi" className="flex flex-col gap-4 rounded-input border border-brand-navy bg-surface p-4">
      <div>
        <h2 id="hang-moi" className="text-sale-lg font-semibold">
          Hàng mới
        </h2>
        <p className="text-meta text-ink-muted">Máy tự cấp mã. Hàng chỉ dùng để bán ở xưởng, không hiện trên trang khách.</p>
      </div>
      <div className="flex flex-wrap items-start gap-4">
        <TextField label="Tên hàng" name="ten-hang" value={name} onChange={edit("name", setName)} error={errors.name} autoComplete="off" className="grow basis-64" />
        <MoneyInput label="Đơn giá" name="don-gia" value={price} onChange={edit("price", setPrice)} error={errors.price} className="grow basis-48" />
      </div>
      {existing ? (
        <div className="sm:w-80">
          <PickButton title={`Dùng ${existing.name}`} note={[existing.sku, existing.price ? formatPrice(existing.price) : "chưa có giá"].join(", ")} onClick={() => onUse(existing)} />
        </div>
      ) : null}
      <div role="radiogroup" aria-label="Đơn vị tính">
        <p aria-hidden="true" className="mb-1 text-meta font-semibold">
          Đơn vị tính
        </p>
        <div className="flex flex-wrap gap-3">
          {UNITS.map((value) => (
            <ChoiceRadio key={value} name="don-vi" value={value} checked={unit === value} onChange={() => edit("unit", setUnit)(value)}>
              {value}
            </ChoiceRadio>
          ))}
        </div>
        <GroupError message={errors.unit} />
      </div>
      <GroupError message={errors.form} />
      <div className="action-row">
        <Button variant="secondary" icon="check" type="submit" disabled={pending}>
          {pending ? "Đang lưu hàng" : "Lưu và thêm vào đơn"}
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Bỏ qua
        </Button>
      </div>
    </form>
  );
}
