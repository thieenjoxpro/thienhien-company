import { addProductImage, editProductImage } from "@/actions/products";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";
import type { Product } from "catalogue/schema";
import { Photo } from "catalogue/ui/Photo";
import { ConfirmButton } from "./ConfirmButton";
import { ImageUpload } from "./ImageUpload";

const MOST = 6;

/** Ảnh của một sản phẩm: mỗi ảnh một form (sửa mô tả, đổi thứ tự, xoá), cuối là form tải ảnh mới. */
export function ProductImages({ product }: { product: Product }) {
  const last = product.images.length - 1;
  return (
    <div id="anh">
      <Section id="anh-tieu-de" title="Ảnh" note="Ảnh đầu tiên hiện trên thẻ sản phẩm. Chưa có ảnh nào thì sản phẩm không hiện trên site." card>
        {product.images.length ? (
          <ol className="divide-y divide-line border-y border-line">
            {product.images.map((image, index) => (
              <li key={image.src} className="grid gap-4 py-6 sm:grid-cols-4 sm:gap-6">
                <Photo src={image.src} alt={image.alt} ratio="1/1" sizes="(min-width: 640px) 240px, 100vw" className="rounded-input" />
                <form action={editProductImage} className="flex flex-col gap-4 sm:col-span-3">
                  <input type="hidden" name="sku" value={product.sku} />
                  <input type="hidden" name="index" value={index} />
                  <Input label={`Mô tả ảnh ${index + 1}`} name="alt" defaultValue={image.alt} required minLength={8} />
                  <div className="action-row">
                    <Button variant="secondary" type="submit" name="intent" value="luu">
                      Lưu mô tả
                    </Button>
                    {index > 0 ? (
                      <Button variant="secondary" type="submit" name="intent" value="len" formNoValidate>
                        Đưa lên trước
                      </Button>
                    ) : null}
                    {index < last ? (
                      <Button variant="secondary" type="submit" name="intent" value="xuong" formNoValidate>
                        Đưa xuống sau
                      </Button>
                    ) : null}
                    <ConfirmButton question="Xoá ảnh này? File ảnh cũng bị xoá khỏi public/products." name="intent" value="xoa">
                      Xoá ảnh
                    </ConfirmButton>
                  </div>
                </form>
              </li>
            ))}
          </ol>
        ) : null}
        {product.images.length < MOST ? (
          <div className="flex max-w-3xl flex-col gap-4">
            <h3 className="text-sale-lg font-semibold">Thêm ảnh</h3>
            <ImageUpload action={addProductImage} hidden={{ sku: product.sku }} submitLabel="Tải ảnh lên" />
          </div>
        ) : (
          <p>Đủ {MOST} ảnh, tối đa cho một sản phẩm.</p>
        )}
      </Section>
    </div>
  );
}
