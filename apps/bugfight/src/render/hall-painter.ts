import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, glow, paintLump, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";

/**
 * The pictures of the hall of the queen of the ants, from above (see `court.ts`). The light comes from the top left,
 * as in all of the nest. Nothing has a hard edge: all goes softly into the floor.
 *
 * - The hill (`paintEntrance`): a high hill of dug-out earth (the user's wish: one must feel that it is a hill), with
 *   the cup of an acorn on its top (as her seat), and the entrance to the nest under the floor in its front slope, the
 *   side of Seven: a dark tunnel with a round roof, and a ramp out of it. The top of the hill is behind its middle, so
 *   that its long front slope shows. It throws a long shade. Small channels run down its slopes. It is painted in its
 *   own units: the hill has the radius `ENTRANCE_UNITS` around (0, 0), and y points down.
 * - The road (`paintRoad`): a trodden way of the ants from the ramp down to the bottom edge of the picture. It is not
 *   straight. It is painted in field units: x from the middle of the road, y down from its top.
 */
export const ENTRANCE_UNITS = 100;

/** The picture of the hill reaches this far from its middle, in its units: crumbs lie around its foot. */
export const ENTRANCE_REACH = 150;

/**
 * The points of the way of an ant out of the tunnel, in the units of the hill: deep in the tunnel, at its mouth, and
 * at the foot of the ramp.
 */
export const ENTRANCE_WAY = {
  deep: { x: 0, y: 30 },
  rampTop: { x: 0, y: 62 },
  rampFoot: { x: 0, y: 112 },
};

const FULL = 2 * Math.PI;

/** The earth of the hill at its foot: a little lighter and warmer than the floor of the hall. */
const EARTH: Tone = { hue: 28, saturation: 26, lightness: 18 };
/** The crumbs that the ants carry out of the tunnel. */
const CRUMB: Tone = { hue: 30, saturation: 26, lightness: 30 };
/** The cup of the acorn: a warm brown, with scales. */
const CUP: Tone = { hue: 32, saturation: 34, lightness: 30 };

/** The top of the hill: behind its middle. */
const TOP = { x: -4, y: -32 };
const CUP_RADIUS = 30;

/** The mouth of the tunnel in the front slope: its middle, its half width and its half height. */
const MOUTH = { x: 0, y: 44, wide: 34, high: 24 };

/** Paints the hill. `context` has its origin at the middle of the hill, in its units. */
export function paintEntrance(context: CanvasRenderingContext2D): void {
  const random = cosmeticRandom(4421);
  // Not a perfect circle (the user's wish): an uneven outline, wider than high.
  const outline = blob(random, { x: 0, y: 0 }, 1, 0.12, 9, 0.85, 0.4).map((corner) => ({
    x: corner.x * 1.12,
    y: corner.y,
  }));
  // The long shade of the high hill on the floor, at its bottom right.
  context.filter = "blur(14px)";
  fill(context, hsl(20, 30, 3, 0.6), () => {
    traceBlob(context, scaled(outline, { x: 26, y: 32 }, ENTRANCE_UNITS * 1.02), 0);
  });
  context.filter = "none";
  paintCrumbs(context, random, { x: 0, y: 0 }, ENTRANCE_REACH * 0.95, 280, [1, 2.4], 85);
  paintHill(context, random, outline);
  paintMouth(context, random);
  paintCup(context, random, TOP);
}

/** The outline (its radius is 1) at this center and this size. */
function scaled(outline: Point[], center: Point, radius: number): Point[] {
  return outline.map((corner) => ({
    x: center.x + corner.x * radius,
    y: center.y + corner.y * radius,
  }));
}

/**
 * The hill: layers of earth, each smaller and lighter, nearer to its top than the one under it. They are blurred: the
 * hill has no steps and no edge. Then a strong light on its slopes at the top left, a deep shade on its slopes at the
 * bottom right, channels down its slopes, and crumbs.
 */
