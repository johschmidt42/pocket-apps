import type { CrowThingName } from "../content/fogcrow.ts";
import { CROW_FRAMES, type CrowFrame } from "../models/fogcrow-pictures.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { between, FULL, hsl, type Point } from "./paint-shapes.ts";

// The painted parts of the Fog Crow (`models/fogcrow.ts`), as the real hooded crow from above: a gray back in soft rows of
// small feathers, and a black head, black wings and a black tail with a dull violet shine. Each large feather is a shape of
// its own with a light shaft and a soft shade under it. The light comes from the top left. No part has an outline. Also her
// shiny things and her loose feathers. Each picture is painted one time.

/** Pixels for one unit of the figure. The figure is 4 times as large in the field. */
const SCALE = 5;

const p = (x: number, y: number): Point => ({ x, y });

/** Black feathers are never pure black: a dull violet gray with a soft shine. */
const ink = (light: number, alpha = 1) => hsl(268, 8, 9 + light, alpha);
/** The gray of her back: a little warm, much darker than the stones of Seven. */
const ash = (light: number, alpha = 1) => hsl(26, 7, 40 + light, alpha);
const SHADE = "rgba(8, 6, 14, 1)";

/** The direction to the light in the frame of a picture. */
type Paint = (context: CanvasRenderingContext2D, random: () => number, sun: Point) => void;

/**
 * A picture in its frame, with (0, 0) at its joint and `y` up, as in the figure. A left picture is the mirror picture. The
 * light comes from the top left of the screen while her head points down.
 */
function paintCrow(frame: CrowFrame, seed: number, side: 1 | -1, paint: Paint): HTMLCanvasElement {
  return canvasOf(frame.width, frame.height, SCALE, (context) => {
    context.scale(side, -1);
    context.translate(frame.jointX, frame.jointY);
    paint(context, cosmeticRandom(seed), p(-side * 0.7, 0.7));
  });
}

/** One long feather: from its root in the direction `angle`. `light` makes it lighter, `bend` bends it to its left. */
type Feather = {
  at: Point;
  angle: number;
  length: number;
  width: number;
  light: number;
  bend?: number;
};

/** Adds the outline of a feather along +x: narrow at its root, wide before its round tip. */
function traceFeather(
  context: CanvasRenderingContext2D,
  { length, width, bend = 0 }: Feather,
  grow = 1,
): void {
  const half = (width / 2) * grow;
  context.moveTo(0, -half * 0.4);
  context.bezierCurveTo(
    length * 0.3,
    -half * 1.1,
    length * 0.7,
    -half + bend,
    length * 0.93,
    bend * 1.4 - half * 0.5,
  );
  context.quadraticCurveTo(length * grow, bend * 1.5, length * 0.95, bend * 1.4 + half * 0.55);
  context.bezierCurveTo(length * 0.7, half * 1.05 + bend, length * 0.3, half * 1.1, 0, half * 0.4);
  context.closePath();
}

/** Paints a feather with volume: its shade on the feather under it, its dark side, its shine, its shaft and its barbs. */
function paintFeather(
  context: CanvasRenderingContext2D,
  random: () => number,
  sun: Point,
  feather: Feather,
  color: (light: number, alpha?: number) => string = ink,
): void {
  const { at, angle, length, width, light, bend = 0 } = feather;
  context.save();
  context.translate(at.x, at.y);
  // The shade falls away from the light, soft in three steps.
  for (const [far, alpha] of [
    [1.9, 0.12],
    [1.2, 0.16],
    [0.6, 0.2],
  ] as const) {
    context.save();
    context.translate(-sun.x * far * 1.3, -sun.y * far * 1.3);
    context.rotate(angle);
    context.globalAlpha = alpha;
    fill(context, SHADE, () => {
      traceFeather(context, feather, 1.03);
    });
    context.restore();
  }
  context.rotate(angle);
  fill(context, color(light), () => {
    traceFeather(context, feather);
  });
  context.save();
  context.beginPath();
  traceFeather(context, feather);
  context.clip();
  // The side of the feather that looks to the light: is it over the shaft or under it?
  const lit = sun.y * Math.cos(angle) - sun.x * Math.sin(angle) < 0 ? -1 : 1;
  for (const [off, alpha] of [
    [0.34, 0.3],
    [0.24, 0.35],
  ] as const) {
    fill(context, color(light + 11, alpha), () => {
      traceOval(
        context,
        p(length * 0.5, lit * width * off + bend * 0.5),
        length * 0.5,
        width * 0.16,
        0,
        0,
      );
    });
    fill(context, color(light - 7, alpha), () => {
      traceOval(
        context,
        p(length * 0.5, -lit * width * off + bend * 0.5),
        length * 0.55,
        width * 0.2,
        0,
        0,
      );
    });
  }
  // The barbs: fine lines from the shaft back to the edge.
  for (const [tone, alpha] of [
    [13, 0.16],
    [-8, 0.2],
  ] as const) {
    stroke(context, color(light + tone, alpha), 0.35, () => {
      for (let x = length * 0.12; x < length; x += between(random, 1.4, 2.6)) {
        const way = random() < 0.5 ? -1 : 1;
        context.moveTo(x, bend * (x / length) ** 1.5);
        context.lineTo(x + width * 0.5, way * width * 0.5 + bend * (x / length) ** 1.5);
      }
    });
  }
  context.restore();
  stroke(context, color(light + 17, 0.55), Math.max(width * 0.045, 0.3), () => {
    context.moveTo(0, 0);
    context.quadraticCurveTo(length * 0.5, bend * 0.2, length * 0.93, bend * 1.35);
  });
  context.restore();
}

