import { setTypeSize } from "@/actions/display";
import { ChoiceButton } from "@/components/ui/Choice";
import { Icon } from "@/components/ui/Icon";

// Cả hai là form thường: chưa tải xong JS vẫn bấm được.

/** Hai lựa chọn cỡ chữ cho máy đang dùng: đầu menu và trang đăng nhập. */
export function TypeSwitch({ large, className }: { large: boolean; className?: string }) {
  return (
    <form action={setTypeSize} className={className}>
      <div role="group" aria-label="Cỡ chữ" className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">Cỡ chữ</span>
        <ChoiceButton type="submit" name="co-chu" value="thuong" size="sm" active={!large} className="grow">
          Thường
        </ChoiceButton>
        <ChoiceButton type="submit" name="co-chu" value="lon" size="sm" active={large} className="grow">
          Lớn
        </ChoiceButton>
      </div>
    </form>
  );
}

/** Một nút trên đầu trang navy (máy tính): menu trái dài hơn màn hình nên không để nút này dưới đó. */
export function TypeToggle({ large }: { large: boolean }) {
  return (
    <form action={setTypeSize}>
      <button type="submit" name="co-chu" value={large ? "thuong" : "lon"} className="flex min-h-11 items-center gap-2 font-semibold hover:underline">
        <Icon name="type" className="size-5" />
        {large ? "Thu nhỏ chữ" : "Phóng to chữ"}
      </button>
    </form>
  );
}
