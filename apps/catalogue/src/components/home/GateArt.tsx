import styles from "./GateScene.module.css";

// Hình từng món của cánh cửa, vẽ một lần rồi dùng lại cho mọi lớp (<use>). Toạ độ là px ở cỡ gốc.
const PETALS = [0, 72, 144, 216, 288];
const RIDGES = [12, 61, 110, 159, 208];
const BOLTS: [number, number][] = [[24, 65], [106, 65], [65, 24], [65, 106]];

/** Hoa mai năm cánh dập nổi: cùng hình với hoa văn thương hiệu (public/brand/hoa-van.svg). */
function Blossom({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      {PETALS.map((angle) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <circle cx="1.5" cy="-28.5" r="17" className={styles.shade} />
          <circle cy="-31" r="17" className={styles.lit} />
          <path d="M0 -44V-22" className={styles.crease} />
        </g>
      ))}
      <circle r="11" className={styles.heart} />
    </g>
  );
}

/** Kho hình của cảnh, không hiện: các lớp trong GateScene trỏ tới bằng mã bắt đầu với "cua-". */
export function GateArt() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
      <symbol id="cua-khung-bao" viewBox="0 0 300 450">
        <path d="M0 0H300V450H276V24H24V450H0Z" className={styles.face} />
      </symbol>
      <symbol id="cua-canh" viewBox="0 0 248 420">
        <path fillRule="evenodd" d="M0 0H248V420H0ZM22 22V250H226V22ZM22 272V398H226V272Z" className={styles.face} />
      </symbol>
      <symbol id="cua-pano-tren" viewBox="0 0 204 228">
        <path d="M0 0H204V228H0Z" className={styles.face} />
      </symbol>
      <symbol id="cua-pano-tren-noi" viewBox="0 0 204 228">
        <path fillRule="evenodd" d="M12 12H192V216H12ZM20 20V208H184V20Z" className={styles.lit} />
        <Blossom x={102} y={114} size={1.25} />
        {[[40, 42], [164, 42], [40, 186], [164, 186]].map(([x, y]) => (
          <Blossom key={`${x}-${y}`} x={x ?? 0} y={y ?? 0} size={0.32} />
        ))}
      </symbol>
      <symbol id="cua-pano-duoi" viewBox="0 0 204 126">
        <path d="M0 0H204V126H0Z" className={styles.face} />
      </symbol>
      <symbol id="cua-pano-duoi-noi" viewBox="0 0 204 126">
        <path fillRule="evenodd" d="M12 12H192V114H12ZM20 20V106H184V20Z" className={styles.lit} />
        <path d="M102 30L166 63H102Z" className={styles.mid} />
        <path d="M102 30L38 63H102Z" className={styles.lit} />
        <path d="M102 96L166 63H102Z" className={styles.shade} />
        <path d="M102 96L38 63H102Z" className={styles.mid} />
      </symbol>
      <symbol id="cua-ton" viewBox="0 0 248 420">
        <path d="M0 0H248V420H0Z" className={styles.face} />
      </symbol>
      <symbol id="cua-ton-song" viewBox="0 0 248 420">
        {RIDGES.map((x) => (
          <path key={x} d={`M${x} 0h28v420h-28Z`} className={styles.face} />
        ))}
      </symbol>
      <symbol id="cua-coi" viewBox="0 0 28 40">
        <path d="M2 5V36a12 4 0 0 0 24 0V5Z" className={styles.mid} />
        <path d="M2 5V36a12 4 0 0 0 7 3.6V5Z" className={styles.shade} />
        <path d="M14 5H21V39.3a12 4 0 0 1 -7 .7Z" className={styles.lit} />
        <ellipse cx="14" cy="5" rx="12" ry="4" className={styles.cap} />
      </symbol>
      <symbol id="cua-tru" viewBox="0 0 44 250">
        <path d="M10 26V250H34V26Z" className={styles.mid} />
        <path d="M10 26V250H16V26Z" className={styles.shade} />
        <path d="M21 26V250H28V26Z" className={styles.lit} />
        <path d="M4 22h36v10H4Z" className={styles.shade} />
        <circle cx="22" cy="14" r="13" className={styles.mid} />
        <path d="M22 1a13 13 0 0 1 9 22.4A16 16 0 0 0 22 1Z" className={styles.lit} />
      </symbol>
      <symbol id="cua-mam" viewBox="0 0 130 130">
        <circle cx="65" cy="65" r="64" className={styles.face} />
      </symbol>
      <symbol id="cua-mam-mat" viewBox="0 0 130 130">
        <circle cx="65" cy="65" r="64" className={styles.face} />
        <circle cx="65" cy="65" r="22" className={styles.shade} />
        {BOLTS.map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="7" className={styles.shade} />
        ))}
      </symbol>
    </svg>
  );
}
