import { cn } from "@pocket-apps/ui/lib/utils";
import { SEED_SHOOTER } from "../content/weapons.ts";
import { useTexts } from "./texts.ts";

/** The drum has two rings of chambers. The outer ring has two of three chambers. Seven empties it first. */
const OUTER = Math.ceil((SEED_SHOOTER.seeds * 2) / 3);
const INNER = SEED_SHOOTER.seeds - OUTER;

/** The chambers of the drum, the outer ring first: the place of each one. */
const CHAMBERS = Array.from({ length: SEED_SHOOTER.seeds }, (_, index) => {
  const outer = index < OUTER;
  const count = outer ? OUTER : INNER;
  const angle = ((outer ? index : index - OUTER) / count) * 2 * Math.PI;
  const radius = outer ? 33 : 17;
  return { x: 50 + radius * Math.sin(angle), y: 50 - radius * Math.cos(angle) };
});

/**
 * The stones of the "Kernspucker" as the drum of a revolver, seen from the front: one chamber
 * for each stone. The drum turns one chamber with each shot. While it fills again after it was
 * empty, it spins.
 */
export function DrumGauge({ seeds, locked }: { seeds: number; locked: boolean }) {
  const texts = useTexts();
  const shot = SEED_SHOOTER.seeds - seeds;
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={texts.seedsLeft(seeds, SEED_SHOOTER.seeds)}
      className={cn("size-[5.4cqw] shrink-0", locked && "animate-spin")}
    >
      <circle
        cx="50"
        cy="50"
        r="45"
        fill="#2b2f38"
        stroke={locked ? "#ff5a4a" : "#d39a2f"}
        strokeWidth="5"
      />
      <g transform={`rotate(${((shot * 360) / OUTER).toFixed(1)} 50 50)`}>
        {CHAMBERS.map(({ x, y }, index) => (
          <circle
            key={`${x.toFixed(1)} ${y.toFixed(1)}`}
            cx={x.toFixed(1)}
            cy={y.toFixed(1)}
            r="5"
            // The chambers with the low numbers are empty first.
            fill={index >= shot ? "#f3d39a" : "#11141a"}
          />
        ))}
      </g>
      <circle cx="50" cy="50" r="6.5" fill="#d39a2f" stroke="#1a0d10" strokeWidth="2" />
    </svg>
  );
}
