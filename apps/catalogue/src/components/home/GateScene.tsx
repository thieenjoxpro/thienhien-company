import { RotateCcw, RotateCw } from "lucide-react";
import Link from "next/link";
import { FORWARD } from "@/components/catalogue/ProductCard";
import { cn } from "@/lib/cn";
import { GateArt } from "./GateArt";
import styles from "./GateScene.module.css";
import { GateStage } from "./GateStage";

export interface GateGroup {
  slug: string;
  name: string;
  count: number;
}

/** Một món có độ dày: cùng một hình xếp chồng nhiều lớp, lớp cuối là mặt trước. */
function Stack({ art, front = art, layers, className }: { art: string; front?: string; layers: number; className?: string }) {
  return (
    <div className={cn(styles.stack, className)}>
      {Array.from({ length: layers }, (_, index) => (
        <svg key={index}>
          <use href={`#cua-${index === layers - 1 ? front : art}`} />
        </svg>
      ))}
    </div>
  );
}

const Single = ({ art, className }: { art: string; className?: string }) => (
  <svg className={cn(styles.board, className)}>
    <use href={`#cua-${art}`} />
  </svg>
);

/**
 * Cánh cửa sắt 3D ở hero, ráp từ đúng bốn nhóm hàng của xưởng. Mở trang thì cửa khép lại; cuộn thì
 * cửa tháo rời theo thứ tự pano, bản lề, tôn, mâm, và vạch vàng của nhóm đó chạy đầy. Toàn bộ là CSS
 * (GateScene.module.css), không JS. Hình chỉ để trang trí nên ẩn với trình đọc màn hình; lối vào từng
 * nhóm là các link bên dưới, không bị biến hình nên luôn bấm được.
 */
export function GateScene({ groups, className }: { groups: GateGroup[]; className?: string }) {
  return (
    <div data-scene="" className={cn(styles.scene, "flex flex-col", className)}>
      <GateArt />
      <GateStage left={<RotateCcw size={20} strokeWidth={2} aria-hidden />} right={<RotateCw size={20} strokeWidth={2} aria-hidden />}>
        <div aria-hidden className={styles.tilt}>
          <div className={styles.turn}>
            <div className={styles.floor} />
            <Stack art="khung-bao" layers={4} className={styles.jamb} />
            <div className={styles.leaf}>
              <div className={styles.sheet}>
                <Stack art="ton" layers={2} />
                <Stack art="ton-song" layers={4} className={styles.ridges} />
              </div>
              <Stack art="canh" layers={4} className={styles.frame} />
              <Stack art="pano-tren" front="pano-tren-noi" layers={4} className={cn(styles.panel, styles.upper)} />
              <Stack art="pano-duoi" front="pano-duoi-noi" layers={4} className={cn(styles.panel, styles.lower)} />
            </div>
            {[styles["high-spot"], styles["low-spot"]].map((place) => (
              <div key={place} className={cn(styles.hinge, place)}>
                <Single art="coi" className={styles.foot} />
                <Single art="coi" className={styles.barrel} />
              </div>
            ))}
            <Stack art="mam" front="mam-mat" layers={4} className={styles.plate} />
            <Single art="tru" className={styles.post} />
          </div>
        </div>
      </GateStage>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-2 px-6 pb-6 xl:grid-cols-4 lg:pr-16 lg:pb-8 lg:pl-8">
        {groups.map((group) => (
          <li key={group.slug} data-part={group.slug} className={styles.part}>
            {/* prefetch tắt: JS của trang nhóm hàng không cộng vào lượt tải đầu của trang chủ */}
            <Link href={`/danh-muc/${group.slug}`} transitionTypes={FORWARD} prefetch={false} className="flex min-h-11 flex-col pt-2 text-small font-semibold text-on-ink hover:underline">
              {group.name}
              <span className="text-label font-normal text-on-ink-muted">{group.count} mẫu</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
