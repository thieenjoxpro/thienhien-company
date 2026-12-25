"use client";

import { useActionState } from "react";
import { PasswordInput } from "@/components/admin/PasswordInput";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { signIn, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, null);
  return (
    <form action={action} noValidate className="flex flex-col gap-6">
      <Input label="Tên đăng nhập" name="username" autoComplete="username" autoCapitalize="none" defaultValue={state?.username} />
      <PasswordInput label="Mật khẩu" name="password" autoComplete="current-password" error={state?.error} />
      <Button type="submit" variant="primary" size="lg" disabled={pending}>
        Đăng nhập quản trị
      </Button>
    </form>
  );
}
