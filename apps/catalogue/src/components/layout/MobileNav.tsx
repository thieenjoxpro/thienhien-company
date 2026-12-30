"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { telLink, zaloLink } from "@/lib/contact";
import type { MenuGroup } from "@/lib/menu";
import { site } from "@/lib/site.config";
import { Logo } from "./Logo";

const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex='-1'])";
const menuLink = "flex min-h-11 min-w-11 items-center text-base font-semibold";

interface Props {
  groups: MenuGroup[];
  phone: string | null;
  zaloWholesale: string | null;
  /** Trang giới thiệu đã có chữ hoặc ảnh; chưa có thì menu bỏ link đó. */
  hasAbout: boolean;
}

/**
 * Menu dưới 1024px, mở toàn màn hình bằng <dialog> gốc (lớp trên cùng, không cần position: fixed).
 * Tab bị giữ trong menu, Esc đóng, đóng xong focus về nút mở.
 */
export function MobileNav({ groups, phone, zaloWholesale, hasAbout }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const zalo = zaloLink(zaloWholesale);
  const tel = telLink(phone);

  const open = () => {
    dialog.current?.showModal();
    setIsOpen(true);
  };
  const close = () => dialog.current?.close();

  // Giữ Tab trong menu: qua phần tử cuối thì về phần tử đầu và ngược lại (Esc do <dialog> tự xử lý)
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const keepFocusInside = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const first = items[0];
      const last = items.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    node.addEventListener("keydown", keepFocusInside);
    return () => node.removeEventListener("keydown", keepFocusInside);
  }, []);

  return (
    <>
      <button
        ref={opener}
        type="button"
        aria-label="Mở menu"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={open}
        className="flex size-12 items-center justify-center rounded-btn border-2 border-line lg:hidden"
      >
        <Menu size={22} strokeWidth={2} aria-hidden />
      </button>
      <dialog
        ref={dialog}
        aria-label="Menu"
        onClose={() => {
          setIsOpen(false);
          opener.current?.focus();
        }}
        className="m-0 size-full max-h-none max-w-none bg-ground p-0 text-ink"
      >
        <Container className="flex h-18 items-center justify-between border-b border-line">
          <Logo onClick={close} />
          <button type="button" aria-label="Đóng menu" onClick={close} className="flex size-11 items-center justify-center">
            <X size={22} strokeWidth={2} aria-hidden />
          </button>
        </Container>
        <Container as="nav" aria-label="Menu chính" className="py-8">
          <ul className="mb-8">
            {groups.map((group) => (
              <li key={group.slug}>
                <Link href={`/danh-muc/${group.slug}`} onClick={close} className="flex min-h-12 items-center border-b border-line font-display text-h3 uppercase">
                  {group.name}
                </Link>
              </li>
            ))}
            {hasAbout ? (
              <li>
                <Link href="/gioi-thieu" onClick={close} className="flex min-h-12 items-center border-b border-line font-display text-h3 uppercase">
                  Giới thiệu xưởng
                </Link>
              </li>
            ) : null}
          </ul>
          <ul className="mb-8">
            <li>
              <Link href="/trung-bay" onClick={close} className={menuLink}>
                Mẫu trưng bày
              </Link>
            </li>
            <li>
              <Link href="/san-pham?sx=moi" onClick={close} className={menuLink}>
                Hàng mới về
              </Link>
            </li>
            <li>
              <Link href="/hoi-gia" onClick={close} className={menuLink}>
                Danh sách hỏi giá
              </Link>
            </li>
          </ul>
          <div className="flex flex-col gap-3">
            {zalo ? (
              <Button asChild variant="zalo">
                <a href={zalo} target="_blank" rel="noopener noreferrer">
                  {site.mainAction}
                </a>
              </Button>
            ) : null}
            {tel ? (
              <Button asChild variant="outline">
                <a href={tel}>Gọi xưởng</a>
              </Button>
            ) : null}
          </div>
        </Container>
      </dialog>
    </>
  );
}
