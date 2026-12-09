import styles from "@/components/WinterHeader.module.css";

export function WinterTree() {
  return (
    <svg className={styles.tree} viewBox="0 0 64 88" fill="none" aria-hidden="true" focusable="false">
      <ellipse cx="32" cy="83" rx="29" ry="4" fill="#edf5ef" />
      <path d="M28 70h8v12h-8z" fill="#96734e" />
      <path d="M32 12 15 36h8L10 54h9L4 75c18 5 38 5 56 0L45 54h9L41 36h8Z" fill="#37754c" />
      <path d="M32 12 15 36h8L10 54h9L4 75c9 2 18 3 28 3Z" fill="#4d8b5b" />
      <path d="m26 21 6-9 7 10-7-3ZM17 34l-2 2h8l-4 6 13-4 13 2-4-4h8l-3-4c-9 4-19 5-29 2ZM13 51l-3 3h9l-4 6 17-5 17 4-4-5h9l-3-4c-13 4-26 5-38 1ZM8 70l-4 5c18 5 38 5 56 0l-4-6c-16 5-32 5-48 1Z" fill="#eff6ed" />
      <g strokeLinecap="round">
        {Array.from({ length: 12 }, (_, row) => {
          const y = 24 + row * 4;
          const spread = 6 + row * 1.5;
          return <g key={row}>
            <path d={`M32 ${y - 4}q-${spread / 2} 7 -${spread} 7M32 ${y - 4}q${spread / 2} 7 ${spread} 7`} stroke={row % 2 ? "#24593f" : "#72a785"} strokeWidth="1.3" />
            {row % 3 === 0 && <path d={`M${32 - spread} ${y + 2}q${spread} 3 ${spread * 2} 0`} stroke="#f7fcfb" strokeWidth="2" />}
          </g>;
        })}
      </g>
      <path d="M24 30c5 6 13 8 20 8M19 47c7 8 19 12 29 12M13 65c10 9 22 11 38 7" stroke="#dec27d" strokeWidth="1.4" strokeLinecap="round" />
      <g className={styles.lights} fill="#ffe8a2" stroke="#fff4ce" strokeWidth=".7">
        <circle cx="25" cy="31" r="1.9" /><circle cx="34" cy="36" r="1.9" /><circle cx="43" cy="38" r="1.9" />
        <circle cx="20" cy="48" r="1.9" /><circle cx="30" cy="54" r="1.9" /><circle cx="42" cy="58" r="1.9" />
        <circle cx="15" cy="66" r="1.9" /><circle cx="26" cy="72" r="1.9" /><circle cx="39" cy="74" r="1.9" /><circle cx="50" cy="72" r="1.9" />
      </g>
      <g fill="#d3564f"><circle cx="30" cy="43" r="2.2" /><circle cx="38" cy="64" r="2.2" /><circle cx="23" cy="63" r="2.2" /></g>
      <path d="m32 1 2.5 6.5 7 .4-5.4 4.4 1.7 6.7-5.8-3.8-5.8 3.8 1.7-6.7-5.4-4.4 7-.4Z" fill="#f6d88b" />
    </svg>
  );
}
