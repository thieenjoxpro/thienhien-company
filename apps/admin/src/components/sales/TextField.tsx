"use client";

import type { ComponentProps } from "react";
import { Input } from "@/components/ui/Field";

type Props = Omit<ComponentProps<typeof Input>, "value" | "onChange"> & { value: string; onChange: (text: string) => void };

/** Input giữ chữ trong state của màn bán hàng: onChange trả thẳng chữ. */
export function TextField({ onChange, ...rest }: Props) {
  return <Input onChange={(event) => onChange(event.target.value)} {...rest} />;
}
