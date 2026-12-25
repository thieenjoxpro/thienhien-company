import { BoxGeometry, BufferGeometry, CylinderGeometry, EdgesGeometry, ExtrudeGeometry, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshPhongMaterial, Path, Shape, SphereGeometry, type Material } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/*
 * Khối 3D thật của cánh cửa ở hero, dựng bằng số đo px và chiều trục (y đi xuống) của GateScene.module.css:
 * cùng một điểm có cùng toạ độ ở hai bản, nên lúc thay hình CSS bằng hình này cửa không nhảy chỗ.
 * Mặt phẳng thì một tông, mặt tròn sáng tối theo đèn; đèn đứng yên nên xoay cửa thì thép loé ánh.
 */
type Point = [x: number, y: number];
type Ink = (token: string) => string;

const LEAF = { x: -124, y: -199, width: 248, height: 420 };
const RIDGES = [12, 61, 110, 159, 208];
const FIFTHS = [0, 72, 144, 216, 288].map((angle) => (angle * Math.PI) / 180);

const outline = <T extends Path>(into: T, points: Point[]) => into.setFromPoints(points.map(([x, y]) => ({ x, y })) as Parameters<T["setFromPoints"]>[0]) as T;
const box = (x: number, y: number, width: number, height: number): Point[] => [[x, y], [x + width, y], [x + width, y + height], [x, y + height]];

function plate(points: Point[], holes: Point[][], from: number, to: number) {
  const shape = outline(new Shape(), points);
  shape.holes = holes.map((hole) => outline(new Path(), hole));
  return new ExtrudeGeometry(shape, { depth: to - from, bevelEnabled: false }).translate(0, 0, from);
}

const ring = (radius: number, x = 0, y = 0, steps = 40): Point[] =>
  Array.from({ length: steps }, (_, step) => {
    const angle = (step / steps) * Math.PI * 2;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  });

/** Trụ tròn đứng, đo từ mép trên tới mép dưới. */
const rod = (radius: number, x: number, top: number, bottom: number, z: number) => new CylinderGeometry(radius, radius, bottom - top, 28).translate(x, (top + bottom) / 2, z);

/** Hoa mai năm cánh dập nổi, cùng hình với hoa văn thương hiệu. */
function blossom(x: number, y: number, size: number) {
  const place = (geometry: BufferGeometry) => geometry.scale(size, size, Math.max(size, 0.6)).translate(x, y, 8);
  const petals = FIFTHS.map((angle) => place(new SphereGeometry(16.5, 20, 12).scale(1, 1, 0.4).translate(0, -30, 0).rotateZ(angle)));
  const veins = FIFTHS.map((angle) => place(new SphereGeometry(1, 8, 16).scale(0.9, 15.5, 7.3).translate(0, -30, 0).rotateZ(angle)));
  return { petals, veins, heart: place(new SphereGeometry(11, 18, 10).scale(1, 1, 0.75)) };
}

/** Tôn sóng: mặt cắt gấp khúc kéo dài theo chiều cao cánh cửa. */
function corrugated() {
  const front: Point[] = [[0, -18], ...RIDGES.flatMap((x): Point[] => [[x, -18], [x + 5, -6], [x + 23, -6], [x + 28, -18]]), [LEAF.width, -18]];
  const back = front.map(([x, z]): Point => [x, z - 3]).reverse();
  return plate([...front, ...back], [], 0, LEAF.height).rotateX(Math.PI / 2).translate(LEAF.x, LEAF.y + LEAF.height, 0);
}