/** Rows of small round feathers that overlap as scales, from the back to the front. They point along `angleAt`. */
function paintScalesOf(
  context: CanvasRenderingContext2D,
  random: () => number,
  sun: Point,
  places: { at: Point; angle: number; size: number }[],
  color: (light: number, alpha?: number) => string,
  lights: readonly [number, number],
): void {
  for (const { at, angle, size } of places) {
    context.save();
    context.translate(at.x, at.y);
    context.rotate(angle);
    const light = between(random, lights[0], lights[1]);
    fill(context, color(-22, 0.22), () => {
      traceOval(context, p(size * 0.12, size * 0.1), size * 0.98, size * 0.72, 0, 0);
    });
    fill(context, color(light, 0.92), () => {
      traceOval(context, p(0, 0), size * 0.92, size * 0.64, 0, 0);
    });
    const lit = p(
      (sun.x * Math.cos(angle) + sun.y * Math.sin(angle)) * size * 0.24,
      (sun.y * Math.cos(angle) - sun.x * Math.sin(angle)) * size * 0.24,
    );
    fill(context, color(light + 7, 0.4), () => {
      traceOval(context, lit, size * 0.6, size * 0.34, 0, 0);
    });
    stroke(context, color(light - 9, 0.35), size * 0.05, () => {
      context.moveTo(-size * 0.5, 0);
      context.lineTo(size * 0.8, 0);
    });
    context.restore();
  }
}

/** A soft light from the light side and a shade on the other side, on all that is painted so far. */
function shadeAll(
  context: CanvasRenderingContext2D,
  sun: Point,
  middle: Point,
  reach: number,
): void {
  context.save();
  context.globalCompositeOperation = "source-atop";
  const all = () => {
    context.rect(middle.x - reach * 3, middle.y - reach * 3, reach * 6, reach * 6);
  };
  const light = p(middle.x + sun.x * reach * 0.8, middle.y + sun.y * reach * 0.8);
  const dark = p(middle.x - sun.x * reach * 0.95, middle.y - sun.y * reach * 0.95);
  fill(
    context,
    glow(context, light, 0, reach * 1.1, [hsl(40, 14, 86, 0.2), hsl(40, 14, 86, 0)]),
    all,
  );
  fill(
    context,
    glow(context, dark, 0, reach * 1.15, [hsl(256, 30, 5, 0.45), hsl(256, 30, 5, 0)]),
    all,
  );
  context.restore();
}

/** The tail: seven long feathers in a fan, the middle one on top. */
export function paintCrowTail(): HTMLCanvasElement {
  const frame = CROW_FRAMES.tail;
  return paintCrow(frame, 9101, 1, (context, random, sun) => {
    for (const place of [-3, 3, -2, 2, -1, 1, 0]) {
      paintFeather(context, random, sun, {
        at: p(place * 2.6, 0),
        angle: Math.PI / 2 - place * 0.115,
        length: 84 - Math.abs(place) * 3.4,
        width: 14.5,
        light: 2 + (3 - Math.abs(place)) * 1.3,
      });
    }
    shadeAll(context, sun, p(0, 40), 42);
  });
}

/** A folded wing at her side: the long feathers point back over the tail, short ones cover them in rows. */
export function paintCrowWing(side: 1 | -1): HTMLCanvasElement {
  const frame = CROW_FRAMES.wing;
  return paintCrow(frame, 9203, side, (context, random, sun) => {
    // The wing tip: the primaries, stacked.
    for (let number = 0; number < 6; number++) {
      paintFeather(context, random, sun, {
        at: p(12 - number * 1.6, 8 + number * 3),
        angle: Math.PI / 2 + 0.12 + number * 0.028,
        length: 88 - number * 7,
        width: 11.5,
        light: 1 + number * 0.9,
        bend: 3,
      });
    }
    // The secondaries, shorter and wider.
    for (let number = 0; number < 6; number++) {
      paintFeather(context, random, sun, {
        at: p(10 - number * 3, -4 + number * 2.4),
        angle: Math.PI / 2 + 0.05 + number * 0.05,
        length: 60 - number * 5.5,
        width: 13,
        light: 4 + number,
        bend: 2,
      });
    }
    // The covers at the shoulder: rows of small feathers.
    const covers = [];
    for (let row = 5; row >= 0; row--) {
      // The shoulder is round: its first rows are short.
      const half = [6, 10.5, 13, 14, 14, 14][row] ?? 14;
      for (let column = 0; column < 5; column++) {
        const across = (column + (row % 2) * 0.4) / 2.2 - 1;
        const x = 4 + across * half;
        const y = -11 + row * 7 + across ** 2 * 5;
        covers.push({
          at: p(x + between(random, -0.6, 0.6), y),
          angle: Math.PI / 2 + between(random, -0.12, 0.12),
          size: 6 + row * 0.55,
        });
      }
    }
    paintScalesOf(context, random, sun, covers, ink, [3, 8]);
    shadeAll(context, sun, p(3, 30), 46);
  });
}

