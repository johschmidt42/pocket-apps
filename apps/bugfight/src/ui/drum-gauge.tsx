import { cn } from "@pocket-apps/ui/lib/utils";
import { useTexts } from "./texts.ts";

/**
 * The chambers of a drum with `full` stones, the outer ring first: the place of each one, and the number of chambers in
 * the outer ring. The drum has two rings. The outer ring has two of three chambers. Seven empties it first.
 */
function chambersOf(full: number): { places: { x: number; y: number }[]; outer: number } {
  const outer = Math.ceil((full * 2) / 3);
  const inner = full - outer;
  const places = Array.from({ length: full }, (_, index) => {
    const onOuter = index < outer;
    const count = onOuter ? outer : inner;
    const angle = ((onOuter ? index : index - outer) / count) * 2 * Math.PI;
    const radius = onOuter ? 33 : 17;
    return { x: 50 + radius * Math.sin(angle), y: 50 - radius * Math.cos(angle) };
  });
  return { places, outer };
}

/**
 * The stones of the "Kernspucker" as the drum of a revolver, seen from the front: one chamber
 * for each stone. The drum turns one chamber with each shot. While it fills again after it was
 * empty, it spins.
 */
export function DrumGauge({
  rounds,
  full,
  locked,
}: {
  rounds: number;
  full: number;
  locked: boolean;
}) {
  const texts = useTexts();
  const { places, outer } = chambersOf(full);
  const shot = full - rounds;
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={texts.seedsLeft(rounds, full)}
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
      <g transform={`rotate(${((shot * 360) / outer).toFixed(1)} 50 50)`}>
        {places.map(({ x, y }, index) => (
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
