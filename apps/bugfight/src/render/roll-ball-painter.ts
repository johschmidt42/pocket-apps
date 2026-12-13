import { cosmeticRandom } from "./cosmetic-random.ts";
import { paintLitterLeaf } from "./litter-things.ts";
import { context2d, fill, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, FULL, hsl, pick, toneColor, type Tone } from "./paint-shapes.ts";

/**
 * The painted skin of the balls of the ball rollers (`models/rollball.ts`): packed earth in lumps with cracks, and in it
 * old leaves, straw, roots and pebbles. The picture goes around the ball as a map of the earth: its left and right edges
 * meet, and things near the two poles are painted wider (the ball makes them narrow again). The light is not in the
 * picture: the ball turns. The leaves are lighter and darker than the earth, so that the player sees the ball roll.
 */

const WIDE = 1024;
const HIGH = 512;

/** The earth of a ball: its colors from dark to light. */
const EARTHS: Tone[][] = [
  [
    { hue: 22, saturation: 34, lightness: 27 },
    { hue: 24, saturation: 36, lightness: 35 },
    { hue: 26, saturation: 38, lightness: 43 },
  ],
  [
    { hue: 16, saturation: 34, lightness: 25 },
    { hue: 19, saturation: 36, lightness: 33 },
    { hue: 22, saturation: 36, lightness: 41 },
  ],
  [
    { hue: 26, saturation: 26, lightness: 28 },
    { hue: 27, saturation: 28, lightness: 37 },
    { hue: 29, saturation: 30, lightness: 45 },
  ],
];
const LEAVES: Tone[] = [
  { hue: 14, saturation: 52, lightness: 34 },
  { hue: 28, saturation: 42, lightness: 60 },
  { hue: 84, saturation: 26, lightness: 38 },
  { hue: 270, saturation: 12, lightness: 32 },
  { hue: 27, saturation: 40, lightness: 66 },
  { hue: 20, saturation: 46, lightness: 46 },
];
const PEBBLE: Tone = { hue: 215, saturation: 8, lightness: 62 };
const STRAW: Tone = { hue: 33, saturation: 38, lightness: 72 };

type Context = CanvasRenderingContext2D;

/** Draws a thing at a place of the ball: wider near the poles, and a second time at the other edge of the map. */
function onGlobe(
  context: Context,
  seed: number,
  x: number,
  y: number,
  turn: number,
  draw: (context: Context, random: () => number) => void,
): void {
  const wider = 1 / Math.max(Math.sin((Math.PI * y) / HIGH), 0.16);
  for (const shift of [-WIDE, 0, WIDE]) {
    context.save();
    context.translate(x + shift, y);
    context.scale(wider, 1);
    context.rotate(turn);
    draw(context, cosmeticRandom(seed));
    context.restore();
  }
}

/** Paints the skin of a ball. `seed` gives each ball its own things, `earth` is its kind of earth (0 to 2). */
export function paintRollBall(seed: number, earth: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = WIDE;
  canvas.height = HIGH;
  const context = context2d(canvas);
  const random = cosmeticRandom(seed);
  const tones = EARTHS[earth % EARTHS.length] ?? [];
  const base: Tone = tones[1] ?? { hue: 24, saturation: 36, lightness: 35 };
  context.fillStyle = toneColor(base, 0);
  context.fillRect(0, 0, WIDE, HIGH);
  /** A place on the ball: as many near the poles as their small area needs. */
  const place = () => ({
    x: random() * WIDE,
    y: (Math.acos(1 - 2 * random()) / Math.PI) * HIGH,
    seed: Math.floor(random() * 2 ** 31),
    turn: random() * FULL,
  });
  const strew = (count: number, draw: (context: Context, own: () => number) => void) => {
    for (let index = 0; index < count; index++) {
      const at = place();
      onGlobe(context, at.seed, at.x, at.y, at.turn, draw);
    }
  };
  // The lumps of the earth: each with a dark joint around it and a light back.
  strew(150, (on, own) => {
    const size = between(own, 22, 52);
    const shape = blob(own, { x: 0, y: 0 }, size, 0.28, 9, between(own, 0.65, 1));
    const tone = pick(own, tones, base);
    fill(on, toneColor(tone, -12, 0.55), () => {
      traceBlob(
        on,
        shape.map(({ x, y }) => ({ x: x * 1.1, y: y * 1.1 })),
        0,
      );
    });
    fill(on, toneColor(tone, 0), () => {
      traceBlob(on, shape, 0);
    });
    fill(on, toneColor(tone, 5, 0.6), () => {
      traceBlob(
        on,
        shape.map(({ x, y }) => ({ x: x * 0.6, y: y * 0.6 })),
        0,
      );
    });
  });
  // Grains and crumbs.
  strew(520, (on, own) => {
    fill(on, toneColor(base, own() < 0.5 ? -13 : 13, 0.7), () => {
      traceOval(on, { x: 0, y: 0 }, between(own, 1.5, 4.5), between(own, 1.2, 3), 0, 0);
    });
  });
  // Roots and straw: thin bent lines.
  strew(26, (on, own) => {
    const long = between(own, 40, 110);
    const bend = between(own, -24, 24);
    const line = [0, 0.25, 0.5, 0.75, 1].map((part) => ({
      x: (part - 0.5) * long,
      y: bend * Math.sin(Math.PI * part),
    }));
    const thick = between(own, 2.4, 5);
    stroke(on, hsl(20, 40, 10, 0.5), thick + 3, () => {
      traceLine(on, line, 0);
    });
    stroke(on, toneColor(STRAW, between(own, -22, 0)), thick, () => {
      traceLine(on, line, 0);
    });
  });
  strew(16, (on, own) => {
    const size = between(own, 8, 16);
    const shape = blob(own, { x: 0, y: 0 }, size, 0.18, 8, 0.8);
    fill(on, hsl(20, 40, 8, 0.6), () => {
      traceBlob(
        on,
        shape.map(({ x, y }) => ({ x: x * 1.18, y: y * 1.18 })),
        0,
      );
    });
    fill(on, toneColor(PEBBLE, between(own, -18, 0)), () => {
      traceBlob(on, shape, 0);
    });
    const light = away({ x: 0, y: 0 }, own() * FULL, size * 0.3);
    fill(on, toneColor(PEBBLE, 10), () => {
      traceOval(on, light, size * 0.34, size * 0.22, 0.4, 0);
    });
  });
  // The leaves that stuck to it while it rolled: large and clear.
  strew(30, (on, own) => {
    const long = between(own, 78, 136);
    const tone = pick(own, LEAVES, base);
    on.save();
    on.translate(2, 4);
    paintLitterLeaf(
      on,
      cosmeticRandom(7),
      "beech",
      long * 1.05,
      { hue: 18, saturation: 40, lightness: 12 },
      0,
    );
    on.restore();
    paintLitterLeaf(on, own, own() < 0.7 ? "beech" : "hornbeam", long, tone, 1);
  });
  return canvas;
}