/** The inner half of an open wing: the wide secondaries behind her arm, with three rows of covers. */
export function paintCrowArm(side: 1 | -1): HTMLCanvasElement {
  const frame = CROW_FRAMES.arm;
  return paintCrow(frame, 9311, side, (context, random, sun) => {
    for (let number = 0; number < 9; number++) {
      const along = number / 8;
      paintFeather(context, random, sun, {
        at: p(62 - along * 60, -6 + along * 6),
        angle: Math.PI / 2 - 0.2 + along * 0.32,
        length: 58 - along * 8,
        width: 14.5,
        light: 2 + (number % 2) * 1.4,
        bend: -1,
      });
    }
    const covers = [];
    for (let row = 3; row >= 0; row--) {
      for (let column = 0; column < 13 - row; column++) {
        covers.push({
          at: p(
            -1 + column * 5.4 + row * 1.6,
            -8 + row * 6.6 - Math.sin((column / 12) * Math.PI) * 3,
          ),
          angle: Math.PI / 2 - 0.12 + between(random, -0.1, 0.1),
          size: 5.6 + row,
        });
      }
    }
    paintScalesOf(context, random, sun, covers, ink, [4, 9]);
    shadeAll(context, sun, p(32, 18), 42);
  });
}

/** The outer half of an open wing: the primaries stand apart as fingers. */
export function paintCrowHand(side: 1 | -1): HTMLCanvasElement {
  const frame = CROW_FRAMES.hand;
  return paintCrow(frame, 9421, side, (context, random, sun) => {
    const count = 9;
    for (let number = count - 1; number >= 0; number--) {
      const along = number / (count - 1);
      paintFeather(context, random, sun, {
        at: p(8 + (1 - along) * 12 - along * 8, -5 + along * 5),
        angle: -0.02 + along * 1.42,
        length: 104 - along * 40 - (number === 0 ? 14 : 0),
        width: 13.5 + along * 2,
        light: 1 + (number % 2) * 1.8,
        bend: 5 - along * 5,
      });
    }
    const covers = [];
    for (let row = 2; row >= 0; row--) {
      for (let column = 0; column < 7; column++) {
        const angle = 0.1 + (column / 6) * 1.3;
        const far = 14 + row * 9;
        covers.push({
          at: p(Math.cos(angle) * far - 4, Math.sin(angle) * far * 0.8 - 7),
          angle,
          size: 6.4 + row,
        });
      }
    }
    covers.push({ at: p(-4, -5), angle: 0.3, size: 9 }, { at: p(4, -8), angle: 0.1, size: 8 });
    paintScalesOf(context, random, sun, covers, ink, [4, 9]);
    shadeAll(context, sun, p(40, 28), 60);
  });
}

/** The places of the small feathers of her back: rows from her tail to her neck, wide in the middle. */
function backPlaces(random: () => number): { at: Point; angle: number; size: number }[] {
  const places = [];
  for (let row = 0; row < 17; row++) {
    const y = 44 - row * 5.5;
    // The body is wide at the shoulders and narrow at the tail and at the neck.
    const part = (44 - y) / 88;
    const half = 32 * Math.sin(Math.PI * Math.min(0.14 + part * 0.92, 1)) ** 0.62;
    const count = Math.max(Math.round(half / 3.1), 3);
    for (let column = 0; column < count; column++) {
      const across = ((column + (row % 2 === 0 ? 0.3 : 0.7)) / count) * 2 - 1;
      places.push({
        at: p(across * half + between(random, -0.7, 0.7), y + Math.abs(across) * 5),
        angle: Math.PI / 2 - across * 0.5 + between(random, -0.14, 0.14),
        size: between(random, 5.4, 6.8),
      });
    }
  }
  return places;
}

