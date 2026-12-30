import { addProductImage, editProductImage } from "@/actions/products";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { FormSection } from "@/components/ui/Form";
import type { Product } from "catalogue/schema";
import { Photo } from "catalogue/ui/Photo";
import { ConfirmButton } from "./ConfirmButton";
import { ImageUpload } from "./ImageUpload";

const MOST = 6;

/** Ảnh của một sản phẩm: mỗi ảnh một form (sửa mô tả, đổi thứ tự, xoá), cuối là form tải ảnh mới. */
export function ProductImages({ product }: { product: Product }) {
  const { images } = product;
  const last = images.length - 1;
  return (
    <div id="anh">
      <FormSection title="Ảnh" note={images.length ? "Ảnh đầu tiên hiện trên thẻ sản phẩm." : "Chưa có ảnh thì khách chưa thấy mẫu này."}>
        {images.length ? (
          <ol className="flex flex-col gap-6 divide-y divide-line">
            {images.map((image, index) => (
              <li key={image.src} className="pb-6">
                {/* Điện thoại: ảnh nhỏ cạnh ô mô tả, hàng nút bên dưới. Rộng hơn thì hàng nút lên nằm dưới ô mô tả */}
                <form action={editProductImage} className="grid grid-cols-3 items-start gap-4 sm:gap-x-6">
                  <input type="hidden" name="sku" value={product.sku} />
                  <input type="hidden" name="index" value={index} />
                  <Photo src={image.src} alt={image.alt} ratio="1/1" sizes="(min-width: 640px) 200px, 33vw" className="rounded-input sm:row-span-2" />
                  <Input label={`Mô tả ảnh ${index + 1}`} name="alt" defaultValue={image.alt} required minLength={8} className="col-span-2" />
                  <div className="action-row col-span-3 sm:col-span-2">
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
                    <ConfirmButton question="Xoá ảnh này? Xoá rồi không lấy lại được." name="intent" value="xoa">
                      Xoá ảnh
                    </ConfirmButton>
                  </div>
                </form>
              </li>
            ))}
          </ol>
        ) : null}
        {images.length < MOST ? (
          <>
            {images.length ? <h3 className="text-sale-lg font-semibold">Thêm ảnh</h3> : null}
            <ImageUpload action={addProductImage} hidden={{ sku: product.sku }} submitLabel="Tải ảnh lên" />
          </>
        ) : (
          <p>Đủ {MOST} ảnh, tối đa cho một sản phẩm.</p>
        )}
      </FormSection>
    </div>
  );
}
