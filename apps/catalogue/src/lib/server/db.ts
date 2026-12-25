// Kết nối database cho chế độ máy chủ (CATALOGUE_SERVER=1, xem docs/DEPLOY.md). Trang khách và trang quản lý
// (apps/admin) là hai tiến trình dùng chung một database: bảng nội dung khai ở đây, bảng riêng của trang quản lý
// (tài khoản, bán hàng) nằm trong apps/admin/src/lib/server/db.ts.
// DATABASE_URL=postgres://... dùng PostgreSQL thật (Docker, VPS).
// DATABASE_URL=pglite://<thư mục> hoặc pglite://memory dùng PGlite (Postgres nhúng) để dev và test không cần Docker.
import { mkdir } from "node:fs/promises";
import categoriesJson from "../../data/categories.json";
import policiesJson from "../../data/policies.json";
import productsJson from "../../data/products.json";
import siteJson from "../../data/site.json";

type Row = Record<string, unknown>;
export interface Db {
  query<T extends Row = Row>(sql: string, params?: unknown[]): Promise<T[]>;
  transaction<T>(run: (tx: Pick<Db, "query">) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

const CONTENT_SCHEMA = `
CREATE TABLE IF NOT EXISTS content (
  name text PRIMARY KEY,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
`;

/** Dữ liệu ban đầu của database mới: đúng các file JSON đi kèm bản build. */
const SEED: Record<string, unknown> = {
  "products.json": productsJson,
  "categories.json": categoriesJson,
  "policies.json": policiesJson,
  "site.json": siteJson,
};

async function connectPostgres(url: string): Promise<Db> {
  const { Pool } = await import("pg");
  const pool = new Pool({ connectionString: url, max: 5 });
  // Kết nối đang rảnh bị ngắt (database khởi động lại): pool tự mở lại, không để lỗi này làm sập tiến trình
  pool.on("error", (error) => console.error("Mất kết nối database:", error.message));
  return {
    query: async (sql, params) => (await pool.query(sql, params)).rows,
    transaction: async (run) => {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await run({ query: async (sql, params) => (await client.query(sql, params)).rows });
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

async function connectPglite(url: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = url.slice("pglite://".length);
  if (dir !== "memory") await mkdir(dir, { recursive: true });
  const lite = new PGlite(dir === "memory" ? undefined : dir);
  return {
    query: async (sql, params) => (await lite.query(sql, params)).rows as never,
    transaction: (run) => lite.transaction((tx) => run({ query: async (sql, params) => (await tx.query(sql, params)).rows as never })) as never,
    close: () => lite.close(),
  };
}

type Env = Record<string, string | undefined>;

/** Phần thêm của từng ứng dụng: bảng riêng và việc cần làm một lần sau khi tạo bảng. */
interface Extension {
  schema: string;
  setup: (tx: Pick<Db, "query">, env: Env) => Promise<void>;
}

const LOCK = 4310;

/**
 * Tạo bảng và nạp dữ liệu ban đầu. Hai ứng dụng có thể khởi động cùng lúc trên database mới: khoá trong
 * transaction để chúng lần lượt chạy, vì CREATE TABLE IF NOT EXISTS song song vẫn có thể báo trùng.
 */
export async function prepare(db: Db, extension?: Extension, env: Env = process.env): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.query(`SELECT pg_advisory_xact_lock(${LOCK})`);
    const statements = `${CONTENT_SCHEMA};${extension?.schema ?? ""}`.split(";").map((s) => s.trim());
    for (const statement of statements.filter(Boolean)) await tx.query(statement);
    for (const [name, data] of Object.entries(SEED)) {
      await tx.query("INSERT INTO content (name, data) VALUES ($1, $2::jsonb) ON CONFLICT (name) DO NOTHING", [name, JSON.stringify(data)]);
    }
    await extension?.setup(tx, env);
  });
}

export async function connect(url: string, extension?: Extension): Promise<Db> {
  const db = url.startsWith("pglite://") ? await connectPglite(url) : await connectPostgres(url);
  await prepare(db, extension);
  return db;
}

// Một kết nối cho cả tiến trình; để trên globalThis vì Next có thể nạp module này ở nhiều bundle.
const shared = globalThis as { __thDb?: Promise<Db> };

export function getDb(extension?: Extension): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Chế độ máy chủ cần DATABASE_URL");
  shared.__thDb ??= connect(url, extension).catch((error) => {
    delete shared.__thDb; // lần gọi sau thử lại, không giữ kết nối hỏng
    throw error;
  });
  return shared.__thDb;
}

export async function readContent(db: Db, name: string): Promise<unknown> {
  const [row] = await db.query<{ data: unknown }>("SELECT data FROM content WHERE name = $1", [name]);
  if (!row) throw new Error(`Không có dữ liệu "${name}" trong database`);
  return row.data;
}

export async function writeContent(db: Db, name: string, data: unknown): Promise<void> {
  await db.query(
    "INSERT INTO content (name, data) VALUES ($1, $2::jsonb) ON CONFLICT (name) DO UPDATE SET data = EXCLUDED.data, updated_at = now()",
    [name, JSON.stringify(data)],
  );
}

/** Database chỉ nằm trong bộ nhớ (e2e, bản xem thử trên cloud): khởi động lại là mất. */
export const temporaryDb = () => process.env.DATABASE_URL === "pglite://memory";

/** Đổi mỗi khi bất kỳ bộ dữ liệu nào được ghi (ghép giờ sửa của mọi dòng, không chỉ lấy giờ mới nhất). */
export async function contentVersion(db: Db): Promise<string> {
  const [row] = await db.query<{ version: string | null }>("SELECT string_agg(name || updated_at::text, ',' ORDER BY name) AS version FROM content");
  return row?.version ?? "";
}
