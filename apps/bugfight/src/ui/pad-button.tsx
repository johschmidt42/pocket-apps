/**
 * The parts of a gamepad that a hint shows: the triggers RT and LT, the bumpers RB and LB (also the tabs of a menu) and
 * the left stick.
 */
export type PadPart = "rt" | "lt" | "rb" | "lb" | "stick";

const LABELS = { rt: "RT", lt: "LT", rb: "RB", lb: "LB" } as const;

/**
 * A part of an Xbox controller, in the orange of the game, as `MouseButton` shows a mouse button: the key of a hint of a
 * lesson when the player uses a gamepad. A trigger or a bumper is a dark rounded box with its name on it. The left
 * stick is a dark ring with an orange cap. It is only a picture: the text next to it names the button for a screen
 * reader.
 */
export function PadButton({ part }: { part: PadPart }) {
  if (part === "stick") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[2cqw] shrink-0">
        <circle cx="12" cy="12" r="10.5" fill="#10171a" stroke="#b9c4b0" strokeWidth="2" />
        <circle cx="12" cy="12" r="6" fill="#ff9a1f" />
        <circle cx="12" cy="12" r="3" fill="none" stroke="#10171a" strokeWidth="1.4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 24" aria-hidden="true" className="h-[2cqw] shrink-0">
      <rect
        x="1.5"
        y="1.5"
        width="33"
        height="21"
        rx={part === "rb" || part === "lb" ? 6 : 10}
        fill="#10171a"
        stroke="#b9c4b0"
        strokeWidth="2"
      />
      <text
        x="18"
        y="17"
        textAnchor="middle"
        fontSize="13"
        fontWeight="bold"
        fontFamily="sans-serif"
        fill="#ff9a1f"
      >
        {LABELS[part]}
      </text>
    </svg>
  );
}
