import {
  ORIGIN,
  ovalOutline,
  paintBar,
  paintRivets,
  paintShade,
  shade,
  type Context,
  type Random,
} from "./cellar-form-kit.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { at } from "./picnic-form-kit.ts";

/**
 * The things of the boiler room (`cellar-boiler-painter.ts`), seen from above: thick pipes with their collars, hand wheels
 * on valves, and round gauges. Copper is a red brown, never golden.
 */

export const COPPER: Tone = { hue: 19, saturation: 46, lightness: 35 };
export const PIPE_IRON: Tone = { hue: 210, saturation: 7, lightness: 34 };
const BRASS: Tone = { hue: 30, saturation: 34, lightness: 37 };
const STEEL: Tone = { hue: 24, saturation: 7, lightness: 38 };

/** The way of a pipe with round bends: its corners get an arc with this radius. */
export function bentPipe(corners: Point[], radius: number): Point[] {
  return corners.flatMap((corner, index) => {
    const before = corners[index - 1];
    const after = corners[index + 1];
    if (before === undefined || after === undefined) return [corner];
    const toward = (other: Point) =>
      away(corner, Math.atan2(other.y - corner.y, other.x - corner.x), radius);
    const [from, to] = [toward(before), toward(after)];
    return Array.from({ length: 13 }, (_, step) => {
      const part = step / 12;
      const [a, b, c] = [(1 - part) ** 2, 2 * part * (1 - part), part ** 2];
      return { x: a * from.x + b * corner.x + c * to.x, y: a * from.y + b * corner.y + c * to.y };
    });
  });
}

/** A thick pipe along a line, with the spots of its age: soot, rust or green copper rust. */
export function paintPipe(
  context: Context,
  random: Random,
  points: Point[],
  thick: number,
  tone: Tone,
): void {
  paintBar(context, points, thick, tone, thick * 0.42);
  const spot: Tone =
    tone === COPPER
      ? { hue: 166, saturation: 22, lightness: 36 }
      : { hue: 16, saturation: 42, lightness: 25 };
  for (let index = 0; index + 1 < points.length; index++) {
    const [from, to] = [points[index] ?? ORIGIN, points[index + 1] ?? ORIGIN];
    const long = Math.hypot(to.x - from.x, to.y - from.y);
    const turn = Math.atan2(to.y - from.y, to.x - from.x);
    for (let place = random() * 120; place < long; place += between(random, 60, 240)) {
      const center = away(
        away(from, turn, place),
        turn + Math.PI / 2,
        thick * between(random, -0.3, 0.3),
      );
      const size = thick * between(random, 0.06, 0.17);
      const shape = blob(random, center, size * 2.2, 0.35, 9, 0.4, turn);
      fill(context, toneColor(spot, between(random, -8, 4), 0.34), () => {
        traceBlob(context, shape, 0);
      });
    }
  }
}

/** A collar where two pieces of a pipe meet: two thick rings with bolts. The pipe goes along x. */
export function paintCollar(context: Context, thick: number, tone: Tone): void {
  const half = thick * 0.66;
  for (const [x, wide] of [
    [-thick * 0.13, thick * 0.22],
    [thick * 0.13, thick * 0.22],
  ] as const) {
    const bar = (by: number) => () => {
      context.roundRect(x - wide / 2 + by * 0.7, -half + by, wide, half * 2, wide * 0.3);
    };
    fill(context, shade(0.3), bar(thick * 0.22));
    fill(context, shade(0.3), bar(thick * 0.12));
    const light = context.createLinearGradient(0, -half, 0, half);
    for (const [part, lift] of [
      [0, -14],
      [0.2, 4],
      [0.32, 22],
      [0.5, 2],
      [0.8, -12],
      [1, -19],
    ] as const) {
      light.addColorStop(part, toneColor(tone, lift));
    }
    fill(context, light, bar(0));
    stroke(context, toneColor(tone, -22, 0.8), 2, bar(0));
  }
  const bolts = [-0.82, -0.3, 0.3, 0.82].flatMap((y) =>
    [-1, 1].map((side) => ({ x: side * thick * 0.28, y: y * half })),
  );
  paintRivets(context, bolts, thick * 0.07, STEEL);
}