/** Her gray back, and the black feathers of her hood that hang over it at the neck. */
export function paintCrowBack(): HTMLCanvasElement {
  const frame = CROW_FRAMES.back;
  return paintCrow(frame, 9511, 1, (context, random, sun) => {
    fill(context, ash(-18), () => {
      traceOval(context, p(0, 0), 29, 42, 0, 0);
    });
    paintScalesOf(context, random, sun, backPlaces(random), ash, [-7, 4]);
    // The hood: black feathers in points over the gray.
    const hood = [];
    for (let row = 0; row < 5; row++)
      for (let column = 0; column < 7; column++) {
        const across = (column + (row % 2) * 0.5) / 3.2 - 1;
        hood.push({
          at: p(
            across * (17 - row * 0.8),
            -29 - row * 5.4 + Math.abs(across) * -4 + between(random, -1.4, 1.4),
          ),
          angle: Math.PI / 2 - across * 0.4,
          size: 6.6,
        });
      }
    paintScalesOf(context, random, sun, hood, ink, [2, 7]);
    shadeAll(context, sun, p(0, 0), 38);
  });
}

/** The bare place at her neck: ruffled feathers around thin skin. It shows only in her weak moment. */
export function paintCrowBare(): HTMLCanvasElement {
  const frame = CROW_FRAMES.bare;
  return paintCrow(frame, 9601, 1, (context, random, sun) => {
    // Two rows of ruffled feathers that cover each other: long black ones, then short gray ones.
    for (const [count, far, long, color] of [
      [34, 9.5, 12, ink],
      [26, 7.5, 7.5, ash],
    ] as const)
      for (let number = 0; number < count; number++) {
        const angle = ((number * 7) % count) * (FULL / count) + between(random, -0.16, 0.16);
        paintFeather(
          context,
          random,
          sun,
          {
            at: p(Math.cos(angle) * far, Math.sin(angle) * far * 0.8),
            angle: angle + between(random, -0.3, 0.3),
            length: long * between(random, 0.75, 1.15),
            width: 5.6,
            light: color === ink ? between(random, 1, 7) : between(random, -16, -7),
          },
          color,
        );
      }
    fill(
      context,
      glow(context, p(-2, 2), 0, 12, [
        hsl(6, 40, 56),
        hsl(3, 42, 44),
        hsl(0, 42, 30),
        hsl(0, 42, 24, 0),
      ]),
      () => {
        traceOval(context, p(0, 0), 12, 9.6, 0, 0);
      },
    );
    // The goose bumps, and a vein.
    fill(context, hsl(10, 40, 72, 0.5), () => {
      for (let number = 0; number < 20; number++) {
        const angle = random() * FULL;
        const far = random() * 8;
        traceOval(context, p(Math.cos(angle) * far, Math.sin(angle) * far * 0.8), 0.7, 0.6, 0, 0);
      }
    });
    stroke(context, hsl(350, 40, 32, 0.4), 0.7, () => {
      traceLine(context, [p(-6, 3), p(-2, 0), p(2, 2), p(6, -2)], 0);
    });
  });
}

/** The small feathers of her head, all around `middle`: they point back from her beak. */
function hoodPlaces(random: () => number, wide: number, long: number) {
  const places = [];
  for (let row = 0; row < 9; row++) {
    const y = long * (0.86 - row * 0.21);
    const half = wide * Math.sqrt(Math.max(1 - (y / long) ** 2, 0.05));
    const count = Math.max(Math.round(half / 2.6), 2);
    for (let column = 0; column < count; column++) {
      const across = ((column + 0.5) / count) * 2 - 1;
      places.push({
        at: p(across * half * 0.9 + between(random, -0.6, 0.6), y),
        angle: Math.PI / 2 - across * 0.7 + between(random, -0.2, 0.2),
        size: between(random, 3.8, 5),
      });
    }
  }
  return places;
}

/** One half of her beak from the side, or her whole beak from above: horn gray, with a light ridge and nicks. */
function paintHorn(context: CanvasRenderingContext2D, shape: Point[], ridge: Point[]): void {
  fill(context, hsl(250, 8, 21), () => {
    traceBlob(context, shape, 0);
  });
  context.save();
  context.beginPath();
  traceBlob(context, shape, 0);
  context.clip();
  for (const [width, alpha] of [
    [7, 0.16],
    [4, 0.24],
    [1.6, 0.4],
  ] as const)
    stroke(context, hsl(245, 9, 48, alpha), width, () => {
      traceLine(context, ridge, 0);
    });
  stroke(context, hsl(256, 20, 8, 0.4), 0.5, () => {
    for (const [index, { x, y }] of ridge.entries()) {
      if (index === 0) continue;
      context.moveTo(x - 3, y + 1);
      context.lineTo(x + 2.4, y - 0.6);
    }
  });
  context.restore();
}

