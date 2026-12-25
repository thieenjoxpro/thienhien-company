import { join } from "node:path";
import { serverMode } from "@/lib/server/mode";
import { serveImage } from "@/lib/server/uploads";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const dirs = serverMode() ? [process.env.UPLOAD_DIR ?? join(/* turbopackIgnore: true */ process.cwd(), ".data/uploads")] : [];
  return serveImage(dirs, "products", (await params).file);
}