/** The hand wheel of a valve: a round dull red wheel with five spokes over its spindle. */
export function paintValve(context: Context, radius: number): void {
  const red: Tone = { hue: 7, saturation: 50, lightness: 31 };
  paintShade(context, ovalOutline(radius * 0.5), radius * 0.2, 0.8);
  fill(
    context,
    glow(context, { x: -radius * 0.15, y: -radius * 0.2 }, 0, radius * 0.7, [
      toneColor(BRASS, 14),
      toneColor(BRASS, -2),
      toneColor(BRASS, -16),
    ]),
    () => {
      traceOval(context, ORIGIN, radius * 0.5, radius * 0.5, 0, 0);
    },
  );
  const ring = Array.from({ length: 49 }, (_, step) => {
    const angle = (step / 48) * FULL;
    return away(ORIGIN, angle, radius * (1 + 0.025 * Math.cos(angle * 10)));
  });
  const spokes = Array.from({ length: 5 }, (_, index) => (index / 5) * FULL + 0.3);
  const wheel = (by: number) => () => {
    for (const angle of spokes) {
      const [from, to] = [away(ORIGIN, angle, radius * 0.16), away(ORIGIN, angle, radius)];
      context.moveTo(from.x + by * 0.7, from.y + by);
      context.lineTo(to.x + by * 0.7, to.y + by);
    }
    traceLine(
      context,
      ring.map(({ x, y }) => ({ x: x + by * 0.7, y: y + by })),
      0,
      true,
    );
  };
  stroke(context, shade(0.26), radius * 0.2, wheel(radius * 0.24));
  stroke(context, shade(0.3), radius * 0.15, wheel(radius * 0.2));
  stroke(context, toneColor(red, -17), radius * 0.17, wheel(0));
  stroke(context, toneColor(red, 0), radius * 0.12, wheel(-radius * 0.012));
  stroke(context, toneColor(red, 15, 0.8), radius * 0.04, wheel(-radius * 0.035));
  paintRivets(context, [ORIGIN], radius * 0.17, STEEL);
}

/** A round gauge: a rim of brass, the pale dial with its marks, and the needle near the red part. */
export function paintGauge(context: Context, radius: number, needle: number): void {
  const disc = (part: number) => () => {
    traceOval(context, ORIGIN, radius * part, radius * part, 0, 0);
  };
  paintShade(context, ovalOutline(radius), radius * 0.35, 0.85);
  fill(context, toneColor(BRASS, -15), disc(1));
  fill(
    context,
    glow(context, { x: -radius * 0.5, y: -radius * 0.6 }, 0, radius * 1.9, [
      toneColor(BRASS, 17),
      toneColor(BRASS, 0),
      toneColor(BRASS, -13),
    ]),
    disc(0.96),
  );
  fill(context, hsl(34, 16, 25), disc(0.8));
  fill(context, hsl(38, 18, 62), disc(0.76));
  stroke(context, hsl(8, 52, 34), radius * 0.1, () => {
    context.arc(0, 0, radius * 0.62, -0.5, 0.7);
  });
  stroke(context, hsl(24, 20, 16), radius * 0.045, () => {
    for (let mark = 0; mark <= 10; mark++) {
      const angle = 2.45 + (mark / 10) * 4.5;
      const [from, to] = [
        away(ORIGIN, angle, radius * (mark % 5 === 0 ? 0.48 : 0.56)),
        away(ORIGIN, angle, radius * 0.68),
      ];
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    }
  });
  at(context, ORIGIN, needle, () => {
    stroke(context, hsl(20, 30, 10), radius * 0.07, () => {
      context.moveTo(-radius * 0.16, 0);
      context.lineTo(radius * 0.56, 0);
    });
  });
  fill(context, hsl(20, 30, 10), disc(0.12));
  stroke(context, hsl(200, 20, 90, 0.5), radius * 0.06, () => {
    context.arc(0, 0, radius * 0.68, 3.5, 4.5);
  });
}

/** The rags that a stoker wound around a leaking pipe along x: pale cloth with strings, dark where it is wet. */
export function paintRags(context: Context, random: Random, thick: number, long: number): void {
  const cloth: Tone = { hue: 32, saturation: 12, lightness: 45 };
  const half = thick * 0.6;
  const turns = Math.round(long / (thick * 0.32));
  for (let turn = 0; turn < turns; turn++) {
    const x = -long / 2 + ((turn + 0.5) * long) / turns;
    const lean = thick * 0.14;
    const wide = long / turns;
    const band: Point[] = [
      { x: x - wide * 0.7 + lean, y: -half * between(random, 0.94, 1.06) },
      { x: x + wide * 0.6 + lean, y: -half * between(random, 0.94, 1.06) },
      { x: x + wide * 0.6 - lean, y: half * between(random, 0.94, 1.06) },
      { x: x - wide * 0.7 - lean, y: half * between(random, 0.94, 1.06) },
    ];
    const light = context.createLinearGradient(0, -half, 0, half);
    for (const [part, lift] of [
      [0, -12],
      [0.3, 11],
      [0.6, -2],
      [1, -24],
    ] as const) {
      light.addColorStop(part, toneColor(cloth, lift + between(random, -3, 3)));
    }
    fill(context, shade(0.22), () => {
      traceLine(
        context,
        band.map(({ x: across, y }) => ({ x: across + thick * 0.1, y: y + thick * 0.2 })),
        0,
        true,
      );
    });
    fill(context, light, () => {
      traceLine(context, band, 0, true);
    });
    stroke(context, toneColor(cloth, -22, 0.6), 2, () => {
      context.moveTo(x + wide * 0.6 + lean, -half);
      context.lineTo(x + wide * 0.6 - lean, half);
    });
  }
  for (const x of [-long * 0.36, long * 0.34]) {
    stroke(context, hsl(22, 30, 22), 4, () => {
      context.moveTo(x + 5, -half);
      context.quadraticCurveTo(x + 9, 0, x - 5, half);
    });
  }
}
