// Số liệu trang Tổng quan: tiền bán, tiền thu về hôm nay và trong tháng, theo ngày tháng giờ Việt Nam.
import { todayVN } from "@/lib/sales/dates";
import { getDb } from "../db";
import { LIVE_PAYMENTS, vnMidnight } from "./sql";

export interface SalesTotals {
  soldToday: number;
  soldMonth: number;
  paidToday: number;
  paidMonth: number;
  ordersToday: number;
}

export async function salesTotals(now = new Date()): Promise<SalesTotals> {
  const today = todayVN(now);
  const params = [today, `${today.slice(0, 7)}-01`];
  const db = await getDb();
  const [day, month] = [vnMidnight("$1"), vnMidnight("$2")];
  const [[sold], [paid]] = await Promise.all([
    db.query<{ day: number; month: number; count: number }>(
      `SELECT COALESCE(sum(total) FILTER (WHERE created_at >= ${day}), 0)::float8 AS day, COALESCE(sum(total), 0)::float8 AS month,
         (count(*) FILTER (WHERE created_at >= ${day}))::int AS count
       FROM orders WHERE cancelled_at IS NULL AND created_at >= ${month}`,
      params,
    ),
    db.query<{ day: number; month: number }>(
      `SELECT COALESCE(sum(p.amount) FILTER (WHERE p.created_at >= ${day}), 0)::float8 AS day, COALESCE(sum(p.amount), 0)::float8 AS month
       FROM ${LIVE_PAYMENTS} AND p.created_at >= ${month}`,
      params,
    ),
  ]);
  return { soldToday: sold?.day ?? 0, soldMonth: sold?.month ?? 0, ordersToday: sold?.count ?? 0, paidToday: paid?.day ?? 0, paidMonth: paid?.month ?? 0 };
}
