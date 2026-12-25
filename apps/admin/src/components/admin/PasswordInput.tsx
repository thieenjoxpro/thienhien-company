"use client";

import { useState, type ComponentProps } from "react";
import { Button } from "catalogue/ui/Button";
import { Input } from "catalogue/ui/Input";

/** Ô mật khẩu có nút xem chữ đang gõ: gõ trên điện thoại hay nhầm mà không biết. */
export function PasswordInput(props: Omit<ComponentProps<typeof Input>, "type">) {
  const [shown, setShown] = useState(false);
  return (
    <div className="flex flex-col items-start gap-3">
      <div className="w-full">
        <Input {...props} type={shown ? "text" : "password"} autoCapitalize="none" spellCheck={false} />
      </div>
      <Button variant="outline" size="sale" type="button" onClick={() => setShown(!shown)}>
        {shown ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
      </Button>
    </div>
  );
}
