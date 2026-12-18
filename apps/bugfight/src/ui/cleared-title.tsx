import { TITLE_HIT } from "./cleared-show.ts";
import { jolt, phase, placed } from "./cleared-motion.ts";
import { TITLE_BOX, useTitlePicture } from "./title-picture.ts";

/** The dust that the title throws up when it hits: the angles of its short strokes, in degrees. */
const DUST = [-168, -155, -140, -40, -25, -12, 14, 166];

/**
 * The title of the screen after a won level, on a flat bow. It falls out of the picture onto the field: it gets wide and
 * flat, swings, and throws up a few strokes of dust. The heading of the screen holds the words for screen readers.
 * The letters are a picture with pixels (`useTitlePicture`): they show when it is ready, a moment after the start.
 */
export function ClearedTitle({ title, time }: { title: string; time: number }) {
  const picture = useTitlePicture(title);
  const fall = phase(time, 0, TITLE_HIT) ** 2;
  const hit = jolt(time, TITLE_HIT);
  const size = 1 + (1 - fall) * 1.6;
  const dust = phase(time, TITLE_HIT, 0.35);
  return (
    <g
      transform={placed({ x: 80, y: 14.4, wide: size + hit * 0.14, high: size - hit * 0.3 })}
      opacity={phase(time, 0, 0.1)}
    >
      {dust > 0 && dust < 1 && (
        <g stroke="#ffe9b0" strokeLinecap="round" opacity={1 - dust}>
          {DUST.map((angle) => (
            <path
              key={angle}
              d={`M ${String(44 + dust * 12)} 0 h ${String(7 * (1 - dust))}`}
              strokeWidth={1.6 * (1 - dust)}
              transform={`translate(0 -4) scale(1 0.5) rotate(${String(angle)})`}
            />
          ))}
        </g>
      )}
      {picture !== null && <image href={picture} {...TITLE_BOX} />}
    </g>
  );
}
