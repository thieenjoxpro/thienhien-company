/** Cuộn tới lỗi đầu tiên (phần tử có data-error) và đặt con trỏ vào ô đó. Gọi sau khi đặt lỗi vào state: chờ vẽ xong mới tìm. */
export function scrollToError() {
  window.requestAnimationFrame(() => {
    const first = document.querySelector<HTMLElement>("[data-error]");
    first?.scrollIntoView({ block: "center" });
    first?.querySelector<HTMLElement>("input, button")?.focus({ preventScroll: true });
  });
}
