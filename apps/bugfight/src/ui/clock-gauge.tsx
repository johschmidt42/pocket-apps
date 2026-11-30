import { cn } from "@pocket-apps/ui/lib/utils";
import { DANDELION } from "../content/weapons.ts";
import { useTexts } from "./texts.ts";

/** One ray of the clock for each seed: a fine hair with a white tuft at its tip. */
const RAYS = Array.from({ length: DANDELION.magazine.rounds }, (_, index) => {
  const angle = (index / DANDELION.magazine.rounds) * 2 * Math.PI;
  const tip = { x: 50 + 30 * Math.sin(angle), y: 44 - 30 * Math.cos(angle) };
  const base = { x: 50 + 6 * Math.sin(angle), y: 44 - 6 * Math.cos(angle) };
  return { index, tip, base };
});

/**
 * The seeds on the dandelion clock of the "Pusteblume" in a round frame, in the look of the other gauges: the green
 * head on its stalk, and one hair with a white tuft for each seed. A puff takes seeds: the clock gets balder. While
 * the clock is locked after it was empty, the frame is red and pulses, and the clock grows back.
 */
export function ClockGauge({ rounds, locked }: { rounds: number; locked: boolean }) {
  const texts = useTexts();
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={texts.clockSeeds(rounds, DANDELION.magazine.rounds)}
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
      <path d="M50 50 Q47 70 50 92" stroke="#6ea83a" strokeWidth="3.5" fill="none" />
      {RAYS.map(({ index, tip, base }) => {
        const there = index < rounds;
        return (
          <g key={index} opacity={there ? 1 : 0.18}>
            <path
              d={`M ${base.x.toFixed(1)} ${base.y.toFixed(1)} L ${tip.x.toFixed(1)} ${tip.y.toFixed(1)}`}
              stroke="#e9e4d4"
              strokeWidth="1.2"
            />
            <circle cx={tip.x.toFixed(1)} cy={tip.y.toFixed(1)} r="3.4" fill="#fbf9f0" />
          </g>
        );
      })}
      <circle cx="50" cy="44" r="6" fill="#8bbf4a" stroke="#1a0d10" strokeWidth="1.5" />
    </svg>
  );
}
