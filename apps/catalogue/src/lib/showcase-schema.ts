import { z } from "zod";

/** Một bộ trưng bày chủ xưởng tự xếp ở trang quản lý; thứ tự bộ là thứ tự trong showcase.json. */
export const ShowcaseSetSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(2).max(60),
  note: z.string().max(200),
  /** Mã sản phẩm theo thứ tự trưng bày, mẫu đầu hiện ảnh lớn. Được rỗng: xoá mẫu cuối không làm hỏng cả trang khách. */
  skus: z.array(z.string()).max(24),
});

export type ShowcaseSet = z.infer<typeof ShowcaseSetSchema>;