/** Her head from above, with her thick beak and an angry eye at each side. */
export function paintCrowHeadTop(): HTMLCanvasElement {
  const frame = CROW_FRAMES.top;
  return paintCrow(frame, 9701, 1, (context, random, sun) => {
    paintHorn(
      context,
      [
        p(-8.5, -12),
        p(-7.6, -24),
        p(-4.6, -36),
        p(-1, -45),
        p(1, -45),
        p(4.6, -36),
        p(7.6, -24),
        p(8.5, -12),
        p(0, -8),
      ],
      [p(-1, -12), p(-1.2, -22), p(-1, -32), p(0, -42)],
    );
    fill(context, ink(1), () => {
      traceOval(context, p(0, 0), 18, 20.5, 0, 0);
    });
    paintScalesOf(context, random, sun, hoodPlaces(random, 18.5, 20), ink, [2, 8]);
    // Stiff bristles over the root of her beak.
    for (const x of [-6, -3.6, -1.2, 1.2, 3.6, 6])
      paintFeather(context, random, sun, {
        at: p(x, -13),
        angle: -Math.PI / 2 + x * 0.045,
        length: 11 - Math.abs(x) * 0.5,
        width: 2.8,
        light: 4,
      });
    for (const side of [-1, 1]) {
      // The eye under its heavy lid, which falls to the beak: a V.
      fill(context, hsl(14, 62, 36), () => {
        traceOval(context, p(side * 14.2, -7.5), 4.3, 3.4, side * 0.75, 0);
      });
      fill(context, hsl(256, 30, 5), () => {
        traceOval(context, p(side * 14.6, -8.2), 2, 2.1, 0, 0);
      });
      fill(context, hsl(40, 20, 90, 0.9), () => {
        traceOval(context, p(side * 14.2 - 0.8, -7.2), 0.8, 0.7, 0, 0);
      });
      fill(context, ink(5), () => {
        traceBlob(
          context,
          [
            p(side * 8, -15),
            p(side * 18.5, -6),
            p(side * 19, -1),
            p(side * 14, -4.4),
            p(side * 8, -8),
          ],
          0,
        );
      });
      stroke(context, ink(20, 0.5), 0.7, () => {
        traceLine(context, [p(side * 8.6, -12.6), p(side * 13, -8.6), p(side * 18, -3.6)], 0);
      });
    }
    shadeAll(context, sun, p(0, 0), 20);
  });
}

/**
 * Her head from the side, without her beak and her eye: her beak points to -y. For the right side (`side` 1), her crown is
 * at -x and her shaggy throat at +x.
 */
export function paintCrowHeadSide(side: 1 | -1): HTMLCanvasElement {
  const frame = CROW_FRAMES.side;
  return paintCrow(frame, 9803, side, (context, random, sun) => {
    // The shaggy throat: long loose feathers.
    for (let number = 0; number < 8; number++)
      paintFeather(context, random, sun, {
        at: p(5 + number * 0.5, -12 + number * 3.4),
        angle: 0.5 + number * 0.13,
        length: 15 - number * 0.3,
        width: 5,
        light: between(random, 0, 5),
      });
    fill(context, ink(1), () => {
      traceOval(context, p(-1, 1), 17.5, 20.5, 0, 0);
    });
    paintScalesOf(context, random, sun, hoodPlaces(random, 18, 20.5), ink, [2, 8]);
    // Stiff bristles over the root of the beak.
    for (const x of [-7, -4.4, -1.8, 0.8])
      paintFeather(context, random, sun, {
        at: p(x, -14),
        angle: -Math.PI / 2 + 0.1 + x * 0.02,
        length: 10,
        width: 3,
        light: 5,
      });
    // The hollow of the eye.
    fill(context, glow(context, p(-3, -5), 0, 10, [ink(-6, 0.9), ink(-4, 0)]), () => {
      traceOval(context, p(-3, -5), 10, 10, 0, 0);
    });
    shadeAll(context, sun, p(0, 0), 20);
  });
}

/** Her iris: red brown with fine rays, dark at its edge and under her lid. */
export function paintCrowIris(): HTMLCanvasElement {
  return canvasOf(16, 16, SCALE * 2, (context) => {
    const random = cosmeticRandom(9811);
    const middle = p(0, 0);
    fill(context, hsl(300, 20, 4), () => {
      traceOval(context, middle, 6.9, 7, 0, 0);
    });
    fill(
      context,
      glow(context, middle, 1.6, 6, [
        hsl(17, 72, 44),
        hsl(12, 68, 37),
        hsl(8, 64, 25),
        hsl(4, 60, 10),
      ]),
      () => {
        traceOval(context, middle, 6, 6.1, 0, 0);
      },
    );
    for (let number = 0; number < 44; number++) {
      const angle = (number / 44) * FULL + between(random, -0.05, 0.05);
      const out = between(random, 4, 5.6);
      stroke(context, number % 3 === 0 ? hsl(24, 76, 56, 0.4) : hsl(4, 60, 14, 0.35), 0.28, () => {
        traceLine(
          context,
          [
            p(Math.cos(angle) * 2.4, Math.sin(angle) * 2.4),
            p(Math.cos(angle) * out, Math.sin(angle) * out),
          ],
          0,
        );
      });
    }
  });
}

