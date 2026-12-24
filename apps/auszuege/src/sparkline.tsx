const WIDTH = 96;
const HEIGHT = 32;
const PAD = 3;

/** A small line of the balances, without numbers: the card shows the newest one as text. */
export function Sparkline({
  points,
  color,
}: {
  points: readonly { day: string; cents: number }[];
  color: string;
}) {
  if (points.length < 2) return null;
  const times = points.map(({ day }) => Date.parse(day));
  const values = points.map(({ cents }) => cents);
  const [minTime, maxTime] = [Math.min(...times), Math.max(...times)];
  const [min, max] = [Math.min(...values), Math.max(...values)];
  const x = (time: number) =>
    PAD + ((time - minTime) / Math.max(1, maxTime - minTime)) * (WIDTH - 2 * PAD);
  // A balance that never changes is a line in the middle.
  const y = (value: number) =>
    max === min ? HEIGHT / 2 : HEIGHT - PAD - ((value - min) / (max - min)) * (HEIGHT - 2 * PAD);
  const line = points
    .map(({ day, cents }) => `${x(Date.parse(day)).toFixed(1)},${y(cents).toFixed(1)}`)
    .join(" ");
  return (
    // `size-full`: a button makes each icon without a size class small.
    <span aria-hidden="true" className="block h-8 w-24 shrink-0 max-[24rem]:w-16">
      <svg viewBox={`0 0 ${String(WIDTH)} ${String(HEIGHT)}`} className="size-full">
        <polyline
          points={line}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
