import { cn } from "@pocket-apps/ui/lib/utils";
import { ACTION_FONT } from "./action-font.ts";
import { useTexts } from "./texts.ts";

/** The straws of the arrow: from, to, and how thick. */
const STRAWS: readonly [string, number][] = [
  ["M6 22 Q60 14 132 21", 4],
  ["M22 31 Q74 36 128 29", 3],
  ["M34 40 Q80 43 118 37", 2.4],
  ["M126 6 Q146 14 164 25", 4.5],
  ["M122 47 Q144 40 164 26", 4.5],
  ["M136 12 Q148 18 157 24", 2.4],
];

/**
 * The sign at the start of a level from the side: the storm blows straw and leaves into an arrow to the right, and a line
 * says it too. The game says when (`showsSideSign()` in `sim/side-entry.ts`): no timer of the browser. It lies under the
 * middle of the field, away from the hints at the top.
 */
export function SideSign() {
  const texts = useTexts();
  return (
    <div
      role="status"
      className="pointer-events-none absolute inset-x-0 top-[60%] flex animate-in flex-col items-center gap-[0.6cqw] duration-700 fade-in slide-in-from-left-1/2"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 172 54"
        className="w-[17cqw] drop-shadow-[0_2px_2px_#1a0e04]"
      >
        {STRAWS.map(([way, thick]) => (
          <path
            key={way}
            d={way}
            fill="none"
            stroke="#5a4320"
            strokeWidth={thick + 2.4}
            strokeLinecap="round"
          />
        ))}
        {STRAWS.map(([way, thick]) => (
          <path
            key={way}
            d={way}
            fill="none"
            stroke="#e0bf74"
            strokeWidth={thick}
            strokeLinecap="round"
          />
        ))}
        <path
          d="M44 12 Q56 2 70 11 Q58 20 44 12 Z"
          fill="#b5642c"
          stroke="#5a2c12"
          strokeWidth="1.4"
        />
        <path
          d="M86 44 Q98 36 110 45 Q98 53 86 44 Z"
          fill="#8f8a3a"
          stroke="#474518"
          strokeWidth="1.4"
        />
      </svg>
      <span
        className={cn(
          ACTION_FONT,
          "-skew-x-6 bg-[linear-gradient(180deg,#fff6c8,#ffd83a_45%,#ff9a1f)] bg-clip-text px-[0.2em] text-[2.9cqw] leading-none text-transparent italic drop-shadow-[0_0.06em_0_#2a1200]",
        )}
      >
        {texts.toTheRight}
      </span>
    </div>
  );
}
