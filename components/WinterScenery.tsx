import styles from "@/components/WinterHeader.module.css";

export function WinterScenery() {
  return <span className={styles.scenery} aria-hidden="true">
    <svg className={styles.topSnow} viewBox="0 0 1440 42" preserveAspectRatio="none" fill="#eef7fc">
      <path d="M0 0H1440V14C1390 22 1350 8 1290 15C1240 21 1200 10 1145 16C1115 19 1108 36 1104 36C1100 36 1096 17 1065 14C1010 9 965 20 905 13C855 8 810 18 755 14C700 10 650 21 595 14C540 8 495 18 468 16C462 16 458 39 453 39C448 39 445 17 420 14C365 8 315 20 260 14C205 8 155 19 100 13C55 9 25 18 0 14Z" />
    </svg>
    {[false, true].map(right => <svg key={String(right)} className={`${styles.branch} ${right ? styles.rightBranch : ""}`} viewBox="0 0 180 100" fill="none">
      {[{ x: -8, y: 6, angle: 17, length: 114 }, { x: -6, y: 12, angle: 49, length: 94 }, { x: 0, y: 12, angle: 78, length: 73 }].map((branch, index) =>
        <g key={index} transform={`translate(${branch.x} ${branch.y}) rotate(${branch.angle})`} strokeLinecap="round">
          <path d={`M0 0H${branch.length}`} stroke="#607e5a" strokeWidth="2" />
          {Array.from({ length: 15 }, (_, needle) => {
            const x = 9 + needle * (branch.length - 15) / 15;
            const spread = 18 - needle * .8;
            return <g key={needle}>
              <path d={`M${x} 0l-11 -${spread}M${x} 0l-11 ${spread}`} stroke="#6b9974" strokeWidth="2.4" />
              <path d={`M${x - 1} -2l-9 -${spread - 3}`} stroke="#f1f8f7" strokeWidth="2.2" />
              <path d={`M${x - 1} 2l-8 ${spread - 4}`} stroke="#a5c8b0" strokeWidth="1" />
            </g>;
          })}
          <path d={`M4 -2Q${branch.length / 2} -6 ${branch.length - 10} -2`} stroke="#f5faf9" strokeWidth="3" />
        </g>)}
      <g fill="#c73e3f" stroke="#ea9a8c" strokeWidth=".7"><circle cx="30" cy="29" r="3.5"/><circle cx="37" cy="32" r="3"/><circle cx="30" cy="36" r="3.2"/></g>
    </svg>)}
    <svg className={styles.bottomSnow} viewBox="0 0 1440 20" preserveAspectRatio="none" fill="#eef4f7">
      <path d="M0 12C120 2 240 18 360 10C480 2 600 16 720 9C840 2 960 17 1080 10C1200 3 1320 16 1440 8V20H0Z" />
    </svg>
  </span>;
}
