import { getDb } from "@/lib/server/db";

export const dynamic = "force-dynamic";

// Docker hỏi mỗi 30 giây: database trả lời thì 200. Lần hỏi đầu cũng là lúc migration chạy, không đợi người đầu tiên mở trang.
export async function GET() {
  try {
    await (await getDb()).query("SELECT 1");
    return new Response("ok");
  } catch (error) {
    console.error("Chưa dùng được database", error);
    return new Response("Chưa dùng được database", { status: 503 });
  }
}
