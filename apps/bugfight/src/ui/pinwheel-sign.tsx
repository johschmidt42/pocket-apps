const OUTLINE = "#2a1608";
const SAIL = "M20 19 C22 13 29 9 37 11 C36 17 29 23 20 19 Z";

/**
 * The sign of the pinwheel on the map: a toy pinwheel from above with four curved sails, red and striped by turns, and the
 * wooden bead in its middle. For `LEVEL_ICONS`.
 */
export function PinwheelSign() {
  return (
    <>
      {[0, 90, 180, 270].map((turn) => (
        <g key={turn} transform={`rotate(${String(turn)} 20 20)`}>
          <path
            d={SAIL}
            fill={turn % 180 === 0 ? "#b04a35" : "#e6dcc0"}
            stroke={OUTLINE}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {turn % 180 === 0 ? (
            <>
              <circle cx="27.5" cy="14.8" r="1.4" fill="#e6dcc0" />
              <circle cx="32" cy="13.4" r="1.2" fill="#e6dcc0" />
            </>
          ) : (
            <path d="M23 17.4 Q28 13.4 35 12.6" fill="none" stroke="#4f8271" strokeWidth="1.8" />
          )}
        </g>
      ))}
      <path
        d="M4.5 12 A17.5 17.5 0 0 1 11 5 M35.5 28 A17.5 17.5 0 0 1 29 35"
        fill="none"
        stroke="#f4ead0"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="20" cy="20" r="4" fill="#c08a55" stroke={OUTLINE} strokeWidth="1.4" />
      <circle cx="19" cy="19" r="1.2" fill="#f0d9b0" />
    </>
  );
}
