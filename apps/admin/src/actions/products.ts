"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkUpload, removePublic, renamePublic, saveUpload, writeData } from "@/lib/admin/files";
import { failed, formValues, type FormState, type Result } from "@/lib/admin/form";
import { assertAdmin } from "@/lib/admin/guard";
import { move, productFromForm, upsert } from "@/lib/admin/product-form";
import { hasMeasure } from "@/lib/admin/quy-cach";
import { changeProducts, loadCategories, loadProducts, loadShowcase } from "@/lib/admin/repo";
import { replaceSku } from "@/lib/admin/showcase-form";
import type { Product } from "catalogue/schema";
import { logAction } from "@/lib/server/audit";
import { salesEnabled } from "@/lib/server/sales/customers";
import { skuInUse } from "@/lib/server/sales/stock-moves";

const done = (path: string) => {
  revalidatePath("/", "layout");
  redirect(path);
};

/** Sổ kho và đơn cũ nối theo mã: mã đã dùng thì không đổi mã, đổi đơn vị tính, hay xoá sản phẩm. */
const locked = async (sku: string) => salesEnabled() && (await skuInUse(sku));

/** Đổi mã hay xoá sản phẩm thì các bộ trưng bày đang có mã đó đi theo. */
async function syncShowcase(from: string, to: string | null) {
  const sets = await loadShowcase();
  const next = replaceSku(sets, from, to);
  if (next !== sets) await writeData("showcase.json", next);
}

/** Nút "Đưa lên trang khách", "Ẩn khỏi trang khách" ở danh sách sản phẩm: ở lại danh sách đang lọc. Hàng chưa ghi quy cách thì mở trang của nó để điền. */
export async function toggleProductWeb(formData: FormData): Promise<void> {
  await assertAdmin();
  const sku = String(formData.get("sku"));
  const showOnWeb = formData.get("web") === "1";
  const product = (await loadProducts()).find((p) => p.sku === sku);
  if (!product) return;
  if (showOnWeb && !hasMeasure(product.specs)) redirect(`/san-pham/${sku}`);
  await changeProducts((products) => products.map((p) => (p.sku === sku ? { ...p, showOnWeb } : p)));
  await logAction("san-pham.luu", { target: sku, detail: showOnWeb ? "Đưa lên trang khách" : "Ẩn khỏi trang khách" });
  revalidatePath("/", "layout");
}

export async function saveProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  await assertAdmin();
  const values = formValues(formData);
  const originalSku = values.originalSku || null;
  const [products, categories] = await Promise.all([loadProducts(), loadCategories()]);
  const result = productFromForm(values, { products, categories, originalSku });
  if (!result.ok) return failed(result.errors, values);
  const product = result.data;
  const before = products.find((p) => p.sku === originalSku);
  if (before && (product.sku !== before.sku || product.unit !== before.unit) && (await locked(before.sku))) {
    return failed({ [product.sku === before.sku ? "unit" : "sku"]: "Mặt hàng này đã bán hoặc đã nhập kho nên không đổi được." }, values);
  }
  for (const [i, image] of (before?.images ?? []).entries()) {
    const renamed = product.images[i];
    if (renamed && renamed.src !== image.src) await renamePublic(image.src, renamed.src);
  }
  const last: { result: Result<Product> } = { result };
  await changeProducts((list) => {
    // Hàng mới: cấp mã và kiểm trùng lại trên bản mới nhất, màn bán hàng có thể vừa thêm hàng
    if (!before) last.result = productFromForm(values, { products: list, categories, originalSku });
    return last.result.ok ? upsert(list, last.result.data, (p) => p.sku === originalSku) : list;
  });
  if (!last.result.ok) return failed(last.result.errors, values);
  const { sku, name } = last.result.data;
  if (before) await syncShowcase(before.sku, sku);
  await logAction("san-pham.luu", { target: sku, detail: `${before ? "Sửa" : "Hàng mới"}: ${name}` });
  done(`/san-pham/${sku}?${before ? "luu" : "hang-moi"}=1`);
  return null;
}

export async function deleteProduct(formData: FormData): Promise<void> {
  await assertAdmin();
  const sku = String(formData.get("sku"));
  const products = await loadProducts();
  const product = products.find((p) => p.sku === sku);
  if (!product) return;
  if (await locked(sku)) return done(`/san-pham/${sku}`);
  for (const image of product.images) await removePublic(image.src);
  await changeProducts((list) => list.filter((p) => p.sku !== sku));
  await syncShowcase(sku, null);
  await logAction("san-pham.xoa", { target: sku, detail: product.name });
  done("/san-pham?xoa=1");
}

export async function addProductImage(_prev: FormState, formData: FormData): Promise<FormState> {
  await assertAdmin();
  const values = formValues(formData);
  const products = await loadProducts();
  const product = products.find((p) => p.sku === values.sku);
  if (!product) return failed({ file: "Không thấy sản phẩm này." }, values);
  const file = formData.get("file");
  const errors: Record<string, string> = {};
  const fileError = checkUpload(file);
  if (fileError) errors.file = fileError;
  if ((values.alt?.trim().length ?? 0) < 8) errors.alt = "Mô tả ảnh dài ít nhất 8 ký tự: tả thứ có trong ảnh.";
  if (product.images.length >= 6) errors.file = "Mỗi sản phẩm tối đa 6 ảnh.";
  if (Object.keys(errors).length || !(file instanceof File)) return failed(errors, values);
  const src = await saveUpload("products", product.sku, file);
  const next = { ...product, images: [...product.images, { src, alt: values.alt?.trim() ?? "" }] };
  await changeProducts((list) => upsert(list, next, (p) => p.sku === product.sku));
  done(`/san-pham/${product.sku}?anh=1#anh`);
  return null;
}

/** Một form cho mỗi ảnh: nút bấm gửi intent = luu | len | xuong | xoa. */
export async function editProductImage(formData: FormData): Promise<void> {
  await assertAdmin();
  const values = formValues(formData);
  const index = Number(values.index);
  const products = await loadProducts();
  const product = products.find((p) => p.sku === values.sku);
  const image = product?.images[index];
  if (!product || !image) return;
  let images = product.images;
  if (values.intent === "luu" && (values.alt?.trim().length ?? 0) >= 8) images = images.map((img, i) => (i === index ? { ...img, alt: values.alt?.trim() ?? "" } : img));
  if (values.intent === "len") images = move(images, index, -1);
  if (values.intent === "xuong") images = move(images, index, 1);
  if (values.intent === "xoa") {
    await removePublic(image.src);
    images = images.filter((_, i) => i !== index);
  }
  await changeProducts((list) => upsert(list, { ...product, images }, (p) => p.sku === product.sku));
  done(`/san-pham/${product.sku}#anh`);
}
