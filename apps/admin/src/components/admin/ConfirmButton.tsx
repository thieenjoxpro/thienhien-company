"use client";

import type { MouseEvent, ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import type { IconName } from "@/components/ui/Icon";

interface Props {
  question: string;
  name?: string;
  value?: string;
  icon?: IconName;
  /** Câu đầy đủ khi chữ trên nút đã rút gọn để đứng vừa trong dòng danh sách. */
  label?: string;
  children: ReactNode;
}

/** Nút gửi form có hỏi lại trước khi làm việc không hoàn tác được (huỷ, xoá). */
export function ConfirmButton({ question, name, value, icon = "trash", label, children }: Props) {
  const ask = (event: MouseEvent<HTMLButtonElement>) => {
    if (!window.confirm(question)) event.preventDefault();
  };
  return (
    <Button variant="danger" icon={icon} type="submit" name={name} value={value} formNoValidate aria-label={label} onClick={ask}>
      {children}
    </Button>
  );
}
