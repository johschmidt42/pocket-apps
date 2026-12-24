const OUTLINE = "#2a1608";

/** The sign of the kite on the map: the paper kite with its grin, and its tail with three bows. */
export function KiteSign() {
  return (
    <>
      <path
        d="M22 25 C25 30 17 31 20 37 C22 39 27 37 31 38"
        fill="none"
        stroke="#96513f"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <g stroke={OUTLINE} strokeWidth="2.2" strokeLinejoin="round">
        <path d="M20 2 L32 11 L22 26 L20 26 Z" fill="#5f8276" />
        <path d="M20 2 L8 11 L20 26 Z" fill="#a8523f" />
        <path d="M8 11 L20 11 L20 26 Z" fill="#6f9183" />
        <path d="M20 11 L32 11 L20 26 Z" fill="#8f4032" />
      </g>
      <circle cx="15.6" cy="10" r="2.9" fill="#e6d5b4" stroke={OUTLINE} strokeWidth="1" />
      <circle cx="24.4" cy="10" r="2.9" fill="#e6d5b4" stroke={OUTLINE} strokeWidth="1" />
      <circle cx="16.4" cy="10.6" r="1.2" fill={OUTLINE} />
      <circle cx="25.2" cy="10.6" r="1.2" fill={OUTLINE} />
      <path d="M15.4 15 Q20 17.4 24.8 14.4 Q23.6 20 20 20 Q16.4 19.6 15.4 15 Z" fill={OUTLINE} />
      <path d="M20 18 Q23.4 17.6 23 21.4 Q21 23 20 18 Z" fill="#cf7a6c" />
      {[
        { x: 21, y: 29.6 },
        { x: 19.4, y: 34 },
        { x: 27, y: 37.4 },
      ].map(({ x, y }) => (
        <path
          key={x}
          d="M0 0 L-3.6 -2.2 L-3.6 2.2 Z M0 0 L3.6 -2.2 L3.6 2.2 Z"
          transform={`translate(${String(x)} ${String(y)})`}
          fill="#8fae9d"
          stroke={OUTLINE}
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      ))}
    </>
  );
}
