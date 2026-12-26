import type { Product } from "catalogue/schema";

/** Đơn vị tính nhận được, đúng danh sách của ProductSchema. Để riêng để component client không kéo zod theo. */
export const UNITS = ["cái", "bộ", "tấm", "mét", "kg"] as const satisfies Product["unit"][];
