"use client";

import { useState, type ComponentProps } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";

/** Ô mật khẩu có nút xem chữ đang gõ: gõ trên điện thoại hay nhầm mà không biết. */
export function PasswordInput(props: Omit<ComponentProps<typeof Input>, "type">) {
  const [shown, setShown] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <Input {...props} type={shown ? "text" : "password"} autoCapitalize="none" spellCheck={false} />
      <div className="action-row">
        <Button variant="secondary" type="button" icon={shown ? "eye-off" : undefined} onClick={() => setShown(!shown)}>
          {shown ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
        </Button>
      </div>
    </div>
  );
}
