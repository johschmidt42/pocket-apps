import { SPOTS } from "../sim/lesson.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { paintCrumbs } from "./hall-painter.ts";
import { fill, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { liftScale } from "./tree-perspective.ts";

/**
 * The pictures of the workshop of the ant nest (see "The workshops of the ant nest" in CAMPAIGN.md): a sister of the
 * mechanic has her workshop on the flat top of a high mound of earth in the tunnels. The mound is a 3D shape with the
 * perspective of the tall tree (`mound-view.ts`): its top is near the camera, as the deck of the tree, and the
 * workshop looks as large as Seven, while the small ants walk on the floor far under it (the user, 2026-12-09).
 *
 * The warm light of the entrance falls on her and on Seven too: `WARMTH`, a light of the scene (`shop-view.ts`).
 *
 * The places are in field units around the sister (`MOUND` and the others, y up), on the top of the mound. The light
 * comes from the top left, as in all of the nest.
 */

/**
 * The mound: the height of its top (the height of the deck of the tree: Seven lands there), the middle of its top
 * from the sister, the radius of its top, and the radius of its foot on the floor.
 */
export const MOUND = { lift: 260, top: { x: 20, y: -10 }, radius: 185, foot: 265 };

/** The perspective makes the top of the mound this many times larger than the floor. */
export const MOUND_SCALE = liftScale(MOUND.lift);

/** The bottle cap where Seven lands: at his place (`SPOTS.mound` in the view), on the top. */
export const CAP = {
  x: SPOTS.mound.x / MOUND_SCALE,
  y: SPOTS.mound.y / MOUND_SCALE,
  radius: 44,
};

/**
 * The two kinds of mound (the user's wish, 2026-12-09: a workshop in the tunnels and one just before the queen):
 * - "tunnels": the entrance of her workshop is a hole in the top, with a ladder in it.
 * - "brood": in the brood chambers, the earth is warmer and redder, and her workshop is an empty pupa case that lies
 *   on the top, cut open at its end, with a curtain of silk in its opening (`mound-view.ts`).
 */
export const MOUND_KINDS = ["tunnels", "brood"] as const;
export type MoundKind = (typeof MOUND_KINDS)[number];

/** The color over the pictures of each kind: the brood chambers have a warm, red light. */
const TINT: Record<MoundKind, string | null> = {
  tunnels: null,
  brood: "rgba(160, 60, 34, 0.17)",
};

/** The entrance of her workshop into the mound, behind her: a dark hole with a warm light in it. */
const DOOR = { x: 72, y: 22, wide: 36, high: 30 };

/**
 * The empty pupa case of the workshop in the brood chambers: the middle of its open end (behind her, where the
 * entrance of the tunnels is), the direction to its closed end (radians), its length and its largest radius.
 */
export const PUPA = { x: 74, y: 26, turn: 0.3, length: 120, radius: 30 };

/**
 * The warm light out of the entrance, which falls on the figures on the top: its place from the sister (over the
 * entrance, in the height of the figures), its color, its strength and how far it reaches.
 */
export const WARMTH = {
  x: DOOR.x * MOUND_SCALE,
  y: DOOR.y * MOUND_SCALE,
  height: 70,
  color: "#ffb45a",
  strength: 6,
  reach: 320,
};

/** The warm light of each kind: the light out of the pupa case in the brood chambers is redder. */
export const WARMTHS: Record<MoundKind, typeof WARMTH> = {
  tunnels: WARMTH,
  brood: { ...WARMTH, color: "#ff8a5a" },
};

/** The lantern: a glass bead with a glowworm in it. The view adds its flickering light there. */
export const LANTERN = { x: -42, y: 82, radius: 12 };

/** The sign of the workshop: a 3D model (`mound-view.ts`), stuck in a heap of earth at this place. */
export const MOUND_SIGN = { x: 58, y: 108 };
const THIMBLE = { x: 96, y: -92 };
const PINS = [
  { from: { x: -128, y: 52 }, to: { x: -62, y: 24 }, head: hsl(352, 70, 52) },
  { from: { x: -120, y: 72 }, to: { x: -52, y: 66 }, head: hsl(48, 80, 56) },
];

const FULL = 2 * Math.PI;

/** The earth of the mound: a little lighter and warmer than the floor of the tunnels. */
const EARTH: Tone = { hue: 27, saturation: 25, lightness: 20 };

/**
 * How far the edge of the mound is from its middle in the direction `angle`, as a part of its radius: not a perfect
 * circle (the user's wish for the hill of the queen). The shape and the picture of its top use the same edge.
 */
export function edgeOf(angle: number): number {
  return 1 + 0.07 * Math.sin(3 * angle + 0.6) + 0.04 * Math.sin(5 * angle + 2.1);
}

/** The picture of the top reaches this far from its middle, in field units: a little more than its edge. */
export const TOP_REACH = MOUND.radius * 1.15;

/** A place on the top (y up, from the sister) in the picture of the top (y down, from its middle). */
function onTop(point: Point): Point {
  return { x: point.x - MOUND.top.x, y: -(point.y - MOUND.top.y) };
}

/**
 * Paints the top of the mound: trodden earth, lit at its top left, with a darker edge, crumbs, the entrance of the
 * workshop, the bottle cap, the lantern, the sign, pins and a thimble. `context` has its origin at the middle of the
 * top, in field units, y down.
 */
export function paintTop(context: CanvasRenderingContext2D, kind: MoundKind): void {
  const random = cosmeticRandom(9157);
  const edge = () => {
    const corners = 72;
    for (let index = 0; index <= corners; index++) {
      const angle = (FULL * index) / corners;
      // The picture has y down: the angle of the shape (y up) goes the other way.
      const point = away({ x: 0, y: 0 }, -angle, MOUND.radius * edgeOf(angle));
      if (index === 0) context.moveTo(point.x, point.y);
      else context.lineTo(point.x, point.y);
    }
  };
  fill(context, toneColor(EARTH, 4), () => {
    traceOval(context, { x: 0, y: 0 }, TOP_REACH, TOP_REACH, 0, 0);
  });
  fill(
    context,
    glow(context, { x: -60, y: -60 }, 0, MOUND.radius * 1.6, [
      toneColor(EARTH, 16),
      toneColor(EARTH, 8),
      toneColor(EARTH, 0),
    ]),
    edge,
  );
  paintPatches(context, random);
  paintPath(context, random);
  // The edge of the top bends down into the slopes: a little darker, with crumbs that lie on it.
  context.filter = "blur(6px)";
  stroke(context, toneColor(EARTH, -6, 0.6), 16, edge);
  context.filter = "none";
  paintCrumbs(context, random, { x: 0, y: 0 }, MOUND.radius * 0.95, 420, [0.8, 2.4]);
  paintPebbles(context, random);
  switch (kind) {
    case "tunnels":
      paintDoor(context, random);
      break;
    case "brood":
      paintPupaBed(context);
      break;
  }
  paintCap(context, onTop(CAP));
  for (const pin of PINS) paintPin(context, onTop(pin.from), onTop(pin.to), pin.head);
  paintThimble(context, onTop(THIMBLE));
  paintLantern(context, onTop(LANTERN));
  tint(context, kind, TOP_REACH);
}

/** Paints the earth of the slopes, for the whole way around the mound (x) from its foot (bottom) to its top (top). */
export function paintSlope(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  kind: MoundKind,
): void {
  const random = cosmeticRandom(9158);
  const slope = context.createLinearGradient(0, height, 0, 0);
  slope.addColorStop(0, toneColor(EARTH, -6));
  slope.addColorStop(1, toneColor(EARTH, 10));
  context.fillStyle = slope;
  context.fillRect(0, 0, width, height);
  // Layers of earth: soft bands across the slope.
  for (let band = 0; band < 7; band++) {
    const y = between(random, 0.1, 0.9) * height;
    context.filter = "blur(3px)";
    stroke(context, toneColor(EARTH, between(random, -8, 8), 0.5), between(random, 3, 8), () => {
      traceLine(
        context,
        Array.from({ length: 13 }, (_, step) => ({
          x: (width * step) / 12,
          y: y + 6 * Math.sin(step * 1.7 + band),
        })),
        0,
      );
    });
  }
  context.filter = "none";
  // Pebbles and crumbs in the earth.
  for (let index = 0; index < 240; index++) {
    const at = { x: random() * width, y: random() * height };
    const size = between(random, 1, 4);
    fill(context, hsl(24, 30, 6, 0.5), () => {
      traceOval(context, { x: at.x + size * 0.4, y: at.y + size * 0.5 }, size, size * 0.8, 0, 0);
    });
    fill(context, toneColor(EARTH, between(random, 6, 20)), () => {
      traceOval(context, at, size, size * 0.8, 0, 0);
    });
  }
  const color = TINT[kind];
  if (color !== null) {
    context.globalCompositeOperation = "source-atop";
    context.fillStyle = color;
    context.fillRect(0, 0, width, height);
    context.globalCompositeOperation = "source-over";
  }
}

/**
 * The shade of the mound on the floor, at its foot: soft, larger at its bottom right (the light comes from the top
 * left), with crumbs that rolled down. `context` has its origin at the middle of the foot, in field units, y down.
 */
export function paintFoot(context: CanvasRenderingContext2D): void {
  const random = cosmeticRandom(9159);
  context.filter = "blur(22px)";
  fill(context, hsl(20, 30, 3, 0.7), () => {
    traceOval(context, { x: 40, y: 46 }, MOUND.foot * 1.08, MOUND.foot * 1.02, 0, 0);
  });
  context.filter = "none";
  paintCrumbs(
    context,
    random,
    { x: 0, y: 0 },
    MOUND.foot * 1.25,
    220,
    [0.8, 2.4],
    MOUND.foot * 0.9,
  );
}

/**
 * Soft patches of lighter and darker earth: the top is dug and trodden, not smooth (the user found it much too smooth,
 * 2026-12-09).
 */
function paintPatches(context: CanvasRenderingContext2D, random: () => number): void {
  context.filter = "blur(6px)";
  for (let index = 0; index < 34; index++) {
    const at = away({ x: 0, y: 0 }, random() * FULL, MOUND.radius * 0.9 * Math.sqrt(random()));
    const lighter = between(random, -10, 12);
    fill(context, toneColor(EARTH, 6 + lighter, 0.35), () => {
      traceBlob(context, blob(random, at, between(random, 10, 30), 0.35, 7), 0);
    });
  }
  // Fine grain: short strokes of a brush.
  context.filter = "none";
  for (let index = 0; index < 500; index++) {
    const at = away({ x: 0, y: 0 }, random() * FULL, MOUND.radius * 0.97 * Math.sqrt(random()));
    const angle = random() * Math.PI;
    const length = between(random, 2, 6);
    stroke(context, toneColor(EARTH, between(random, -6, 18), 0.35), 1, () => {
      traceLine(
        context,
        [
          { x: at.x - Math.cos(angle) * length, y: at.y - Math.sin(angle) * length },
          { x: at.x + Math.cos(angle) * length, y: at.y + Math.sin(angle) * length },
        ],
        0,
      );
    });
  }
}

/** A trodden path from the entrance to the bottle cap: lighter and smoother earth where she walks. */
function paintPath(context: CanvasRenderingContext2D, random: () => number): void {
  const from = onTop(DOOR);
  const to = onTop(CAP);
  const points = Array.from({ length: 7 }, (_, step) => {
    const part = step / 6;
    return {
      x: from.x + (to.x - from.x) * part + between(random, -6, 6),
      y: from.y + (to.y - from.y) * part + 10 * Math.sin(part * Math.PI) + between(random, -6, 6),
    };
  });
  context.filter = "blur(7px)";
  stroke(context, toneColor(EARTH, 14, 0.45), 30, () => {
    traceLine(context, points, 0);
  });
  context.filter = "none";
}

/** Small stones on the top, each lit at its top left, with a shade at its bottom right. */
function paintPebbles(context: CanvasRenderingContext2D, random: () => number): void {
  for (let index = 0; index < 16; index++) {
    const at = away({ x: 0, y: 0 }, random() * FULL, MOUND.radius * (0.35 + 0.6 * random()));
    const size = between(random, 3, 7);
    const outline = blob(random, at, size, 0.25, 6);
    fill(context, hsl(20, 30, 4, 0.5), () => {
      traceBlob(
        context,
        outline.map((point) => ({ x: point.x + 2, y: point.y + 2.5 })),
        0,
      );
    });
    fill(
      context,
      glow(context, { x: at.x - size * 0.4, y: at.y - size * 0.4 }, 0, size * 1.6, [
        hsl(30, 10, between(random, 52, 66)),
        hsl(28, 12, 30),
      ]),
      () => {
        traceBlob(context, outline, 0);
      },
    );
  }
}

/**
 * Lays the color of the kind over all that is painted in a square of `reach` around the origin: the brood chambers
 * have a warm, red light. Only where paint is: the see-through parts stay see-through.
 */
function tint(context: CanvasRenderingContext2D, kind: MoundKind, reach: number): void {
  const color = TINT[kind];
  if (color === null) return;
  context.globalCompositeOperation = "source-atop";
  context.fillStyle = color;
  context.fillRect(-reach, -reach, 2 * reach, 2 * reach);
  context.globalCompositeOperation = "source-over";
}

/**
 * Where the pupa case lies (`PUPA`, a 3D model in `mound-view.ts`): a soft shade under it, and threads of silk that
 * hold it to the earth.
 */
function paintPupaBed(context: CanvasRenderingContext2D): void {
  const open = onTop(PUPA);
  // The picture has y down: the direction of the case goes the other way.
  const middle = away(open, -PUPA.turn, PUPA.length / 2);
  context.filter = "blur(9px)";
  fill(context, hsl(20, 30, 3, 0.65), () => {
    traceOval(
      context,
      { x: middle.x + 10, y: middle.y + 12 },
      PUPA.length * 0.55,
      PUPA.radius * 1.15,
      -PUPA.turn,
      0,
    );
  });
  context.filter = "none";
  for (const side of [-1, 1]) {
    for (const part of [0.25, 0.55, 0.85]) {
      const at = away(open, -PUPA.turn, PUPA.length * part);
      const out = away(at, -PUPA.turn + (side * Math.PI) / 2, PUPA.radius * 1.5);
      stroke(context, hsl(40, 30, 88, 0.45), 0.9, () => {
        traceLine(
          context,
          [away(at, -PUPA.turn + (side * Math.PI) / 2, PUPA.radius * 0.8), out],
          0,
        );
      });
    }
  }
}

/**
 * The entrance of her workshop into the mound, from above: a hole with a raised rim of dug-out earth (lit at its top
 * left, dark at its bottom right), dark inside, its upper inner wall in shade and its lower inner wall in the warm
 * light that comes up from the workshop under it. The top of a small wooden ladder leans out of it: it is a way down.
 * (The first version had its brightest light in the middle: the user saw a lump, not a hole, 2026-12-09.)
 */
function paintDoor(context: CanvasRenderingContext2D, random: () => number): void {
  const center = onTop(DOOR);
  const { wide, high } = DOOR;
  // Not a perfect oval: an uneven hole.
  const outline = blob(random, { x: 0, y: 0 }, 1, 0.12, 11).map((point) => ({
    x: center.x + point.x * wide,
    y: center.y + point.y * high,
  }));
  const hole = () => {
    traceBlob(context, outline, 0);
  };
  // The bank of dug-out earth around it: a soft shade at its bottom right, then clods and crumbs on it.
  context.filter = "blur(5px)";
  fill(context, hsl(20, 30, 4, 0.45), () => {
    traceOval(context, { x: center.x + 5, y: center.y + 6 }, wide + 16, high + 16, 0, 0);
  });
  fill(context, toneColor(EARTH, 14, 0.8), () => {
    traceOval(context, { x: center.x - 2, y: center.y - 2 }, wide + 12, high + 12, 0, 0);
  });
  context.filter = "none";
  for (let index = 0; index < 16; index++) {
    const angle = (FULL * index) / 16 + between(random, -0.15, 0.15);
    const at = away(center, angle, 0);
    const reach = {
      x: Math.cos(angle) * (wide + between(random, 4, 11)),
      y: Math.sin(angle) * (high + between(random, 4, 11)),
    };
    const spot = { x: at.x + reach.x, y: at.y + reach.y };
    const size = between(random, 4, 8);
    const clod = blob(random, spot, size, 0.3, 6);
    // The light from the top left: the clods there are lit, the clods at the bottom right in shade.
    const light = -Math.cos(angle + Math.PI / 4);
    fill(context, hsl(20, 30, 4, 0.45), () => {
      traceBlob(
        context,
        clod.map((point) => ({ x: point.x + 2, y: point.y + 2.5 })),
        0,
      );
    });
    fill(
      context,
      glow(context, { x: spot.x - size * 0.4, y: spot.y - size * 0.4 }, 0, size * 1.6, [
        toneColor(EARTH, 22 + 10 * light),
        toneColor(EARTH, 6 + 6 * light),
      ]),
      () => {
        traceBlob(context, clod, 0);
      },
    );
  }
  paintCrumbs(context, random, center, wide + 22, 90, [0.8, 2.2], wide + 2);
  // The hole: dark, with the warm light of the workshop on its lower inner wall.
  context.save();
  context.beginPath();
  hole();
  context.clip();
  fill(context, hsl(22, 34, 5), hole);
  fill(
    context,
    glow(context, { x: center.x + wide * 0.25, y: center.y + high * 0.55 }, 0, wide * 1.1, [
      hsl(36, 92, 62, 0.95),
      hsl(30, 80, 40, 0.55),
      hsl(24, 60, 12, 0),
    ]),
    hole,
  );
  // Roots and stones in its wall, and the shade of the rim on its upper inner wall.
  for (let index = 0; index < 5; index++) {
    const angle = between(random, 0, FULL);
    const from = { x: center.x + Math.cos(angle) * wide, y: center.y + Math.sin(angle) * high };
    const to = {
      x: from.x - Math.cos(angle) * between(random, 6, 14),
      y: from.y - Math.sin(angle) * between(random, 6, 14),
    };
    stroke(context, hsl(26, 30, 18, 0.8), 1.6, () => {
      traceLine(context, [from, to], 0);
    });
  }
  context.filter = "blur(4px)";
  fill(context, hsl(20, 40, 2, 0.85), () => {
    traceOval(
      context,
      { x: center.x - wide * 0.25, y: center.y - high * 0.55 },
      wide * 0.95,
      high * 0.6,
      0,
      0,
    );
  });
  context.filter = "none";
  context.restore();
  // The rim of the hole is ragged: crumbs fall over its edge.
  stroke(context, toneColor(EARTH, -2, 0.5), 2, hole);
  paintLadder(context, center, random);
  // A little of the warm light falls out over the earth in front of it, to her.
  fill(
    context,
    glow(context, { x: center.x - wide, y: center.y + 10 }, 0, 90, [
      hsl(38, 80, 60, 0.18),
      hsl(34, 70, 50, 0),
    ]),
    () => {
      traceOval(context, { x: center.x - wide, y: center.y + 10 }, 90, 90, 0, 0);
    },
  );
}

/**
 * The top of a small ladder that leans out of the hole: two crooked twigs as rails and three short twigs as rungs,
 * tied with silk (she is a spider), with their shade.
 */
function paintLadder(context: CanvasRenderingContext2D, center: Point, random: () => number): void {
  // From deep in the hole up over its rim, to the top left.
  const foot = { x: center.x + 6, y: center.y + 4 };
  const top = { x: center.x - DOOR.wide * 0.55, y: center.y - DOOR.high * 1.05 };
  const along = { x: top.x - foot.x, y: top.y - foot.y };
  const length = Math.hypot(along.x, along.y);
  const side = { x: (-along.y / length) * 7, y: (along.x / length) * 7 };
  const crooked = (from: Point, to: Point): Point[] =>
    Array.from({ length: 5 }, (_, step) => {
      const part = step / 4;
      const bend = step === 0 || step === 4 ? 0 : between(random, -1.4, 1.4);
      return {
        x: from.x + (to.x - from.x) * part + side.x * 0.15 * bend,
        y: from.y + (to.y - from.y) * part + side.y * 0.15 * bend,
      };
    });
  const rails = ([1, -1] as const).map((sign) =>
    crooked(
      { x: foot.x + sign * side.x, y: foot.y + sign * side.y },
      {
        x: top.x + sign * side.x * 1.1 + between(random, -1, 1),
        y: top.y + sign * side.y * 1.1 + between(random, -1, 1),
      },
    ),
  );
  const rungs = [0.35, 0.62, 0.88].map((part) => {
    const at = { x: foot.x + along.x * part, y: foot.y + along.y * part };
    const tilt = between(random, -0.15, 0.15);
    return crooked(
      { x: at.x - side.x * (1.3 + tilt), y: at.y - side.y * (1.3 - tilt) },
      { x: at.x + side.x * (1.3 - tilt), y: at.y + side.y * (1.3 + tilt) },
    );
  });
  for (const twig of [...rails, ...rungs]) {
    stroke(context, hsl(20, 30, 3, 0.45), 3.6, () => {
      traceLine(context, twig, 4.5);
    });
  }
  for (const twig of rungs) {
    stroke(context, hsl(28, 36, 30), 2.6, () => {
      traceLine(context, twig, 0);
    });
  }
  for (const twig of rails) {
    stroke(context, hsl(26, 34, 26), 3.4, () => {
      traceLine(context, twig, 0);
    });
    stroke(context, hsl(32, 40, 50, 0.6), 1.1, () => {
      traceLine(
        context,
        twig.map((point) => ({ x: point.x - 0.8, y: point.y - 0.8 })),
        0,
      );
    });
  }
  // The knots of silk where a rung meets a rail.
  fill(context, hsl(40, 30, 92, 0.85), () => {
    for (const twig of rungs) {
      for (const end of [twig[0], twig.at(-1)]) {
        if (end !== undefined) traceOval(context, end, 1.8, 1.8, 0, 0);
      }
    }
  });
}

/**
 * The bottle cap, from above: the place where Seven lands. A teal top with a cream ring, a rim of crimps around it,
 * and the mark of the first workshop on it (a light ring of dashes and a dot).
 */
function paintCap(context: CanvasRenderingContext2D, center: Point): void {
  const { radius } = CAP;
  context.filter = "blur(4px)";
  fill(context, hsl(20, 30, 3, 0.6), () => {
    traceOval(context, { x: center.x + 6, y: center.y + 7 }, radius * 1.08, radius * 1.08, 0, 0);
  });
  context.filter = "none";
  const crimps = 21;
  const rim = Array.from({ length: crimps * 2 }, (_, index) =>
    away(center, (FULL * index) / (crimps * 2), index % 2 === 0 ? radius * 1.08 : radius * 0.98),
  );
  fill(
    context,
    glow(context, { x: center.x - radius * 0.4, y: center.y - radius * 0.4 }, 0, radius * 1.8, [
      hsl(200, 8, 82),
      hsl(205, 10, 52),
      hsl(210, 12, 28),
    ]),
    () => {
      traceLine(context, rim, 0, true);
    },
  );
  fill(
    context,
    glow(context, { x: center.x - radius * 0.3, y: center.y - radius * 0.3 }, 0, radius * 1.2, [
      hsl(176, 62, 46),
      hsl(178, 70, 30),
    ]),
    () => {
      traceOval(context, center, radius * 0.86, radius * 0.86, 0, 0);
    },
  );
  stroke(context, hsl(44, 60, 86, 0.9), 3, () => {
    traceOval(context, center, radius * 0.72, radius * 0.72, 0, 0);
  });
  for (let dash = 0; dash < 12; dash++) {
    const from = (dash / 12) * FULL;
    stroke(context, hsl(44, 70, 92, 0.95), 3, () => {
      context.arc(center.x, center.y, radius * 0.5, from, from + Math.PI * 0.11);
    });
  }
  fill(context, hsl(44, 70, 92, 0.95), () => {
    traceOval(context, center, 4.5, 4.5, 0, 0);
  });
  stroke(context, hsl(0, 0, 100, 0.5), 2.5, () => {
    context.arc(center.x, center.y, radius * 0.95, 1.1 * Math.PI, 1.4 * Math.PI);
  });
}

/** A pin: a long silver line with a round head, and its thin shade. */
function paintPin(context: CanvasRenderingContext2D, from: Point, to: Point, head: string): void {
  stroke(context, hsl(20, 30, 3, 0.5), 2.5, () => {
    traceLine(context, [from, to], 3);
  });
  stroke(context, hsl(210, 10, 78), 1.8, () => {
    traceLine(context, [from, to], 0);
  });
  fill(
    context,
    glow(context, { x: from.x - 1.5, y: from.y - 1.5 }, 0, 7, [hsl(0, 0, 100), head]),
    () => {
      traceOval(context, from, 5, 5, 0, 0);
    },
  );
}

/** A thimble from above: a grey circle with small pits. */
function paintThimble(context: CanvasRenderingContext2D, center: Point): void {
  context.filter = "blur(3px)";
  fill(context, hsl(20, 30, 3, 0.5), () => {
    traceOval(context, { x: center.x + 4, y: center.y + 5 }, 16, 16, 0, 0);
  });
  context.filter = "none";
  fill(
    context,
    glow(context, { x: center.x - 5, y: center.y - 5 }, 0, 21, [hsl(40, 10, 88), hsl(35, 8, 48)]),
    () => {
      traceOval(context, center, 14, 14, 0, 0);
    },
  );
  fill(context, hsl(30, 8, 30, 0.55), () => {
    for (let ring = 1; ring <= 2; ring++) {
      for (let pit = 0; pit < 6 * ring; pit++) {
        traceOval(context, away(center, (FULL * pit) / (6 * ring), ring * 4.6), 1.1, 1.1, 0, 0);
      }
    }
  });
}

/** The lantern: a clear glass bead with a glowworm in it, which glows green-yellow. */
function paintLantern(context: CanvasRenderingContext2D, center: Point): void {
  const { radius } = LANTERN;
  fill(context, hsl(20, 30, 3, 0.45), () => {
    traceOval(context, { x: center.x + 4, y: center.y + 5 }, radius, radius, 0, 0);
  });
  fill(
    context,
    glow(context, center, 0, radius, [
      hsl(70, 90, 80),
      hsl(80, 70, 50, 0.7),
      hsl(190, 30, 60, 0.35),
    ]),
    () => {
      traceOval(context, center, radius, radius, 0, 0);
    },
  );
  stroke(context, hsl(64, 100, 88), 2.5, () => {
    context.arc(center.x, center.y + 2, 4, 1.1 * Math.PI, 2 * Math.PI);
  });
  stroke(context, hsl(0, 0, 100, 0.7), 1.8, () => {
    context.arc(center.x, center.y, radius * 0.78, 1.15 * Math.PI, 1.45 * Math.PI);
  });
}
