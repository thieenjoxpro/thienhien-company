// Chuyển giá trị chữ thành Product, kiểm theo ProductSchema và luật của check:data.
// Dùng chung cho form sản phẩm và nhập Excel: mọi luật về mặt hàng nằm ở đây.
import { ProductSchema, type Category, type Product } from "catalogue/schema";
import { parseNumber, slugify, today, zodErrors, type FieldErrors, type Result, type Values } from "./form";
import { parseLength, parseThickness, parseWeight, plain } from "./measure";
import { hasMeasure, mainSpecOf, readSpec, specRows, summaryOf, type QuyCach } from "./quy-cach";
import { findByName, knownFinishes, knownMaterials, nextSku, standardSpelling } from "./standards";

export const SPEC_ROWS = 10;

const MESSAGES: Record<string, string> = {
  sku: "Mã dạng TH-BL03: TH, hai chữ in hoa, 2 đến 3 chữ số.",
  slug: "Đường dẫn chỉ gồm chữ thường không dấu, số và dấu gạch ngang.",
  name: "Tên dài 4 đến 80 ký tự.",
  categorySlug: "Chọn một danh mục.",
  summary: "Mô tả ngắn dài 20 đến 200 ký tự, hoặc để trống để máy tự viết.",
  unit: "Chọn đơn vị tính.",
  priceFrom: "Giá là số nguyên dương tính bằng đồng, hoặc để trống.",
};

interface Context {
  products: Product[];
  categories: Category[];
  /** Mã của sản phẩm đang sửa; null khi thêm mới. */
  originalSku: string | null;
  /** Mã đã ghi tay ở dòng khác của file Excel: không cấp trùng. */
  reserved?: string[];
}

/** Sản phẩm đã lưu thành giá trị các ô, ngược với productFromForm. Mô tả do máy viết thì để trống để còn viết lại. */
export function valuesOf(product: Product): Values {
  const q = readSpec(product);
  const number = (n: number | undefined | null) => (n ? plain(n) : "");
  const flag = (on: boolean) => (on ? "on" : "");
  return {
    sku: product.sku,
    slug: product.slug,
    name: product.name,
    categorySlug: product.categorySlug,
    summary: product.summary === summaryOf(product.name, product.specs, product.unit) ? "" : product.summary,
    diameterMm: number(q.size.diameter),
    widthMm: number(q.size.width),
    lengthMm: number(q.size.length),
    thicknessMm: number(q.thickness),
    material: q.material,
    finish: q.finish,
    weightKg: number(q.weight),
    packing: q.packing,
    ...Object.fromEntries(q.extra.flatMap((row, i) => [[`spec-${i}-label`, row.label], [`spec-${i}-value`, row.value]])),
    unit: product.unit,
    priceFrom: number(product.priceFrom),
    showOnWeb: flag(product.showOnWeb),
    isNew: flag(product.isNew),
    showPrice: flag(product.showPrice),
    isFeatured: flag(product.isFeatured),
  };
}

/** Các ô quy cách; số đo sai thì ghi lỗi vào `errors` theo tên ô. Mức nhỏ nhất để bắt chỗ gõ mét vào ô mm (1,07 thay vì 1070). */
function specFrom(values: Values, products: Product[], errors: FieldErrors): QuyCach {
  const within = (name: string, value: number | undefined, [min, max]: [number, number], message: string) => {
    if (value === undefined || (value >= min && value <= max)) return value;
    errors[name] = message;
    return undefined;
  };
  const size = {
    diameter: within("diameterMm", parseLength(values.diameterMm), [2, 5000], "Đường kính tính bằng mm, ví dụ 16."),
    width: within("widthMm", parseLength(values.widthMm), [5, 30_000], "Khổ ngang tính bằng mm, ví dụ 400."),
    length: within("lengthMm", parseLength(values.lengthMm), [5, 30_000], "Chiều dài tính bằng mm, ví dụ 600."),
  };
  if (size.diameter && size.width) errors.widthMm = "Hàng tròn chỉ ghi đường kính, hàng tấm chỉ ghi khổ ngang.";
  return {
    size,
    thickness: within("thicknessMm", parseThickness(values.thicknessMm), [0.05, 100], "Độ dày tính bằng mm, ví dụ 0,8."),
    material: standardSpelling(values.material, knownMaterials(products)),
    finish: standardSpelling(values.finish, knownFinishes(products)),
    weight: within("weightKg", parseWeight(values.weightKg), [0.001, 10_000], "Khối lượng tính bằng kg, ví dụ 0,35."),
    packing: values.packing?.trim() ?? "",
    extra: Array.from({ length: SPEC_ROWS }, (_, i) => ({ label: values[`spec-${i}-label`]?.trim() ?? "", value: values[`spec-${i}-value`]?.trim() ?? "" })).filter((row) => row.label || row.value),
  };
}