function paintHill(
  context: CanvasRenderingContext2D,
  random: () => number,
  outline: Point[],
): void {
  const layers = 16;
  for (let layer = 0; layer < layers; layer++) {
    const part = layer / layers;
    const radius = ENTRANCE_UNITS * (1 - part) ** 0.7;
    context.filter = layer === 0 ? "blur(8px)" : "blur(5px)";
    fill(context, toneColor(EARTH, part * 28), () => {
      traceBlob(context, scaled(outline, { x: TOP.x * part, y: TOP.y * part }, radius), 0);
    });
  }
  context.filter = "none";
  const hill = () => {
    traceBlob(context, scaled(outline, { x: 0, y: 0 }, ENTRANCE_UNITS * 0.98), 0);
  };
  // The slopes away from the light: dark. The slopes to the light: bright.
  fill(
    context,
    glow(context, { x: TOP.x + 70, y: TOP.y + 90 }, 0, ENTRANCE_UNITS * 1.25, [
      hsl(20, 30, 3, 0.75),
      hsl(20, 30, 3, 0.3),
      hsl(20, 30, 3, 0),
    ]),
    hill,
  );
  fill(
    context,
    glow(context, { x: TOP.x - 30, y: TOP.y - 26 }, 0, ENTRANCE_UNITS * 0.85, [
      toneColor(EARTH, 36, 0.55),
      toneColor(EARTH, 28, 0.22),
      toneColor(EARTH, 22, 0),
    ]),
    hill,
  );
  paintChannels(context, random);
  paintCrumbs(context, random, { x: 0, y: 0 }, ENTRANCE_UNITS * 0.94, 520, [0.8, 2.2]);
}

/**
 * Small channels that the water of the nest washed down the slopes, from near the top to the foot: they show which
 * way is down. Each one has a dark side and a light side.
 */
function paintChannels(context: CanvasRenderingContext2D, random: () => number): void {
  for (let index = 0; index < 14; index++) {
    const angle = (FULL * index) / 14 + between(random, -0.2, 0.2);
    // No channel through the mouth of the tunnel.
    if (Math.abs(angle - Math.PI / 2) < 0.45) continue;
    const bend = between(random, -0.5, 0.5);
    const from = between(random, 0.3, 0.55);
    const to = between(random, 0.7, 0.92);
    const line = Array.from({ length: 6 }, (_, step) => {
      const part = from + ((to - from) * step) / 5;
      return away(TOP, angle + bend * part, ENTRANCE_UNITS * part);
    });
    const light = Math.cos(angle + 0.75 * Math.PI);
    context.filter = "blur(1.5px)";
    stroke(context, hsl(20, 30, 4, 0.22), 2.4, () => {
      traceLine(context, line, 0);
    });
    stroke(context, toneColor(EARTH, 22 + 8 * light, 0.18), 1.1, () => {
      traceLine(
        context,
        line.map((point) => ({ x: point.x - 1.4, y: point.y - 1.4 })),
        0,
      );
    });
    context.filter = "none";
  }
}

/**
 * The entrance in the front slope: a tunnel under a round roof of earth. Deep in it, it is black. The roof throws its
 * shade into it, and its edge catches the light. A ramp leads out of it down to the floor, with banks of crumbs.
 */