/**
 * The heavy lid over her eye, in the feathers of her head: it comes from her crown (at -x for the right side) and it falls
 * to her beak. Thus her look is always angry. Its edge is thick bare skin, with a soft shade on the eye.
 */
export function paintCrowLid(side: 1 | -1): HTMLCanvasElement {
  return paintCrow(CROW_FRAMES.lid, 9817, side, (context, random, sun) => {
    const edge = [p(-5.6, 10), p(-3.4, 6), p(-1.4, 1), p(0.8, -4), p(3.6, -9), p(6, -12)];
    for (const [width, alpha] of [
      [5.5, 0.14],
      [3.6, 0.22],
      [2.2, 0.35],
    ] as const)
      stroke(context, hsl(300, 30, 3, alpha), width, () => {
        traceLine(context, edge.slice(1, -1), 0);
      });
    const places = [];
    for (let row = 0; row < 4; row++)
      for (const [index, { x, y }] of edge.entries()) {
        const far = 9.4 - row * 2.6;
        // The brow gets narrow at its ends: it grows out of the feathers of her head.
        const ends = index === 0 || index === edge.length - 1 ? 0.45 : 1;
        places.push({
          at: p(x - far * 0.92 * ends + between(random, -0.4, 0.4), y - far * 0.2 * ends),
          angle: 2.05 + between(random, -0.14, 0.14),
          size: 4.2 * (0.7 + 0.3 * ends),
        });
      }
    paintScalesOf(context, random, sun, places, ink, [3, 9]);
    // The skin at the edge, with a thin light on it.
    stroke(context, ink(-3), 1.9, () => {
      traceLine(context, edge.slice(0, -1), 0);
    });
    stroke(context, ink(24, 0.5), 0.5, () => {
      traceLine(
        context,
        edge.slice(0, -1).map(({ x, y }) => p(x - 0.5, y)),
        0,
      );
    });
  });
}

/** The upper half of her beak from the side: long, thick and hooked. */
export function paintCrowUpper(side: 1 | -1): HTMLCanvasElement {
  return paintCrow(CROW_FRAMES.upper, 9901, side, (context) => {
    paintHorn(
      context,
      [
        p(-9, 2),
        p(-9.6, -10),
        p(-8, -22),
        p(-4, -32),
        p(2.4, -38),
        p(3.4, -34),
        p(1.6, -24),
        p(2.2, -10),
        p(3, 2),
      ],
      [p(-6.6, 0), p(-6.6, -12), p(-5, -22), p(-1.4, -31), p(2, -36)],
    );
    fill(context, hsl(256, 24, 7, 0.8), () => {
      traceOval(context, p(-3.6, -7), 2.2, 0.9, -1.3, 0);
    });
  });
}

/** The lower half of her beak from the side. */
export function paintCrowLower(side: 1 | -1): HTMLCanvasElement {
  return paintCrow(CROW_FRAMES.lower, 9907, side, (context) => {
    paintHorn(
      context,
      [p(-3, 2), p(-2.6, -10), p(-1.6, -22), p(1.6, -31), p(3.4, -28), p(5.4, -14), p(6, 2)],
      [p(2.6, 0), p(2.4, -12), p(1.8, -26)],
    );
    // The red inside of her mouth, along the edge.
    stroke(context, hsl(356, 46, 30, 0.8), 1.6, () => {
      traceLine(context, [p(-2.6, 0), p(-2.2, -10), p(-1.2, -21)], 0);
    });
  });
}

// Her shiny things. No blue, no gold and no cream white: dull metal with one hard glint.

/** A soft shade under a thing, and its glint: a small star. */
function glint(context: CanvasRenderingContext2D, at: Point, size: number): void {
  fill(context, glow(context, at, 0, size, [hsl(20, 12, 88, 0.85), hsl(20, 12, 88, 0)]), () => {
    traceOval(context, at, size, size, 0, 0);
  });
  stroke(context, hsl(20, 10, 90, 0.85), 0.45, () => {
    context.moveTo(at.x - size, at.y);
    context.lineTo(at.x + size, at.y);
    context.moveTo(at.x, at.y - size);
    context.lineTo(at.x, at.y + size);
  });
}

/** The corners of a wavy circle: the edge of a bottle cap. */
const wavy = (radius: number, deep: number, count: number): Point[] =>
  Array.from({ length: count * 2 }, (_, number) => {
    const angle = (number / (count * 2)) * FULL;
    const far = radius + (number % 2 === 0 ? deep : -deep);
    return p(Math.cos(angle) * far, Math.sin(angle) * far);
  });

