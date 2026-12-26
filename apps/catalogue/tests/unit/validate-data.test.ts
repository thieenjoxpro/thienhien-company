import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { appRoot } from "./fixtures";

const tsx = join(appRoot, "node_modules/tsx/dist/cli.mjs");
const run = (...args: string[]) => {
  const result = spawnSync(process.execPath, [tsx, "scripts/validate-data.ts", ...args], { cwd: appRoot, encoding: "utf8" });
  return { status: result.status, output: result.stdout + result.stderr };
};

interface RawProduct {
  sku: string;
  categorySlug: string;
  images: { src: string; alt: string }[];
  specs: { label: string; value: string }[];
  showOnWeb?: boolean;
}

describe("check:data (scripts/validate-data.ts)", () => {
  const broken = mkdtempSync(join(tmpdir(), "th-data-"));
  afterAll(() => rmSync(broken, { recursive: true, force: true }));

  it("xanh trên fixture", () => {
    const { status, output } = run("--data-dir", "tests/fixtures", "--image-dir", "tests/fixtures/photos");
    expect(status, output).toBe(0);
  });

  it("--production trên dữ liệu demo fail vì src/data/DEMO.md còn", () => {
    const { status, output } = run("--production");
    expect(status, output).toBe(1);
    expect(output).toContain("đang là demo");
  });

  it("--production trên fixture fail khi chưa đủ 12 sản phẩm có ảnh", () => {
    const few = mkdtempSync(join(tmpdir(), "th-few-"));
    const products = JSON.parse(readFileSync(join(appRoot, "tests/fixtures/products.json"), "utf8")) as RawProduct[];
    cpSync(join(appRoot, "tests/fixtures/categories.json"), join(few, "categories.json"));
    writeFileSync(join(few, "products.json"), JSON.stringify(products.slice(0, 5)));
    const { status, output } = run("--production", "--data-dir", few, "--image-dir", "tests/fixtures/photos");
    rmSync(few, { recursive: true, force: true });
    expect(status, output).toBe(1);
    expect(output).toContain("cần ít nhất 12");
  });

  it("bắt site.json sai kiểu (site.config.ts không parse lúc chạy)", () => {
    const dir = mkdtempSync(join(tmpdir(), "th-site-"));
    cpSync(join(appRoot, "tests/fixtures/categories.json"), join(dir, "categories.json"));
    cpSync(join(appRoot, "tests/fixtures/products.json"), join(dir, "products.json"));
    writeFileSync(join(dir, "site.json"), JSON.stringify({ district: 5, showPrice: "có" }));
    const { status, output } = run("--data-dir", dir, "--image-dir", "tests/fixtures/photos");
    rmSync(dir, { recursive: true, force: true });
    expect(status, output).toBe(1);
    expect(output).toContain("site.json");
  });

  it("bắt mã trùng, danh mục không tồn tại, ảnh thiếu file, thiếu thông số kích thước", () => {
    const products = JSON.parse(readFileSync(join(appRoot, "tests/fixtures/products.json"), "utf8")) as RawProduct[];
    const [first, second, third, fourth, fifth, sixth, seventh] = products;
    if (!first || !second || !third || !fourth || !fifth || !sixth || !seventh) throw new Error("fixture thiếu sản phẩm");
    second.sku = first.sku;
    third.categorySlug = "khong-co";
    fourth.images = [{ src: `/products/${fourth.sku}-9.webp`, alt: "Ảnh không có file" }];
    fifth.specs = [
      { label: "Vật liệu", value: "Thép CT3" },
      { label: "Bề mặt", value: "Mộc" },
    ];
    sixth.specs = [{ label: "Kích thước", value: "400 × 600 mm" }];
    // Hàng chỉ bán ở xưởng: không cần quy cách
    seventh.specs = [{ label: "Đơn vị tính", value: "Cái" }];
    seventh.showOnWeb = false;
    cpSync(join(appRoot, "tests/fixtures/categories.json"), join(broken, "categories.json"));
    writeFileSync(join(broken, "products.json"), JSON.stringify(products));

    const { status, output } = run("--data-dir", broken, "--image-dir", "tests/fixtures/photos");
    expect(status, output).toBe(1);
    expect(output).toContain(`sku "${first.sku}" trùng`);
    expect(output).toContain('categorySlug "khong-co" không tồn tại');
    expect(output).toContain("không thấy file ảnh");
    expect(output).toContain(`${fifth.sku}: specs thiếu "Kích thước" hoặc "Độ dày"`);
    expect(output).toContain(`${sixth.sku}: specs cần ít nhất 2 dòng`);
    expect(output).not.toContain(`${seventh.sku}: specs`);
  });
});