export function productFromForm(values: Values, { products, categories, originalSku, reserved = [] }: Context): Result<Product> {
  const existing = products.find((p) => p.sku === originalSku);
  const others = products.filter((p) => p.sku !== originalSku);
  const errors: FieldErrors = {};
  const name = values.name?.trim().replace(/\s+/g, " ") ?? "";
  const unit = values.unit ?? "";
  const categorySlug = values.categorySlug ?? "";
  const q = specFrom(values, others, errors);
  const specs = specRows(q, unit);
  const value = (list: Product["specs"], label: string) => list.find((row) => row.label === label)?.value;
  const measuredBy = ["Kích thước", "Độ dày"];
  if (q.extra.some((row) => !row.label || !row.value)) errors.specs = "Mỗi dòng thông số cần cả tên và giá trị.";
  // Hàng chỉ bán ở xưởng (thêm nhanh ở màn bán hàng) được để trống quy cách tới khi muốn đưa lên web
  if (values.showOnWeb === "on" && !hasMeasure(specs) && !Object.keys(errors).length) errors.thicknessMm = "Hiện trên trang khách thì cần ít nhất kích thước hoặc độ dày.";
  // Quy cách không đổi thì giữ nguyên dòng thông số chính đang hiện trên web
  const same = existing && measuredBy.every((label) => value(existing.specs, label) === value(specs, label));

  const parsed = ProductSchema.safeParse({
    sku: values.sku?.trim().toUpperCase() || (existing ? "" : nextSku(categorySlug, products, categories, reserved)),
    slug: values.slug?.trim() || slugify(name),
    name,
    categorySlug,
    summary: values.summary?.trim() || summaryOf(name, specs, unit),
    images: existing?.images ?? [],
    specs,
    mainSpec: same ? existing.mainSpec : mainSpecOf(q, specs),
    filters: { ...(q.thickness === undefined ? {} : { thicknessMm: q.thickness }), ...(q.material ? { material: q.material } : {}), ...(q.finish ? { finish: q.finish } : {}) },
    unit,
    priceFrom: parseNumber(values.priceFrom, true) ?? null,
    showOnWeb: values.showOnWeb === "on",
    isNew: values.isNew === "on",
    showPrice: values.showPrice === "on",
    isFeatured: values.isFeatured === "on",
    updatedAt: today(),
  });
  if (!categories.some((c) => c.slug === categorySlug)) errors.categorySlug = MESSAGES.categorySlug ?? "";
  if (!parsed.success) {
    // Bảng thông số thiếu dòng là do ô quy cách hoặc đơn vị tính, đã báo ở ô đó
    const found = zodErrors(parsed.error, MESSAGES);
    delete found.specs;
    Object.assign(errors, { ...found, ...errors });
  }
  // Ô máy tự điền hỏng theo ô gốc thì chỉ báo ô gốc
  if (errors.name || errors.unit) delete errors.summary;
  if (errors.name && !values.slug?.trim()) delete errors.slug;
  if (errors.categorySlug && !values.sku?.trim()) delete errors.sku;
  if (!parsed.success || Object.keys(errors).length) return { ok: false, errors };

  const product = parsed.data;
  const twin = findByName(others, product.name);
  if (others.some((p) => p.sku === product.sku)) errors.sku = `Mã ${product.sku} đã có.`;
  if (twin) errors.name = `Trùng tên với ${twin.sku}. Thêm khổ hoặc độ dày vào tên${product.mainSpec && `, ví dụ ${product.name} ${product.mainSpec}`}.`;
  if (others.some((p) => p.slug === product.slug)) errors.slug = `Đường dẫn ${product.slug} đã có ở sản phẩm khác.`;
  if (Object.keys(errors).length) return { ok: false, errors };

  // Đổi mã thì đổi cả tên file ảnh (check:data đòi tên ảnh bắt đầu bằng mã)
  if (originalSku && originalSku !== product.sku) {
    product.images = product.images.map((image) => ({ ...image, src: image.src.replace(`/${originalSku}-`, `/${product.sku}-`) }));
  }
  return { ok: true, data: product };
}

/** Thay sản phẩm cũ tại chỗ, hoặc thêm vào cuối. */
export function upsert<T>(list: T[], item: T, isOriginal: (entry: T) => boolean): T[] {
  const index = list.findIndex(isOriginal);
  return index < 0 ? [...list, item] : list.map((entry, i) => (i === index ? item : entry));
}

/** Đổi chỗ phần tử i với phần tử kề bên (dir -1 lên, 1 xuống). */
export function move<T>(list: T[], index: number, dir: -1 | 1): T[] {
  const target = index + dir;
  if (index < 0 || target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target] as T, next[index] as T];
  return next;
}
