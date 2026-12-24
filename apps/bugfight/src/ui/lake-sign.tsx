const OUTLINE = "#2a1608";

/**
 * The sign of "The Black Lake" on the map: dark water between pale stones, with a drop from the roof that makes a ring. For
 * `LEVEL_ICONS`.
 */
export function LakeSign() {
  return (
    <>
      <circle cx="20" cy="20" r="17.5" fill="#101a1e" stroke={OUTLINE} strokeWidth="1.5" />
      <ellipse cx="20" cy="25" rx="12" ry="6.6" fill="none" stroke="#6f9a8e" strokeWidth="1.2" />
      <ellipse cx="20" cy="25" rx="6.4" ry="3.4" fill="none" stroke="#b9dccb" strokeWidth="1.8" />
      <path
        d="M20 7 C23.6 12.6 25 15 25 17.4 A5 5 0 0 1 15 17.4 C15 15 16.4 12.6 20 7 Z"
        fill="#a9d2c4"
        stroke={OUTLINE}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M17.4 17.6 A2.8 2.8 0 0 0 19.4 20" fill="none" stroke="#f2fbf2" strokeWidth="1.2" />
      {[
        { x: 5.6, y: 14, r: 3.6 },
        { x: 34, y: 13, r: 4.2 },
        { x: 32.6, y: 33, r: 3.2 },
      ].map(({ x, y, r }) => (
        <circle key={x} cx={x} cy={y} r={r} fill="#7a7466" stroke={OUTLINE} strokeWidth="1.2" />
      ))}
    </>
  );
}
