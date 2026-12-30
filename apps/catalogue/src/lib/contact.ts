// Đổi số trong site.config thành link. Trường null thì trả null để phần tử không render.
import type { SiteContact } from "./site-schema";

export function zaloLink(number: string | null): string | null {
  return number ? `https://zalo.me/${number.replace(/\D/g, "")}` : null;
}

/** Người nghe máy và ghi chú cạnh số điện thoại: "Hạnh, có Zalo". */
export function contactNote(contact: SiteContact): string {
  return [contact.name, contact.zalo ? "có Zalo" : contact.note].filter(Boolean).join(", ");
}

export function telLink(phone: string | null): string | null {
  return phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : null;
}