function diamond(cx: number, cy: number, halfWidth: number, halfHeight: number, height: number) {
  const base = [[cx + halfWidth, cy], [cx, cy + halfHeight], [cx - halfWidth, cy], [cx, cy - halfHeight]] as const;
  const faces = base.flatMap(([x, y], index) => {
    const next = base[(index + 1) % base.length] ?? base[0];
    return [cx, cy, 8 + height, x, y, 8.5, next[0], next[1], 8.5];
  });
  const geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(faces, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function buildGate(ink: Ink) {
  const steel = (token: string) => new MeshPhongMaterial({ color: ink(token), specular: ink("--color-ink-muted"), shininess: 45, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const seam = new LineBasicMaterial({ color: ink("--color-ink-muted") });
  const side = steel("--color-on-ink-faint");
  const front = steel("--color-line-strong");
  const pale = steel("--color-line");
  const white = steel("--color-ground");
  const gold = steel("--color-accent");
  // Màu các món này đổi khi rê chuột vào link nhóm hàng (gate-view đọc từ CSS)
  const tint = { panel: steel("--color-line"), valley: steel("--color-on-ink-faint"), ridge: steel("--color-line"), plate: steel("--color-line-strong"), hinge: steel("--color-line-strong") };

  const add = (to: Group, geometry: BufferGeometry, material: Material | Material[], edges = false) => {
    to.add(new Mesh(geometry, material));
    if (edges) to.add(new LineSegments(new EdgesGeometry(geometry, 30), seam));
  };
  const gate = new Group();
  const part = (parent = gate) => {
    const group = new Group();
    parent.add(group);
    return group;
  };
  const move = { upper: part(), lower: part(), hinge: part(), sheet: part(), plate: part(), post: part() };
  const barrel = part(move.hinge);

  add(gate, new BoxGeometry(540, 4, 400).translate(70, 228, 0), new MeshBasicMaterial({ color: ink("--color-ink-line") }));
  add(gate, plate([[-150, -225], [150, -225], [150, 225], [126, 225], [126, -201], [-126, -201], [-126, 225], [-150, 225]], [], -8, 4), [steel("--color-ink-soft"), steel("--color-ink-soft")], true);
  add(gate, plate(box(LEAF.x, LEAF.y, LEAF.width, LEAF.height), [box(-102, -177, 204, 228), box(-102, 73, 204, 126)], 0, 12), [front, side], true);

  // Pano: tấm phẳng, gờ viền nổi và hoa văn dập nổi ở cả hai mặt
  const panel = (group: Group, height: number, y: number, relief: (face: Group) => void) => {
    const slab = part(group);
    slab.position.set(-102, y, 0);
    add(slab, plate(box(0, 0, 204, height), [], 0, 8), [tint.panel, side], true);
    for (const back of [false, true]) {
      const face = part(slab);
      add(face, plate(box(12, 12, 180, height - 24), [box(20, 20, 164, height - 40)], 8, 13), [white, side], true);
      relief(face);
      if (!back) continue;
      // Mặt sau dập nông hơn: ngay sau pano là tấm tôn
      face.scale.z = 0.25;
      face.position.set(204, 0, 2);
      face.rotation.y = Math.PI;
    }
  };
  panel(move.upper, 228, -177, (face) => {
    const flowers = [blossom(102, 114, 1.25), ...[[40, 42], [164, 42], [40, 186], [164, 186]].map(([x = 0, y = 0]) => blossom(x, y, 0.32))];
    add(face, mergeGeometries(flowers.flatMap((flower) => flower.petals)), white);
    add(face, mergeGeometries(flowers.slice(0, 1).flatMap((flower) => flower.veins)), front);
    add(face, mergeGeometries(flowers.map((flower) => flower.heart)), gold);
  });
  panel(move.lower, 126, 73, (face) => add(face, diamond(102, 63, 64, 33, 20), white, true));

  add(move.sheet, corrugated(), [side, tint.ridge], true);
  const valleys = [0, ...RIDGES.map((x) => x + 28)].map((x, index) => new BoxGeometry((RIDGES[index] ?? LEAF.width) - x, LEAF.height, 1).translate(LEAF.x + (x + (RIDGES[index] ?? LEAF.width)) / 2, 11, -18));
  add(move.sheet, mergeGeometries(valleys), tint.valley);

  // Bản lề cối: cối dưới mang chốt, cối trên nhấc ra thì thấy chốt
  for (const top of [-160, 80]) {
    add(barrel, rod(15.4, -142, top + 6, top + 50, 16), [tint.hinge, pale, pale], true);
    add(move.hinge, rod(15.4, -142, top + 52, top + 96, 16), [tint.hinge, pale, pale], true);
    add(move.hinge, rod(5, -142, top + 16, top + 52, 16), white);
  }

  // Mâm nằm ngang trên sàn: vẽ đứng rồi ngả ra, lỗ bắt vít và lỗ cắm trụ là lỗ thật
  const flat = (geometry: BufferGeometry) => geometry.rotateX(Math.PI / 2).translate(245, 223, 50);
  add(move.plate, flat(plate(ring(64), [ring(13), ...[[-41, 0], [41, 0], [0, -41], [0, 41]].map(([x, y]) => ring(7, x, y, 20))], 0, 12)), [tint.plate, side], true);
  add(move.plate, flat(plate(ring(22), [ring(13)], 12, 15)), [side, side], true);
  add(move.post, rod(12, 245, -8, 221, 50), [front, pale, pale], true);
  add(move.post, rod(18, 245, -14, -4, 50), [side, pale, pale], true);
  add(move.post, new SphereGeometry(13, 24, 14).translate(245, -24, 50), pale);

  return { gate, move: { ...move, barrel }, tint };
}
