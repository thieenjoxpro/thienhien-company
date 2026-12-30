"use client";

import { setNoteDoneAction } from "@/actions/customers";
import { Button } from "@/components/ui/Button";
import { useFormAction } from "@/components/ui/use-form-action";

interface Props {
  id: number;
  done: boolean;
  /** Gọi ngay khi bấm, trước khi máy chủ trả lời. */
  onSend?: () => void;
}

/** Đánh dấu một việc hẹn đã xong; bấm nhầm thì nút này lấy lại việc đó. */
export function FinishNote({ id, done, onSend }: Props) {
  const [state, action] = useFormAction(setNoteDoneAction);
  return (
    <form action={action} onSubmit={onSend}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="done" value={done ? "" : "1"} />
      <Button variant="secondary" fit type="submit">
        {done ? "Lấy lại việc này" : "Xong việc này"}
      </Button>
      {state?.errors.form ? (
        <p role="alert" className="mt-1 text-meta text-danger">
          {state.errors.form}
        </p>
      ) : null}
    </form>
  );
}
