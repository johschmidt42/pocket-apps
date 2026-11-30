import { cn } from "@pocket-apps/ui/lib/utils";
import { useTexts } from "./texts.ts";

/** The tube of the thermometer goes from this height (full) down to the bulb (cool), in the units of the picture. */
const TUBE_TOP = 15;
const TUBE_BOTTOM = 58;
/** Over this heat in percent, the scale is red: the lens is soon too hot. */
const RED_ZONE = 75;
const TICKS = [0, 25, 50, 75, 100];

/** The height in the picture for a heat in percent. */
function heightOf(percent: number): number {
  return TUBE_BOTTOM - ((TUBE_BOTTOM - TUBE_TOP) * percent) / 100;
}

/**
 * The heat of the "Brennglas" as a thermometer in a round frame, in the look of the pressure gauge of the gas.
 * The liquid goes up while the lens burns and down while it cools. While the lens is locked after it was full of heat,
 * the gauge is red and pulses.
 */
export function HeatGauge({ heat, locked }: { heat: number; locked: boolean }) {
  const texts = useTexts();
  const top = heightOf(heat);
  return (
    <svg
      viewBox="0 0 100 100"
      role="progressbar"
      aria-label={texts.lensHeat}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={heat}
      className={cn("size-[5.4cqw] shrink-0", locked && "animate-pulse")}
    >
      <circle
        cx="50"
        cy="50"
        r="45"
        fill="#10171a"
        stroke={locked ? "#ff5a4a" : "#f2c230"}
        strokeWidth="5"
      />
      {TICKS.map((tick) => (
        <path
          key={tick}
          d={`M 59 ${heightOf(tick).toFixed(1)} L ${tick % 50 === 0 ? "68" : "65"} ${heightOf(tick).toFixed(1)}`}
          stroke={tick > RED_ZONE ? "#ff5a4a" : "#f4f7ee"}
          strokeWidth="2.5"
        />
      ))}
      <path
        d={`M 59 ${heightOf(100).toFixed(1)} L 59 ${heightOf(RED_ZONE).toFixed(1)}`}
        stroke="#ff5a4a"
        strokeWidth="3"
      />
      {/* The glass tube and the bulb. */}
      <rect
        x="43"
        y={TUBE_TOP - 4}
        width="14"
        height={TUBE_BOTTOM - TUBE_TOP + 8}
        rx="7"
        fill="#26333a"
      />
      <circle cx="50" cy="65" r="10" fill="#26333a" />
      {/* The hot liquid: orange, and white-hot near the top. */}
      <rect x="46.5" y={top} width="7" height={TUBE_BOTTOM - top + 4} rx="3.5" fill="#ff7a1a" />
      <circle cx="50" cy="65" r="6.5" fill={heat > RED_ZONE ? "#ffd83a" : "#ff7a1a"} />
      <text x="50" y="88" textAnchor="middle" fontSize="13" fill={locked ? "#ff5a4a" : "#b9c4b0"}>
        {texts.gaugeHeat}
      </text>
    </svg>
  );
}
