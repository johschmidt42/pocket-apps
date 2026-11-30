import { cn } from "@pocket-apps/ui/lib/utils";
import { useTexts } from "./texts.ts";

/** The scale of the gauge goes from this angle to the same angle on the other side. 0 degrees is up. */
const SWEEP_DEGREES = 130;
/** Under this pressure in percent, the scale is red. */
const RED_ZONE = 20;
const TICKS = [0, 20, 40, 60, 80, 100];

/** The angle of the needle for a pressure in percent. */
function angleOf(percent: number): number {
  return -SWEEP_DEGREES + (2 * SWEEP_DEGREES * percent) / 100;
}

/** A point on a circle around the center of the gauge, as text for an SVG path. */
function point(radius: number, degrees: number): string {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return `${(50 + radius * Math.cos(radians)).toFixed(2)} ${(50 + radius * Math.sin(radians)).toFixed(2)}`;
}

/** A part of the round scale, from one pressure to another one. */
function arc(from: number, to: number): string {
  return `M ${point(36, angleOf(from))} A 36 36 0 0 1 ${point(36, angleOf(to))}`;
}

/**
 * The pressure of the gas tank as a round gauge with a needle, as on a real gas bottle.
 * While the tank is locked after it was empty, the gauge is red and pulses. It has no extra words for it.
 */
export function PressureGauge({ pressure, locked }: { pressure: number; locked: boolean }) {
  const texts = useTexts();
  return (
    <svg
      viewBox="0 0 100 100"
      role="progressbar"
      aria-label={texts.tankPressure}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pressure}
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
      <path d={arc(0, RED_ZONE)} fill="none" stroke="#ff5a4a" strokeWidth="6" />
      <path d={arc(RED_ZONE, 100)} fill="none" stroke="#7d8f83" strokeWidth="6" />
      {TICKS.map((tick) => (
        <path
          key={tick}
          d={`M ${point(28, angleOf(tick))} L ${point(40, angleOf(tick))}`}
          stroke="#f4f7ee"
          strokeWidth="2.5"
        />
      ))}
      <text x="50" y="82" textAnchor="middle" fontSize="13" fill={locked ? "#ff5a4a" : "#b9c4b0"}>
        {texts.gaugeGas}
      </text>
      <g transform={`rotate(${angleOf(pressure).toFixed(1)} 50 50)`}>
        <path d="M 50 58 L 50 17" stroke="#f4f7ee" strokeWidth="4.5" strokeLinecap="round" />
      </g>
      <circle cx="50" cy="50" r="6.5" fill="#f2c230" stroke="#1a0d10" strokeWidth="2" />
    </svg>
  );
}
