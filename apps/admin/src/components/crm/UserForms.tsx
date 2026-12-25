"use client";

import { useActionState } from "react";
import { createUserAction, setPasswordAction, toggleUserAction } from "@/actions/users";
import { GroupError } from "@/components/admin/Field";
import { PasswordInput } from "@/components/admin/PasswordInput";
import { Button } from "catalogue/ui/Button";
import { Input } from "catalogue/ui/Input";
import type { FormState } from "@/lib/admin/form";

const HINT = "Từ 8 ký tự. Dùng một câu ngắn dễ nhớ cũng được.";

export function NewUserForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createUserAction, null);
  return (
    <form key={state?.nonce} action={action} noValidate className="flex max-w-xl flex-col gap-6">
      <Input big label="Tên đăng nhập mới" name="username" autoComplete="off" autoCapitalize="none" defaultValue={state?.values.username ?? ""} error={state?.errors.username} hint="Chữ thường không dấu, ví dụ chi.lan." />
      <PasswordInput big label="Mật khẩu cho người này" name="password" autoComplete="new-password" error={state?.errors.password} hint={HINT} />
      <div>
        <Button variant="dark" size="xl" type="submit" disabled={pending}>
          Tạo tài khoản
        </Button>
      </div>
    </form>
  );
}

export function PasswordForm({ id }: { id: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(setPasswordAction, null);
  return (
    <form key={state?.nonce} action={action} noValidate className="flex max-w-xl flex-col gap-6">
      <input type="hidden" name="id" value={id} />
      <PasswordInput big label="Mật khẩu mới" name="password" autoComplete="new-password" error={state?.errors.password} hint={HINT} />
      <div>
        <Button variant="dark" size="xl" type="submit" disabled={pending}>
          Đổi mật khẩu
        </Button>
      </div>
    </form>
  );
}

export function ToggleUserForm({ id, disabled }: { id: number; disabled: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(toggleUserAction, null);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="intent" value={disabled ? "bat" : "tat"} />
      <Button variant="outline" size="sale" type="submit" disabled={pending}>
        {disabled ? "Bật lại tài khoản" : "Tắt tài khoản này"}
      </Button>
      <GroupError message={state?.errors.toggle} />
    </form>
  );
}
