import { cn } from "@pocket-apps/ui/lib/utils";
import { Check } from "lucide-react";
import type { MapSize } from "./map-places.ts";

/** The place of the check on the button of a level: at its top right, on the rim of a large one. */
const CHECK_PLACE: Record<MapSize, string> = {
  step: "-top-[0.6cqw] -right-[0.6cqw]",
  mini: "top-[0.2cqw] right-[0.2cqw]",
  end: "top-[0.2cqw] right-[0.2cqw]",
};

/**
 * A cross of two strokes of red paint over the face of a beaten boss (the user's idea, 2026-12-12). Each stroke is wide
 * where the brush starts and thin and torn where it ends, with some dry streaks and drops of paint.
 */
function PaintedCross() {
  return (
    <svg
      viewBox="0 0 100 100"
      data-testid="cross"
      className="absolute inset-[4%] size-[92%] drop-shadow-[0_0.15cqw_0.2cqw_rgb(0_0_0/0.7)]"
    >
      <g fill="#d3161f">
        <path d="M6 12 C8 6 15 5 19 9 C37 25 55 45 71 64 C78 73 86 81 95 92 L88 89 L90 96 L82 89 L81 95 C75 88 71 82 65 74 C49 53 31 34 10 20 C6 18 5 15 6 12 Z" />
        <path d="M95 9 C91 4 85 4 80 9 C64 26 49 44 35 62 C26 73 17 82 6 93 L13 91 L11 97 L20 91 L21 96 C29 88 34 82 41 73 C56 53 73 35 91 19 C95 16 97 13 95 9 Z" />
        <circle cx="98" cy="96" r="1.5" />
        <circle cx="3" cy="98" r="1.3" />
        <circle cx="76" cy="97" r="1" />
      </g>
      {/* The wet paint shines at the top left, and the hair of the brush leaves streaks. */}
      <g fill="none" strokeLinecap="round">
        <path d="M12 11 C29 25 46 43 60 59" stroke="#ff5a4d" strokeWidth="1.9" opacity="0.85" />
        <path d="M87 9 C71 25 58 41 47 55" stroke="#ff5a4d" strokeWidth="1.9" opacity="0.85" />
        <path d="M17 19 C38 37 60 63 82 88" stroke="#8c0a12" strokeWidth="1.2" opacity="0.8" />
        <path d="M87 18 C66 37 43 66 19 89" stroke="#8c0a12" strokeWidth="1.2" opacity="0.8" />
      </g>
    </svg>
  );
}

/**
 * The marks on a won level of the map: a green check, or a golden one when Seven has all its pollen (the user's wish,
 * 2026-12-12: the player sees where he still misses some). A beaten boss has a painted cross, and a check only for all
 * its pollen. They lie over the button, not in it: the button of a closed level is dark.
 */
export function LevelMarks({
  size,
  boss,
  full,
}: {
  size: MapSize;
  /** True for a boss. */
  boss: boolean;
  /** True if Seven has all pollen of the level, with both bonuses. */
  full: boolean;
}) {
  return (
    <>
      {boss && <PaintedCross />}
      {(full || !boss) && (
        <Check
          data-testid={full ? "golden-check" : "check"}
          className={cn(
            "absolute size-[2cqw] rounded-full p-[0.3cqw]",
            full
              ? "size-[2.4cqw] border-[0.18cqw] border-[#7a4a00] bg-[#ffcf3a] stroke-3 text-[#4a2a00] shadow-[0_0_0.9cqw_#ffcf3a]"
              : "bg-[#3f9c3a] text-white",
            CHECK_PLACE[size],
          )}
        />
      )}
    </>
  );
}
