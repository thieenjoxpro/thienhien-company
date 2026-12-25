"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

/** Copy một đoạn chữ soạn sẵn (tin nhắc nợ). Trình duyệt không cho copy thì hiện đoạn chữ để copy tay. */
export function CopyText({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "done" | "manual">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
    } catch {
      setState("manual");
    }
  };
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-4">
      <div className="action-row">
        <Button variant="secondary" onClick={copy}>
          Copy tin nhắc nợ
        </Button>
      </div>
      <p role="status" className={state === "done" ? "font-semibold text-success" : "font-semibold"}>
        {state === "done" ? "Đã copy. Mở Zalo của khách rồi dán vào." : state === "manual" ? "Máy không cho copy tự động. Giữ vào đoạn dưới để copy." : null}
      </p>
      {state === "idle" ? null : <p className="rounded-input border border-line bg-surface p-4 whitespace-pre-line">{text}</p>}
    </div>
  );
}
