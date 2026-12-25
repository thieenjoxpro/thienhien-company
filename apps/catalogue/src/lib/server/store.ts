// Bản dữ liệu trong bộ nhớ của chế độ máy chủ: nạp từ database lúc khởi động, rồi cứ 2 giây hỏi database một lần
// xem trang quản lý (apps/admin, tiến trình khác) có vừa ghi gì không; có thì nạp lại.
// Trang công khai đọc từ đây nên không chạm database ở mỗi lượt xem.
// Để trên globalThis vì Next nạp module ở nhiều bundle; site.config.ts cũng đọc globalThis.__thStore (đồng bộ).
import { z } from "zod";
import { createCatalog } from "@/lib/catalog";
import { PolicySchema, type Policy } from "@/lib/policy-schema";
import { SiteDataSchema, type SiteData } from "@/lib/site-schema";
import { contentVersion, getDb, readContent } from "./db";

interface Store {
  catalog: ReturnType<typeof createCatalog>;
  policies: Policy[];
  site: SiteData;
  version: string;
}

const POLL_MS = 2000;

const shared = globalThis as { __thStore?: Store; __thStoreLoading?: Promise<Store>; __thStoreTimer?: NodeJS.Timeout };

async function load(): Promise<Store> {
  const db = await getDb();
  // Đọc phiên bản trước dữ liệu: ghi chen vào giữa thì lần hỏi sau thấy khác và nạp lại
  const version = await contentVersion(db);
  const [products, categories, policies, site, showcase] = await Promise.all(
    ["products.json", "categories.json", "policies.json", "site.json", "showcase.json"].map((name) => readContent(db, name)),
  );
  const store: Store = {
    catalog: createCatalog({ categories, products, showcase }),
    policies: z.array(PolicySchema).parse(policies),
    site: SiteDataSchema.parse(site),
    version,
  };
  shared.__thStore = store;
  return store;
}

/** Bản dữ liệu hiện tại; lần đầu thì nạp từ database. */
export function ensureStore(): Promise<Store> {
  if (shared.__thStore) return Promise.resolve(shared.__thStore);
  shared.__thStoreLoading ??= load().finally(() => delete shared.__thStoreLoading);
  return shared.__thStoreLoading;
}

/** Nạp lại nếu database có bản mới. Trả về true khi vừa nạp lại. */
export async function syncStore(): Promise<boolean> {
  if ((await contentVersion(await getDb())) === shared.__thStore?.version) return false;
  await load();
  return true;
}

/** Hỏi database định kỳ. Database lỗi hay dữ liệu sai thì giữ bản đang có, trang khách vẫn chạy. */
export function watchStore(): void {
  if (shared.__thStoreTimer) return;
  const tick = async () => {
    await syncStore().catch((error: unknown) => console.error("Chưa nạp lại được dữ liệu từ database:", error));
    shared.__thStoreTimer = setTimeout(tick, POLL_MS).unref();
  };
  shared.__thStoreTimer = setTimeout(tick, POLL_MS).unref();
}
