import { finishNoteAction } from "@/actions/customers";
import { Button } from "catalogue/ui/Button";

/** Đánh dấu một việc hẹn đã xong. */
export function FinishNote({ id }: { id: number }) {
  return (
    <form action={finishNoteAction}>
      <input type="hidden" name="id" value={id} />
      <Button variant="outline" size="sale" type="submit">
        Xong việc này
      </Button>
    </form>
  );
}