function paintMouth(context: CanvasRenderingContext2D, random: () => number): void {
  const { rampTop, rampFoot } = ENTRANCE_WAY;
  // The ramp first: the mouth lies over its top.
  const ramp = [
    { x: rampTop.x - 22, y: MOUTH.y },
    { x: rampTop.x + 22, y: MOUTH.y },
    { x: rampFoot.x + 30, y: rampFoot.y + 6 },
    { x: rampFoot.x - 30, y: rampFoot.y + 6 },
  ];
  const slope = context.createLinearGradient(0, MOUTH.y, 0, rampFoot.y + 6);
  slope.addColorStop(0, hsl(22, 28, 6));
  slope.addColorStop(0.5, hsl(24, 26, 14));
  slope.addColorStop(1, toneColor(EARTH, 8));
  context.filter = "blur(3px)";
  fill(context, slope, () => {
    traceBlob(context, ramp, 0);
  });
  context.filter = "none";
  for (const side of [-1, 1]) {
    for (let index = 0; index < 7; index++) {
      const part = index / 6;
      const at = {
        x: rampTop.x + side * (25 + part * 8),
        y: MOUTH.y + 10 + part * (rampFoot.y - MOUTH.y - 10),
      };
      paintCrumbs(context, random, at, 7, 4, [0.9, 2.2]);
    }
  }
  // A soft dark around the mouth: the earth bends into it.
  context.filter = "blur(5px)";
  fill(context, hsl(22, 30, 4, 0.5), () => {
    traceArch(context, MOUTH.wide * 1.3, MOUTH.high * 1.3, -3);
  });
  context.filter = "none";
  fill(
    context,
    glow(context, { x: MOUTH.x, y: MOUTH.y - MOUTH.high * 0.5 }, 0, MOUTH.wide * 1.1, [
      hsl(20, 30, 1),
      hsl(20, 30, 2),
      hsl(24, 26, 9),
    ]),
    () => {
      traceArch(context, MOUTH.wide, MOUTH.high, 0);
    },
  );
  // The edge of the roof, in the light, and its shade inside.
  context.filter = "blur(1px)";
  stroke(context, toneColor(EARTH, 26, 0.7), 3, () => {
    context.ellipse(
      MOUTH.x,
      MOUTH.y,
      MOUTH.wide * 1.04,
      MOUTH.high * 1.08,
      0,
      1.08 * Math.PI,
      1.92 * Math.PI,
    );
  });
  context.filter = "none";
}

/** Adds the outline of the mouth: a round roof at the top, and a flat floor of the tunnel at the bottom. */
function traceArch(
  context: CanvasRenderingContext2D,
  wide: number,
  high: number,
  lift: number,
): void {
  const y = MOUTH.y + lift;
  context.ellipse(MOUTH.x, y, wide, high, 0, Math.PI, FULL);
  context.ellipse(MOUTH.x, y, wide, high * 0.35, 0, 0, Math.PI);
}

/**
 * The cup of an acorn, from above, on the top of the hill: rings of small scales that point to its stalk in the
 * middle. The outer rings come first: the inner scales lie on them. It throws a soft shade on the hill.
 */
function paintCup(context: CanvasRenderingContext2D, random: () => number, center: Point): void {
  context.filter = "blur(5px)";
  fill(context, hsl(20, 30, 3, 0.6), () => {
    traceOval(context, { x: center.x + 8, y: center.y + 10 }, CUP_RADIUS * 1.05, CUP_RADIUS, 0, 0);
  });
  context.filter = "none";
  const shape = blob(random, { x: 0, y: 0 }, CUP_RADIUS, 0.03, 14);
  context.save();
  context.translate(center.x, center.y);
  paintLump(context, shape, CUP_RADIUS, CUP, 1);
  context.restore();
  for (let ring = CUP_RADIUS * 0.9; ring > CUP_RADIUS * 0.18; ring -= CUP_RADIUS * 0.15) {
    const count = Math.round((FULL * ring) / 7.5);
    const start = random() * FULL;
    for (let index = 0; index < count; index++) {
      const angle = start + (FULL * index) / count;
      const at = away(center, angle, ring);
      // The light from the top left: the scales on that side are lighter.
      const light = Math.cos(angle + 0.75 * Math.PI) * (ring / CUP_RADIUS);
      fill(context, toneColor(CUP, -10 + 8 * light), () => {
        traceOval(context, away(at, angle, 0.8), 4.4, 3.4, angle, 0);
      });
      fill(context, toneColor(CUP, 4 + 12 * light), () => {
        traceOval(context, at, 3.7, 2.8, angle, 0);
      });
      fill(context, toneColor(CUP, 16 + 10 * light, 0.75), () => {
        traceOval(context, away(at, angle, -1.4), 1.8, 1.2, angle, 0);
      });
    }
  }
  fill(context, toneColor(CUP, -18), () => {
    traceOval(context, { x: center.x + 1.5, y: center.y + 2 }, 5.5, 5.5, 0, 0);
  });
  fill(context, toneColor(CUP, -4), () => {
    traceOval(context, center, 4.6, 4.6, 0, 0);
  });
  fill(context, toneColor(CUP, 14, 0.8), () => {
    traceOval(context, { x: center.x - 1.5, y: center.y - 1.7 }, 1.9, 1.7, 0, 0);
  });
}

