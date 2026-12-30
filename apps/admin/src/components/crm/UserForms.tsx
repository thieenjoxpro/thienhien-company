"use client";

import { createUserAction, setPasswordAction, toggleUserAction } from "@/actions/users";
import { PasswordInput } from "@/components/admin/PasswordInput";
import { Button } from "@/components/ui/Button";
import { GroupError, Input } from "@/components/ui/Field";
import { FormBar, FormSection } from "@/components/ui/Form";
import { useFormAction } from "@/components/ui/use-form-action";

const HINT = "Từ 8 ký tự. Dùng một câu ngắn dễ nhớ cũng được.";

export function NewUserForm() {
  const [state, action, pending] = useFormAction(createUserAction);
  return (
    <form key={state?.nonce} action={action} noValidate className="flex flex-col gap-8">
      <FormSection title="Đăng nhập" note="Đưa tên và mật khẩu này cho người dùng, họ tự đổi lại sau ở trang Tài khoản.">
        <Input
          label="Tên đăng nhập mới"
          name="username"
          autoComplete="off"
          autoCapitalize="none"
          required
          defaultValue={state?.values.username ?? ""}
          error={state?.errors.username}
          hint="Chữ thường không dấu, ví dụ chi.lan."
        />
        <PasswordInput label="Mật khẩu cho người này" name="password" autoComplete="new-password" required error={state?.errors.password} hint={HINT} />
      </FormSection>
      <FormBar label="Tạo tài khoản" pending={pending} back="/tai-khoan" failed={state} />
    </form>
  );
}

export function PasswordForm({ id }: { id: number }) {
  const [state, action, pending] = useFormAction(setPasswordAction);
  return (
    <form key={state?.nonce} action={action} noValidate className="flex max-w-xl flex-col gap-6">
      <input type="hidden" name="id" value={id} />
      <PasswordInput label="Mật khẩu mới" name="password" autoComplete="new-password" error={state?.errors.password} hint={HINT} />
      <GroupError message={state?.errors.form} />
      <div className="action-row">
        <Button variant="primary" size="lg" type="submit" disabled={pending}>
          Đổi mật khẩu
        </Button>
      </div>
    </form>
  );
}

export function ToggleUserForm({ id, disabled }: { id: number; disabled: boolean }) {
  const [state, action, pending] = useFormAction(toggleUserAction);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="intent" value={disabled ? "bat" : "tat"} />
      <Button variant={disabled ? "secondary" : "danger"} icon={disabled ? "check" : "ban"} type="submit" disabled={pending}>
        {disabled ? "Bật lại tài khoản" : "Tắt tài khoản này"}
      </Button>
      <GroupError message={state?.errors.toggle ?? state?.errors.form} />
    </form>
  );
}