function paintCap(context: CanvasRenderingContext2D): void {
  fill(context, hsl(2, 36, 22), () => {
    traceBlob(context, wavy(9.6, 1, 17), 0);
  });
  fill(
    context,
    glow(context, p(-3, -3), 0, 12, [hsl(4, 40, 46), hsl(2, 42, 34), hsl(0, 40, 24)]),
    () => {
      traceOval(context, p(0, 0), 8, 8, 0, 0);
    },
  );
  stroke(context, hsl(10, 30, 62, 0.5), 0.8, () => {
    traceOval(context, p(0, 0), 7, 7, 0, 0);
  });
  // A worn mark: a leaf.
  fill(context, hsl(16, 22, 60, 0.6), () => {
    traceOval(context, p(0, 0), 4, 1.7, -0.7, 0);
  });
  stroke(context, hsl(2, 40, 30), 0.5, () => {
    traceLine(context, [p(-3, 2.6), p(3, -2.6)], 0);
  });
  glint(context, p(-4.4, -4.8), 3);
}

function paintCoin(context: CanvasRenderingContext2D): void {
  fill(context, hsl(17, 34, 24), () => {
    traceOval(context, p(0, 0), 10, 10, 0, 0);
  });
  fill(
    context,
    glow(context, p(-3, -4), 0, 14, [hsl(19, 38, 52), hsl(17, 40, 39), hsl(14, 40, 26)]),
    () => {
      traceOval(context, p(-0.3, -0.3), 9.2, 9.2, 0, 0);
    },
  );
  stroke(context, hsl(14, 40, 24, 0.7), 0.8, () => {
    traceOval(context, p(0, 0), 7.4, 7.4, 0, 0);
  });
  // An acorn on the coin.
  fill(context, hsl(14, 42, 27), () => {
    traceOval(context, p(0, 1.4), 2.8, 3.8, 0, 0);
    traceOval(context, p(0, -2.4), 3.6, 1.8, 0, 0);
  });
  fill(context, hsl(20, 36, 58, 0.7), () => {
    traceOval(context, p(-1, 0.8), 0.9, 2.2, 0.2, 0);
  });
  glint(context, p(-5, -5), 3);
}

function paintKey(context: CanvasRenderingContext2D): void {
  const metal = hsl(210, 5, 38);
  const parts = (width: number) => () => {
    context.lineWidth = width;
    traceOval(context, p(-6.4, 0), 3.6, 3.6, 0, 0);
    context.moveTo(-2.6, 0);
    context.lineTo(10, 0);
    context.moveTo(9.4, 0);
    context.lineTo(9.4, 4);
    context.moveTo(6.2, 0);
    context.lineTo(6.2, 3.2);
  };
  stroke(context, hsl(20, 12, 14), 3.4, parts(3.4));
  stroke(context, metal, 2.4, parts(2.4));
  context.save();
  context.translate(-0.4, -0.5);
  stroke(context, hsl(30, 6, 66, 0.7), 0.8, parts(0.8));
  context.restore();
  // Rust.
  fill(context, hsl(16, 44, 32, 0.6), () => {
    traceOval(context, p(3, 0.4), 2, 1, 0, 0);
    traceOval(context, p(-8.6, 2), 1.4, 0.9, 0.8, 0);
  });
  glint(context, p(-7.6, -2.8), 2.6);
}

function paintMirror(context: CanvasRenderingContext2D): void {
  const shard = [p(-9, -4), p(-2, -10), p(10, -6), p(6, 1), p(8.6, 8), p(-3, 9.6)];
  fill(context, hsl(150, 6, 24), () => {
    traceLine(context, shard, 0.9, true);
  });
  const light = context.createLinearGradient(-9, -9, 9, 9);
  light.addColorStop(0, hsl(140, 6, 68));
  light.addColorStop(0.45, hsl(150, 6, 46));
  light.addColorStop(0.55, hsl(150, 5, 62));
  light.addColorStop(1, hsl(156, 8, 34));
  fill(context, light, () => {
    traceLine(context, shard, 0, true);
  });
  stroke(context, hsl(140, 8, 78, 0.6), 0.6, () => {
    traceLine(context, [p(-9, -4), p(-2, -10), p(10, -6)], 0);
  });
  stroke(context, hsl(150, 10, 24, 0.5), 0.4, () => {
    traceLine(context, [p(-2, -10), p(0, -1), p(6, 1)], 0);
    traceLine(context, [p(0, -1), p(-3, 9.6)], 0);
  });
  glint(context, p(-3.6, -5), 3.4);
}

const THINGS: Record<CrowThingName, (context: CanvasRenderingContext2D) => void> = {
  cap: paintCap,
  coin: paintCoin,
  key: paintKey,
  mirror: paintMirror,
};

/** One of her shiny things, from above. */
export function paintCrowThing(thing: CrowThingName): HTMLCanvasElement {
  const { width, height } = CROW_FRAMES.thing;
  return canvasOf(width, height, SCALE, THINGS[thing]);
}

