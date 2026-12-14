import { cn } from "@pocket-apps/ui/lib/utils";
import { ACTION_FONT } from "./action-font.ts";
import { phase, placed, pop } from "./cleared-motion.ts";

/**
 * The grains of a bonus under its icon, for example "+8", and its name. They jump up at 0 seconds. The middle of the
 * number is the point 0, 0.
 */
export function BonusAmount({
  amount,
  name,
  time,
}: {
  amount: number;
  name: string;
  time: number;
}) {
  if (time <= 0) return null;
  const size = pop(phase(time, 0, 0.22));
  return (
    <g
      transform={placed({ wide: size, high: size })}
      textAnchor="middle"
      paintOrder="stroke"
      stroke="#1a0508"
      strokeLinejoin="round"
    >
      <text
        y="2.4"
        fontSize="7.4"
        fontStyle="italic"
        strokeWidth="1.6"
        fill="#ffd83a"
        className={ACTION_FONT}
      >
        +{amount}
      </text>
      <text
        y="6.6"
        fontSize="3.1"
        strokeWidth="1"
        fill="#fbf3dc"
        className={cn(ACTION_FONT, "tracking-wide")}
      >
        {name}
      </text>
    </g>
  );
}