/**
 * Small crumbs of earth in a circle of the radius `reach` around `center` (and out of the circle of the radius
 * `from`): each a small lump, lit at its top left, with a shade at its bottom right.
 */
export function paintCrumbs(
  context: CanvasRenderingContext2D,
  random: () => number,
  center: Point,
  reach: number,
  count: number,
  [small, big]: [number, number],
  from = 0,
): void {
  const crumbs = Array.from({ length: count }, () => {
    const at = away(center, random() * FULL, from + (reach - from) * Math.sqrt(random()));
    return { at, size: between(random, small, big), lighter: between(random, -8, 10) };
  });
  fill(context, hsl(24, 30, 4, 0.45), () => {
    for (const { at, size } of crumbs) {
      traceOval(context, { x: at.x + size * 0.5, y: at.y + size * 0.6 }, size, size * 0.85, 0, 0);
    }
  });
  for (const lighter of [-8, 0, 8]) {
    fill(context, toneColor(CRUMB, lighter), () => {
      for (const crumb of crumbs) {
        if (Math.abs(crumb.lighter - lighter) <= 4) {
          traceOval(context, crumb.at, crumb.size, crumb.size * 0.85, 0, 0);
        }
      }
    });
  }
  fill(context, toneColor(CRUMB, 18, 0.55), () => {
    for (const { at, size } of crumbs) {
      traceOval(
        context,
        { x: at.x - size * 0.35, y: at.y - size * 0.4 },
        size * 0.4,
        size * 0.35,
        0,
        0,
      );
    }
  });
}

/** The picture of the road reaches this far to each side of its straight middle line, in field units. */
export const ROAD_REACH = 100;

/** The middle of the road at the height `y` (down from its top): it bends a little to the left and to the right. */
export function roadMiddle(y: number): number {
  return 26 * Math.sin(y / 150 + 0.6) + 8 * Math.sin(y / 61 + 2);
}

/** The half width of the trodden part of the road at the height `y`. */
function roadHalf(y: number): number {
  return 34 + 5 * Math.sin(y / 83 + 1.2);
}

/**
 * Paints the road, `length` field units long. `context` has its origin at the middle of the top of the road, in field
 * units. Its top fades into the foot of the ramp.
 */
export function paintRoad(context: CanvasRenderingContext2D, length: number): void {
  const random = cosmeticRandom(7717);
  const steps = 40;
  const edge = (side: -1 | 1, grow: number) =>
    Array.from({ length: steps + 1 }, (_, index) => {
      const y = (length * index) / steps;
      return { x: roadMiddle(y) + side * roadHalf(y) * grow, y };
    });
  const outline = (grow: number) => [...edge(-1, grow), ...edge(1, grow).reverse()];
  const fade = context.createLinearGradient(0, 0, 0, 60);
  fade.addColorStop(0, toneColor(EARTH, 8, 0));
  fade.addColorStop(1, toneColor(EARTH, 8, 0.85));
  context.filter = "blur(7px)";
  fill(context, fade, () => {
    traceLine(context, outline(1), 0, true);
  });
  // The middle is trodden flat and smooth: a little lighter.
  const middle = context.createLinearGradient(0, 0, 0, 80);
  middle.addColorStop(0, toneColor(EARTH, 15, 0));
  middle.addColorStop(1, toneColor(EARTH, 15, 0.5));
  fill(context, middle, () => {
    traceLine(context, outline(0.55), 0, true);
  });
  context.filter = "none";
  // Crumbs at the edges, pushed aside by many feet.
  for (let index = 0; index < 90; index++) {
    const y = 40 + random() * (length - 40);
    const side = random() < 0.5 ? -1 : 1;
    const x = roadMiddle(y) + side * roadHalf(y) * between(random, 0.85, 1.25);
    paintCrumbs(context, random, { x, y }, 5, 3, [0.8, 2]);
  }
}