/** A loose feather that flies along +x with its shaft first: black with a pink rim, as each enemy shot. */
export function paintLooseFeather(): HTMLCanvasElement {
  const feather: Feather = { at: p(-22, 0), angle: 0, length: 42, width: 13, light: 6, bend: 2.5 };
  /** The color of all enemy shots. The middle of the feather is dark. */
  const pink = (light: number, alpha = 1) =>
    hsl(334, 84, Math.min(Math.max(46 + light, 20), 80), alpha);
  return canvasOf(56, 26, 3, (context) => {
    context.save();
    context.translate(feather.at.x, feather.at.y);
    for (const [grow, alpha] of [
      [1.6, 0.14],
      [1.36, 0.24],
      [1.16, 0.95],
    ] as const)
      fill(context, `rgba(255, 46, 136, ${String(alpha)})`, () => {
        traceFeather(context, feather, grow);
      });
    context.restore();
    paintFeather(context, cosmeticRandom(9011), p(-0.7, -0.7), feather, pink);
    const dark: Feather = { ...feather, at: p(-15, 0.4), length: 26, width: 6, bend: 1.6 };
    paintFeather(context, cosmeticRandom(9012), p(-0.7, -0.7), dark);
  });
}

/** A feather that she loses at her death: curved and black, with loose gray down at its root. It is no shot: no pink. */
export function paintDownFeather(): HTMLCanvasElement {
  return canvasOf(56, 30, 3, (context) => {
    const random = cosmeticRandom(9013);
    const root = p(-14, 6);
    // The quill sticks out of the down.
    stroke(context, ash(8), 1.1, () => {
      traceLine(context, [p(-26, 10), p(-20, 7.4), root], 0);
    });
    for (let number = 0; number < 26; number++) {
      const angle = 0.1 + between(random, -1.5, 1.5);
      const from = p(root.x + between(random, -4, 5), root.y - between(random, -1, 1));
      stroke(context, ash(between(random, -14, 6), 0.7), 0.8, () => {
        traceLine(
          context,
          [
            from,
            p(from.x + Math.cos(angle) * 3, from.y + Math.sin(angle) * 3.4),
            p(from.x + 2 + Math.cos(angle * 1.2) * 5, from.y + Math.sin(angle * 1.2) * 5.6),
          ],
          0,
        );
      });
    }
    paintFeather(context, random, p(-0.7, -0.7), {
      at: root,
      angle: -0.22,
      length: 40,
      width: 14,
      light: 10,
      bend: -3.4,
    });
  });
}

/** Her shade as it is when she is high in the fog: soft at its edge. The blur is painted one time, from many copies. */
export function paintSoftCrowShade(): HTMLCanvasElement {
  const shade = paintCrowShade();
  const copies = 36;
  return canvasOf(260, 360, 0.75, (context) => {
    context.globalCompositeOperation = "lighter";
    context.globalAlpha = 1 / copies;
    for (let number = 0; number < copies; number++) {
      // A sunflower: the copies fill a disc evenly.
      const far = 4.5 * Math.sqrt((number + 0.5) / copies);
      const angle = number * 2.39996;
      context.drawImage(
        shade,
        -130 + Math.cos(angle) * far,
        -180 + Math.sin(angle) * far,
        260,
        360,
      );
    }
  });
}

/** The whole crow with open wings, from above, as a flat shape in one color: her shade. Her head points to +x. */
export function paintCrowShade(): HTMLCanvasElement {
  return canvasOf(260, 360, 1, (context) => {
    context.rotate(Math.PI / 2);
    fill(context, "#ffffff", () => {
      traceOval(context, p(0, 0), 26, 46, 0, 0);
      traceOval(context, p(0, -56), 17, 21, 0, 0);
    });
    fill(context, "#ffffff", () => {
      traceBlob(context, [p(-8, -66), p(-4, -92), p(0, -106), p(4, -92), p(8, -66)], 0);
    });
    for (const side of [-1, 1]) {
      fill(context, "#ffffff", () => {
        traceBlob(
          context,
          [
            p(side * 12, -30),
            p(side * 60, -48),
            p(side * 104, -44),
            p(side * 100, 10),
            p(side * 66, 34),
            p(side * 12, 34),
          ],
          0,
        );
      });
      // The fingers of her wings.
      for (let number = 0; number < 7; number++) {
        const angle = -0.32 + number * 0.2;
        context.save();
        context.translate(side * 84, -26 + number * 2);
        context.scale(side, 1);
        context.rotate(angle);
        fill(context, "#ffffff", () => {
          traceFeather(context, {
            at: p(0, 0),
            angle,
            length: 90 - number * 6,
            width: 14,
            light: 0,
          });
        });
        context.restore();
      }
    }
    for (const place of [-2, -1, 0, 1, 2]) {
      context.save();
      context.translate(place * 4, 34);
      context.rotate(Math.PI / 2 - place * 0.16);
      fill(context, "#ffffff", () => {
        traceFeather(context, { at: p(0, 0), angle: 0, length: 72, width: 17, light: 0 });
      });
      context.restore();
    }
  });
}
