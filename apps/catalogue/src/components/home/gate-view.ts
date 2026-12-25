import { AmbientLight, DirectionalLight, Group, LineSegments, Mesh, PerspectiveCamera, Scene, WebGLRenderer, type Material } from "three";
import { buildGate } from "./gate-model";
import styles from "./GateScene.module.css";

/** Góc khách muốn xoay tới, tính bằng độ, cộng thêm vào góc nhìn sẵn có của cảnh. */
export interface Aim {
  yaw: number;
  pitch: number;
}

export interface GateView {
  wake: () => void;
  close: () => void;
}

const DEGREE = Math.PI / 180;
const PIVOT = { x: 40, z: 20 }; // trục xoay nằm giữa cửa và mâm
const SETTLE = 90; // ms, cửa bám theo tay êm chứ không giật

/**
 * Vẽ cánh cửa bằng WebGL đè lên bản CSS. Bản CSS vẫn nằm dưới (ẩn) và vẫn là nơi duy nhất quyết định cỡ, góc
 * nhìn, quãng tháo rời theo cuộn và màu khi rê chuột: ở đây chỉ đọc lại giá trị đang có của nó.
 * Chỉ vẽ khi có gì đổi. Máy không có WebGL thì trả null.
 */
export function openGate(stage: HTMLElement, aim: Aim, onLost: () => void): GateView | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return null;
  }
  const find = (name: string) => stage.querySelector(`.${styles[name]}`) ?? stage;
  const css = (name: string) => getComputedStyle(find(name));
  const root = getComputedStyle(document.documentElement);
  const { gate, move, tint } = buildGate((token) => root.getPropertyValue(token).trim());
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  // Trục y của CSS đi xuống: lật cả cảnh một lần ở ngoài cùng, bên trong giữ nguyên số đo CSS
  const scene = new Scene();
  const flip = new Group();
  const tilt = new Group();
  const lean = new Group();
  const turn = new Group();
  const hand = new Group();
  flip.scale.y = -1;
  tilt.matrixAutoUpdate = false;
  hand.position.set(PIVOT.x, 0, PIVOT.z);
  gate.position.set(-PIVOT.x, 0, -PIVOT.z);
  scene.add(flip.add(tilt.add(lean.add(turn.add(hand.add(gate))))), new AmbientLight("white", Math.PI * 0.36));
  // Đèn chính trên cao bên trái, đèn phụ yếu bên phải tách cạnh khỏi nền tối
  for (const [x, y, z, power] of [[-0.55, 0.45, 0.75, 0.66], [0.9, 0.1, 0.25, 0.22]] as const) {
    const lamp = new DirectionalLight("white", Math.PI * power);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }

  const distance = parseFloat(getComputedStyle(stage).perspective) || 1400;
  const camera = new PerspectiveCamera(50, 1, 100, distance * 2);
  camera.position.z = distance;

  const now = { yaw: 0, pitch: 0 };
  let frame = 0;
  let last = 0;

  const draw = (time: number) => {
    const share = still.matches ? 1 : 1 - Math.exp(-Math.max(time - last, 0) / SETTLE);
    last = time;
    now.yaw += (aim.yaw - now.yaw) * share;
    now.pitch += (aim.pitch - now.pitch) * share;
    const moving = Math.abs(aim.yaw - now.yaw) + Math.abs(aim.pitch - now.pitch) > 0.05;
    if (!moving) Object.assign(now, aim);
    tilt.matrix.fromArray(new DOMMatrix(css("tilt").transform).toFloat64Array());
    tilt.matrixWorldNeedsUpdate = true;
    turn.rotation.y = parseFloat(css("turn").rotate.split(" ").at(-1) ?? "0") * DEGREE;
    lean.rotation.x = now.pitch * DEGREE;
    hand.rotation.y = now.yaw * DEGREE;
    for (const [name, group] of Object.entries(move)) {
      const [x = 0, y = 0, z = 0] = css(name).translate.split(" ").map((length) => parseFloat(length) || 0);
      group.position.set(x, y, z);
    }
    // Rời góc nhìn đầu thì lùi cảnh lại cho mọi món còn trong khung, đang tháo rời thì lùi thêm
    const away = 1 - Math.exp(-7.5 * (1 - Math.cos(hand.rotation.y)));
    hand.scale.setScalar(1 - away * (0.18 + 0.1 * Math.min(Math.abs(move.hinge.position.x) / 130, 1)));
    renderer.render(scene, camera);
    stage.dataset.yaw = String(Math.round(now.yaw));
    frame = moving ? requestAnimationFrame(draw) : 0;
  };
  const wake = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(draw);
  };

  const paint = () => {
    const pick = (name: string, property: string, token: string) => css(name).getPropertyValue(property).trim() || root.getPropertyValue(token).trim();
    tint.panel.color.set(pick("panel", "--base", "--color-line"));
    tint.valley.color.set(pick("sheet", "--front", "--color-on-ink-faint"));
    tint.ridge.color.set(pick("sheet", "--ridge", "--color-line"));
    tint.plate.color.set(pick("plate", "--front", "--color-line-strong"));
    tint.hinge.color.set(pick("hinge", "--mid", "--color-line-strong"));
    wake();
  };
  const fit = () => {
    const { clientWidth, clientHeight } = stage;
    if (!clientWidth || !clientHeight) return;
    camera.aspect = clientWidth / clientHeight;
    camera.fov = (2 * Math.atan(clientHeight / 2 / distance)) / DEGREE;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(clientWidth, clientHeight, false);
    if (frame) cancelAnimationFrame(frame);
    draw(performance.now());
  };
  const onScroll = () => {
    const { top, bottom } = stage.getBoundingClientRect();
    if (bottom > 0 && top < innerHeight) wake();
  };

  const canvas = renderer.domElement;
  canvas.className = styles.canvas ?? "";
  canvas.ariaHidden = "true";
  canvas.addEventListener("webglcontextlost", onLost);
  stage.append(canvas);
  const off = new AbortController();
  addEventListener("scroll", onScroll, { passive: true, signal: off.signal });
  for (const type of ["pointerover", "pointerout", "focusin", "focusout"]) stage.parentElement?.addEventListener(type, paint, { signal: off.signal });
  const watch = new ResizeObserver(fit);
  watch.observe(stage);
  fit();

  return {
    wake,
    close() {
      off.abort();
      watch.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", onLost);
      scene.traverse((item) => {
        if (!(item instanceof Mesh || item instanceof LineSegments)) return;
        item.geometry.dispose();
        for (const material of [item.material].flat() as Material[]) material.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      delete stage.dataset.yaw;
    },
  };
}
