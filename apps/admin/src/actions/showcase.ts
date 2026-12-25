"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { writeData } from "@/lib/admin/files";
import { failed, formValues, type FormState } from "@/lib/admin/form";
import { assertAdmin } from "@/lib/admin/guard";
import { move, upsert } from "@/lib/admin/product-form";
import { loadProducts, loadShowcase } from "@/lib/admin/repo";
import { showcaseFromForm } from "@/lib/admin/showcase-form";
import { logAction } from "@/lib/server/audit";

const FILE = "showcase.json";

export async function saveShowcase(_prev: FormState, formData: FormData): Promise<FormState> {
  await assertAdmin();
  const values = formValues(formData);
  const [sets, products] = await Promise.all([loadShowcase(), loadProducts()]);
  const original = sets.some((set) => set.slug === values.originalSlug) ? (values.originalSlug ?? null) : null;
  const result = showcaseFromForm(values, sets, products.map((p) => p.sku), original);
  if (!result.ok) return failed(result.errors, values);
  await writeData(FILE, upsert(sets, result.data, (set) => set.slug === original));
  await logAction("noi-dung.luu", { target: `Bộ trưng bày ${result.data.title}`, detail: result.data.skus.join(", ") });
  revalidatePath("/", "layout");
  redirect("/trung-bay?luu=1");
}

export async function deleteShowcase(formData: FormData): Promise<void> {
  await assertAdmin();
  const slug = String(formData.get("slug"));
  await writeData(FILE, (await loadShowcase()).filter((set) => set.slug !== slug));
  await logAction("noi-dung.luu", { target: `Xoá bộ trưng bày ${slug}` });
  revalidatePath("/", "layout");
  redirect("/trung-bay?xoa=1");
}

/** Nút "Đưa lên", "Đưa xuống" ở danh sách bộ. */
export async function moveShowcase(formData: FormData): Promise<void> {
  await assertAdmin();
  const sets = await loadShowcase();
  const index = sets.findIndex((set) => set.slug === formData.get("slug"));
  const set = sets[index];
  if (!set) return;
  const up = formData.get("huong") === "len";
  await writeData(FILE, move(sets, index, up ? -1 : 1));
  await logAction("noi-dung.luu", { target: `Bộ trưng bày ${set.title}`, detail: up ? "Đưa lên" : "Đưa xuống" });
  revalidatePath("/", "layout");
}
