"use client";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import type { Aim, GateView } from "./gate-view";
import styles from "./GateScene.module.css";

type Phase = "wait" | "loading" | "live" | "none";

const PER_PX = 0.45; // độ xoay cho mỗi px kéo
const STEP = 45; // độ xoay mỗi lần bấm nút
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/**
 * Khung của cánh cửa 3D: nhận tay kéo và hai nút xoay. Cửa vẽ bằng CSS (children) hiện ngay từ đầu; phần
 * WebGL (three.js) chỉ tải khi khách đưa chuột vào, kéo ngang hoặc bấm nút xoay, nên lượt mở trang không nặng thêm.
 * Kéo dọc trên điện thoại vẫn là cuộn trang.
 */
export function GateStage({ children, left, right }: { children: ReactNode; left: ReactNode; right: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const view = useRef<GateView | null>(null);
  const loading = useRef(false);
  const aim = useRef<Aim>({ yaw: 0, pitch: 0 });
  const drag = useRef<{ x: number; y: number; time: number; speed: number } | null>(null);
  const [phase, setPhase] = useState<Phase>("wait");

  const shut = (next: Phase) => {
    view.current?.close();
    view.current = null;
    aim.current = { yaw: 0, pitch: 0 };
    setPhase(next);
  };

  // Rời trang thì trả bộ nhớ đồ hoạ; quay lại thì bắt đầu từ bản CSS
  useEffect(() => () => shut("wait"), []);

  const open = async () => {
    if (view.current || loading.current || phase === "none") return;
    loading.current = true;
    setPhase("loading");
    try {
      const at = stage.current;
      const { openGate } = await import("./gate-view");
      // Chờ nhịp khép cửa lúc mở trang chạy xong, không thì cửa WebGL khép trước cửa CSS
      await Promise.all((at?.getAnimations({ subtree: true }) ?? []).filter((item) => item.timeline === document.timeline).map((item) => item.finished));
      if (!at || stage.current !== at) return setPhase("wait");
      view.current = openGate(at, aim.current, () => shut("none"));
      setPhase(view.current ? "live" : "none");
    } catch {
      setPhase("wait"); // mất mạng giữa chừng: lần chạm sau thử lại
    } finally {
      loading.current = false;
    }
  };

  const turn = (yaw: number, pitch = 0) => {
    aim.current.yaw += yaw;
    aim.current.pitch = clamp(aim.current.pitch + pitch, -28, 10);
    view.current?.wake();
  };
  const press = (yaw: number) => {
    turn(yaw);
    void open();
  };

  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, time: event.timeStamp, speed: 0 };
  };
  const onMove = (event: PointerEvent) => {
    const from = drag.current;
    if (!from) return;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    // Vuốt dọc ngang qua cửa là đang cuộn trang: chưa rõ là kéo ngang thì chưa tải gì
    if (!view.current && Math.abs(dx) <= Math.abs(dy)) return;
    void open();
    turn(dx * PER_PX, -dy * PER_PX * 0.6);
    drag.current = { x: event.clientX, y: event.clientY, time: event.timeStamp, speed: dx / Math.max(event.timeStamp - from.time, 1) };
  };
  // Buông tay thì cửa còn trôi thêm một đoạn theo đà
  const onUp = (event: PointerEvent) => {
    const from = drag.current;
    drag.current = null;
    if (!from || event.type !== "pointerup" || event.timeStamp - from.time > 60 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    turn(clamp(from.speed * 140, -160, 160) * PER_PX);
  };

  const button = "flex size-11 shrink-0 items-center justify-center rounded-btn border border-on-ink-faint text-on-ink hover:bg-ink-soft";
  return (
    <>
      <div
        ref={stage}
        data-gate={phase}
        className={styles.stage}
        onPointerEnter={(event) => void (event.pointerType === "mouse" && open())}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {children}
      </div>
      <div data-gate={phase} className={styles.controls}>
        <button type="button" className={button} aria-label="Xoay cửa sang trái" onClick={() => press(-STEP)}>
          {left}
        </button>
        <span className="text-small text-on-ink-muted">{phase === "loading" ? "Đang mở 3D" : "Kéo để xoay cửa"}</span>
        <button type="button" className={button} aria-label="Xoay cửa sang phải" onClick={() => press(STEP)}>
          {right}
        </button>
      </div>
    </>
  );
}
