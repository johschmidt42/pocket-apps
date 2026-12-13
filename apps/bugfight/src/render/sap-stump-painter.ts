import type { Root } from "./antnest-shapes.ts";
import { oakOnGround, paintFallenLeaf } from "./autumn-painter.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  branch,
  crack,
  sapEdge,
  trunkEdge,
  winding,
  yearRing,
  type SapTongue,
} from "./forest-form-shapes.ts";
import { paintMossOnWood, paintWood, type Context } from "./forest-kit.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  pick,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";

/**
 * The painter of the arena of the stag beetle: the stump of a very old oak, seen from above, as one large picture. The
 * cut disc is nearly as wide as the field, with its year rings, its cracks and a rim of thick bark. At its top,
 * a wide flow of dark amber sap runs over the wood. The stump belongs to the fight, as the pile of the giant leafcutter
 * (`leaf-pile-view.ts`): it comes with the ground in the arrival, and then it stays. The form "sapstump" of the forest
 * (`forest-sapstump-painter.ts`) is the ground around it.
 *
 * The wood is dull and darker than the figures. The sap is a dark red brown amber: never golden, as the pollen is.
 */

/**
 * The picture: `width` and `height` in pixels, and `units`, its width and its height in field units. The middle of the
 * disc is the middle of the picture; put it in the middle of the field. `radius` is the radius of the disc: its rim is
 * just inside the left and the right edge of the field, and the corners of the field show the ground.
 */
export const SAP_STUMP_PICTURE = { width: 2400, height: 2400, units: 1900, radius: 745 };

const { radius: EDGE } = SAP_STUMP_PICTURE;
/** The thickness of the bark, and the radius of the wood in it. */
const BARK_WIDE = 52;
const WOOD_EDGE = EDGE - BARK_WIDE;
/** The heart of the tree: the rings lie around it, not around the middle of the disc. */
const HEART: Point = { x: 70, y: 95 };

const BARK: Tone = { hue: 22, saturation: 20, lightness: 20 };
const WOOD: Tone = { hue: 25, saturation: 25, lightness: 27 };
const MOSS: Tone[] = [
  { hue: 84, saturation: 28, lightness: 19 },
  { hue: 72, saturation: 28, lightness: 22 },
];
const LEAVES: Tone[] = [
  { hue: 16, saturation: 42, lightness: 24 },
  { hue: 22, saturation: 38, lightness: 26 },
];
const SAP: Tone = { hue: 20, saturation: 74, lightness: 20 };
const SHADE = (alpha: number) => hsl(14, 40, 3, alpha);

/** The tongues of the flow of the sap: the middle one is the longest. The top of the field is at y = -450. */
export const SAP_TONGUES: SapTongue[] = [
  { x: -330, half: 62, down: 120 },
  { x: -236, half: 78, down: 250 },
  { x: -120, half: 92, down: 205 },
  { x: 10, half: 118, down: 365 },
  { x: 142, half: 84, down: 240 },
  { x: 232, half: 66, down: 320 },
  { x: 322, half: 64, down: 150 },
];
const SAP_TOP = -570;

/** A point at `far` of the radius of the trunk, in the direction `angle`. */
function atRim(angle: number, far: number): Point {
  return away({ x: 0, y: 0 }, angle, far * trunkEdge(angle));
}

/** Paints the whole stump into a canvas of `SAP_STUMP_PICTURE`. The ground around it stays clear. */
export function paintSapStump(context: Context): void {
  const { width, units } = SAP_STUMP_PICTURE;
  const random = cosmeticRandom(9701);
  context.save();
  context.scale(width / units, width / units);
  context.translate(units / 2, units / 2);
  paintShadow(context);
  paintRootFlares(context, random);
  paintBarkRim(context, random);
  paintDisc(context, random);
  paintCracks(context, random);
  paintOnTheWood(context, random);
  paintSap(context, random);
  context.restore();
}

/** The soft shade of the stump on the floor, to the bottom right. */
function paintShadow(context: Context): void {
  const at = { x: 34, y: 46 };
  fill(
    context,
    glow(context, at, 0, EDGE * 1.16, [
      SHADE(0.8),
      SHADE(0.8),
      SHADE(0.8),
      SHADE(0.8),
      SHADE(0.75),
      SHADE(0),
    ]),
    () => {
      traceOval(context, at, EDGE * 1.16, EDGE * 1.16, 0, 0);
    },
  );
}

/** The roots that run out from the stump into the floor: wide at the stump, then they bend, fork and go under. */
function paintRootFlares(context: Context, random: () => number): void {
  const count = 9;
  const flares: Root[] = [];
  for (let index = 0; index < count; index++) {
    const angle = ((index + between(random, 0.2, 0.8)) / count) * FULL;
    const start = atRim(angle, EDGE - 60);
    const lean = angle + between(random, -0.35, 0.35);
    const points = winding(random, start, lean, between(random, 230, 290), 4, 0.5);
    const thick = between(random, 150, 250);
    for (const side of [-1, 1]) {
      const fork = winding(
        random,
        points[1] ?? start,
        lean + side * between(random, 0.5, 0.9),
        150,
        3,
        0.5,
      );
      flares.push(branch(random, fork, thick * 0.4, 5, 0.3));
    }
    flares.push(branch(random, points, thick, 10, 0.25));
  }
  for (const one of flares) {
    paintWood(context, random, one, BARK, 9);
    paintMossOnWood(context, random, one, MOSS, 3);
  }
}

/** The plates of the bark around the trunk: their angles, their widths, and how far out each one stands. */
type Plate = { from: number; to: number; out: number; furrow: number };

function barkPlates(random: () => number, rough: number): Plate[] {
  const plates: Plate[] = [];
  let angle = 0;
  while (angle < FULL - 0.02) {
    const to = Math.min(angle + between(random, 0.018, 0.07), FULL);
    plates.push({
      from: angle,
      to,
      out: 1 + between(random, -rough, rough),
      furrow: between(random, 0.2, 0.85),
    });
    angle = to;
  }
  return plates;
}

/**
 * The thick bark around the wood. Below is its rough flank, dark and with long ridges. On it lies the cut band of the
 * bark: deep furrows of different depths go into it from the outside, and its thin layers run around the trunk.
 */
function paintBarkRim(context: Context, random: () => number): void {
  for (const { edge, inner, rough, lift } of [
    { edge: EDGE + 26, inner: EDGE - 30, rough: 0.014, lift: -7 },
    { edge: EDGE, inner: WOOD_EDGE, rough: 0.009, lift: 1 },
  ]) {
    const plates = barkPlates(random, rough);
    const outline = plates.flatMap(({ from, to, out, furrow }) => {
      const at = (part: number, far: number) => atRim(from + (to - from) * part, far);
      const deep = edge - (edge - inner) * furrow;
      return [
        at(0, deep),
        at(0.1, edge * out - 9),
        at(0.3, edge * out),
        at(0.55, edge * out - between(random, 0, 6)),
        at(0.8, edge * out),
        at(0.93, edge * out - 10),
      ];
    });
    const ring = () => {
      traceLine(context, outline, 0, true);
    };
    fill(context, SHADE(0.6), () => {
      traceLine(
        context,
        outline.map((point) => ({ x: point.x + 7, y: point.y + 10 })),
        0,
        true,
      );
    });
    const light = context.createLinearGradient(-EDGE * 0.7, -EDGE * 0.7, EDGE * 0.7, EDGE * 0.7);
    light.addColorStop(0, toneColor(BARK, lift + 8));
    light.addColorStop(0.5, toneColor(BARK, lift));
    light.addColorStop(1, toneColor(BARK, lift - 7));
    fill(context, light, ring);
    context.save();
    context.beginPath();
    ring();
    context.clip();
    // The layers: many short lines around the trunk, at different depths.
    for (const [tone, alpha] of [
      [-10, 0.6],
      [12, 0.28],
    ] as const) {
      stroke(context, toneColor(BARK, lift + tone, alpha), 2, () => {
        for (let layer = 0; layer < 330; layer++) {
          const from = random() * FULL;
          const far = between(random, inner, edge + 4);
          const long = between(random, 0.015, 0.06);
          const line = [0, 0.33, 0.66, 1].map((part) =>
            atRim(from + long * part, far + between(random, -2.5, 2.5)),
          );
          traceLine(context, line, 0);
        }
      });
    }
    // The furrows are dark; the ridge next to each one catches the light.
    stroke(context, SHADE(0.6), 3.4, () => {
      for (const { from, furrow } of plates) {
        const deep = edge - (edge - inner) * furrow;
        traceLine(
          context,
          [atRim(from, edge + 6), atRim(from + between(random, -0.006, 0.006), deep - 8)],
          0,
        );
      }
    });
    stroke(context, toneColor(BARK, lift + 15, 0.35), 2, () => {
      for (const { from, to, furrow } of plates) {
        const deep = edge - (edge - inner) * furrow;
        const turn = from + (to - from) * 0.12;
        traceLine(context, [atRim(turn, edge - 8), atRim(turn, deep)], 0);
      }
    });
    context.restore();
  }
  // Moss in the furrows, mostly at the bottom left.
  for (let patch = 0; patch < 34; patch++) {
    const angle =
      between(random, 0.35, 1.25) * Math.PI + (patch % 4 === 0 ? between(random, 0, 3) : 0);
    const at = atRim(angle, EDGE - between(random, 2, 38));
    const tone = pick(random, MOSS, BARK);
    const size = between(random, 12, 30);
    fill(context, toneColor(tone, -6, 0.9), () => {
      traceBlob(context, blob(random, at, size, 0.3, 9, 0.6, angle + Math.PI / 2), 0);
    });
    for (const [lift, by] of [
      [2, 0],
      [10, -1.2],
    ] as const) {
      fill(context, toneColor(tone, lift, 0.85), () => {
        for (let dot = 0; dot < size * 2; dot++) {
          const place = away(at, random() * FULL, size * 0.95 * Math.sqrt(random()));
          traceOval(context, { x: place.x + by, y: place.y + by }, 1.8, 1.5, 0, 0);
        }
      });
    }
  }
}

/**
 * A cut disc of wood around (0, 0): the radius of its wood and of the whole trunk with its bark, its heart, its color,
 * and how large its lines are (1: the arena; smaller for a small disc).
 */
export type Disc = { wood: number; edge: number; heart: Point; tone: Tone; scale: number };

/** The year rings of a cut disc and the fine rays from its heart. The heart is a small dark star. */
export function paintYears(context: Context, random: () => number, disc: Disc): void {
  const { wood, edge, heart, tone, scale } = disc;
  // The rays: short fine lines from the heart to the outside.
  stroke(context, toneColor(tone, 12, 0.22), 1.5 * scale, () => {
    for (let ray = 0; ray < 620 * scale; ray++) {
      const angle = random() * FULL;
      const from = wood * Math.sqrt(between(random, 0.01, 0.9));
      const start = away(heart, angle, from);
      const end = away(start, angle, between(random, 18, 64) * scale);
      context.moveTo(start.x, start.y);
      context.lineTo(end.x, end.y);
    }
  });
  // The year rings: thin and wide years. Each ring is dark on its outside and has a pale band on its inside.
  let radius = 9 * scale;
  while (radius < wood - 6 * scale) {
    const ring = yearRing(radius, edge, heart, 40 + Math.round(radius / 7)).map((point) => ({
      x: point.x + between(random, -1.1, 1.1) * scale,
      y: point.y + between(random, -1.1, 1.1) * scale,
    }));
    const strong = random() < 0.22;
    stroke(context, toneColor(tone, 13, 0.24), 3.4 * scale, () => {
      traceBlob(
        context,
        ring.map((point) => ({ x: point.x * 0.994, y: point.y * 0.994 })),
        0,
      );
    });
    stroke(context, toneColor(tone, -17, strong ? 0.8 : 0.5), (strong ? 3.2 : 1.9) * scale, () => {
      traceBlob(context, ring, 0);
    });
    // The outer years are thin: an old tree grows slowly.
    radius += between(random, 9, 22) * (1.15 - (0.5 * radius) / wood) * scale;
  }
  fill(context, SHADE(0.7), () => {
    traceBlob(context, blob(random, heart, 8 * scale, 0.4, 9), 0);
  });
}

/** The cut wood: its colors from the dark heart to the pale outer wood, its year rings, its rays and the saw marks. */
function paintDisc(context: Context, random: () => number): void {
  const edge = yearRing(WOOD_EDGE, EDGE, HEART, 160);
  const trace = () => {
    traceLine(context, edge, 0, true);
  };
  // The shade of the bark in the gap between the bark and the wood.
  stroke(context, SHADE(0.75), 11, trace);
  fill(
    context,
    glow(context, HEART, 0, WOOD_EDGE * 1.16, [
      toneColor(WOOD, -8),
      toneColor(WOOD, -4),
      toneColor(WOOD, -3),
      toneColor(WOOD, -1),
      toneColor(WOOD, 1),
      toneColor(WOOD, 6),
      toneColor(WOOD, 2),
    ]),
    trace,
  );
  context.save();
  context.beginPath();
  trace();
  context.clip();
  // Stains of the weather.
  for (let stain = 0; stain < 34; stain++) {
    const at = away({ x: 0, y: 0 }, random() * FULL, WOOD_EDGE * Math.sqrt(random()));
    const size = between(random, 70, 210);
    const dark = random() < 0.6;
    const color = (alpha: number) => (dark ? hsl(18, 34, 9, alpha) : hsl(24, 28, 46, alpha));
    fill(context, glow(context, at, 0, size, [color(dark ? 0.26 : 0.15), color(0)]), () => {
      traceOval(context, at, size, size, 0, 0);
    });
  }
  // The marks of the saw: fine lines across the whole disc.
  stroke(context, hsl(20, 30, 8, 0.1), 2.2, () => {
    for (let line = -WOOD_EDGE; line < WOOD_EDGE; line += between(random, 9, 26)) {
      context.moveTo(-WOOD_EDGE, line - 170);
      context.quadraticCurveTo(0, line + 30, WOOD_EDGE, line + 130);
    }
  });
  paintYears(context, random, { wood: WOOD_EDGE, edge: EDGE, heart: HEART, tone: WOOD, scale: 1 });
  // The light of the evening from the top left, and the shade at the far side.
  fill(
    context,
    glow(context, { x: -WOOD_EDGE * 0.45, y: -WOOD_EDGE * 0.35 }, 0, WOOD_EDGE * 1.7, [
      hsl(20, 60, 56, 0.16),
      hsl(18, 60, 50, 0.07),
      hsl(16, 50, 8, 0.12),
      hsl(14, 50, 4, 0.5),
    ]),
    trace,
  );
  // The bark stands a little higher than the wood at the top left: its shade falls on the disc.
  stroke(context, SHADE(0.3), 34, () => {
    traceLine(
      context,
      edge.map((point) => ({ x: point.x + 5, y: point.y + 7 })),
      0,
      true,
    );
  });
  context.restore();
}

/** The cracks: from near the heart to the rim, wide and dark at the outside. The light catches their lower lip. */
function paintCracks(context: Context, random: () => number): void {
  context.save();
  context.beginPath();
  traceLine(context, yearRing(WOOD_EDGE, EDGE, HEART, 160), 0, true);
  context.clip();
  for (const [angle, from, wide] of [
    [0.32, 60, 34],
    [1.28, 130, 18],
    [2.2, 40, 27],
    [3.32, 190, 16],
    [4.05, 330, 12],
    [5.55, 90, 22],
  ] as const) {
    const start = away(HEART, angle, from);
    // To the rim of the wood, from the heart that is not in the middle.
    const reach = WOOD_EDGE - from - 80 * Math.cos(angle - Math.atan2(HEART.y, HEART.x)) + 50;
    const outline = crack(random, start, angle, reach, wide);
    const moved = (by: number) => () => {
      traceLine(
        context,
        outline.map((point) => ({ x: point.x + by, y: point.y + by })),
        0,
        true,
      );
    };
    fill(context, toneColor(WOOD, 18, 0.5), moved(2.2));
    fill(context, hsl(16, 44, 5, 0.95), moved(0));
    // Small cracks next to it, along the same fibers.
    stroke(context, hsl(16, 44, 6, 0.6), 1.8, () => {
      for (let side = 0; side < 6; side++) {
        const turn = angle + (side % 2 === 0 ? -1 : 1) * between(random, 0.06, 0.2);
        const at = away(start, turn, reach * between(random, 0.3, 0.8));
        traceLine(context, winding(random, at, angle, between(random, 40, 110), 4, 0.3), 0);
      }
    });
  }
  context.restore();
}

/** What lies on the wood: holes of beetle larvae with their dust, chips of the saw, and some oak leaves. */
function paintOnTheWood(context: Context, random: () => number): void {
  for (let group = 0; group < 7; group++) {
    const middle = away({ x: 0, y: 0 }, group * 2.1 + random(), between(random, 260, 600));
    if (middle.y < -120) continue;
    fill(context, toneColor(WOOD, 15, 0.45), () => {
      for (let grain = 0; grain < 70; grain++) {
        const at = away(middle, random() * FULL, 46 * random());
        traceOval(context, at, 1.6, 1.3, 0, 0);
      }
    });
    for (let hole = 0; hole < 4; hole++) {
      const at = away(middle, random() * FULL, between(random, 6, 40));
      const size = between(random, 3.5, 7);
      fill(context, toneColor(WOOD, 16, 0.6), () => {
        traceOval(context, { x: at.x + 1.2, y: at.y + 1.4 }, size, size * 0.85, 0.4, 0);
      });
      fill(context, hsl(16, 44, 5), () => {
        traceOval(context, at, size, size * 0.85, 0.4, 0);
      });
    }
  }
  for (let chip = 0; chip < 46; chip++) {
    const at = away({ x: 0, y: 0 }, random() * FULL, between(random, 180, WOOD_EDGE - 30));
    const shape = blob(random, at, between(random, 6, 14), 0.35, 5, 0.45, random() * FULL);
    fill(context, SHADE(0.4), () => {
      traceLine(
        context,
        shape.map((point) => ({ x: point.x + 2.5, y: point.y + 3.5 })),
        0,
        true,
      );
    });
    fill(context, toneColor(WOOD, between(random, 6, 17)), () => {
      traceLine(context, shape, 0, true);
    });
  }
  // The leaf brush draws on a tile: this tile is far larger than the picture, so that nothing comes twice.
  const { units } = SAP_STUMP_PICTURE;
  const sheet = { canvas: context.canvas, context, tile: units * 9 };
  for (const [x, y, size] of [
    [-520, 190, 96],
    [455, 330, 88],
    [-300, 395, 84],
    [585, -130, 92],
    [-60, 560, 90],
    [250, 600, 84],
    [-610, -60, 80],
  ] as const) {
    const shade = oakOnGround(cosmeticRandom(x + 900), { x: x + 6, y: y + 9 }, size);
    fill(context, SHADE(0.45), () => {
      shade.trace(context, 0);
    });
    const leaf = oakOnGround(cosmeticRandom(x + 900), { x, y }, size);
    paintFallenLeaf(sheet, leaf, pick(random, LEAVES, WOOD), 0.4);
  }
}

/** The outline of the sap: from its wound in the bark at the top down to its tongues. */
function sapOutline(grow: number): Point[] {
  const tongues = SAP_TONGUES.map((tongue) => ({
    ...tongue,
    half: tongue.half + grow,
    down: tongue.down + grow,
  }));
  return [
    { x: -270 - grow, y: -735 },
    ...sapEdge(-410 - grow, 400 + grow, SAP_TOP, tongues),
    { x: 260 + grow, y: -735 },
  ];
}

/**
 * The wide flow of the sap: thick, dark and clear as amber. Its edge is round and bright at the side away from
 * the light, because the light goes through it. Below it, the rings of the wood show a little.
 */
function paintSap(context: Context, random: () => number): void {
  const outline = sapOutline(0);
  const trace =
    (by: Point, points = outline) =>
    () => {
      traceBlob(
        context,
        points.map((point) => ({ x: point.x + by.x, y: point.y + by.y })),
        0,
      );
    };
  // The wet wood around the sap, and the shade of its thick edge.
  fill(context, hsl(16, 50, 6, 0.2), trace({ x: 2, y: 4 }, sapOutline(26)));
  fill(context, hsl(16, 50, 6, 0.28), trace({ x: 4, y: 8 }, sapOutline(9)));
  fill(context, SHADE(0.5), trace({ x: 8, y: 12 }));
  const down = context.createLinearGradient(0, -735, 0, -150);
  down.addColorStop(0, toneColor(SAP, -11, 0.98));
  down.addColorStop(0.45, toneColor(SAP, -4, 0.94));
  down.addColorStop(1, toneColor(SAP, 4, 0.86));
  fill(context, down, trace({ x: 0, y: 0 }));
  context.save();
  context.beginPath();
  trace({ x: 0, y: 0 })();
  context.clip();
  // Slow streams in the sap.
  for (const tongue of SAP_TONGUES) {
    const end = SAP_TOP + tongue.down;
    for (let stream = 0; stream < 5; stream++) {
      const x = tongue.x + between(random, -0.7, 0.7) * tongue.half;
      stroke(
        context,
        toneColor(SAP, pick(random, [-9, 8, 5], 4), 0.2),
        between(random, 9, 26),
        () => {
          context.moveTo(x * 0.8, -735);
          context.bezierCurveTo(
            x * 0.85,
            SAP_TOP,
            x,
            SAP_TOP + 40,
            x,
            end - between(random, 10, 70),
          );
        },
      );
    }
    // The light comes out of the round end of a tongue, at its bottom right.
    const lit = { x: tongue.x + tongue.half * 0.22, y: end - tongue.half * 0.1 };
    fill(
      context,
      glow(context, lit, 0, tongue.half * 1.25, [
        hsl(22, 76, 31, 0.6),
        hsl(19, 76, 25, 0.35),
        hsl(18, 76, 22, 0),
      ]),
      () => {
        traceOval(context, lit, tongue.half * 1.25, tongue.half * 1.25, 0, 0);
      },
    );
  }
  // Bubbles of air in the amber.
  for (let bubble = 0; bubble < 46; bubble++) {
    const tongue = pick(random, SAP_TONGUES, { x: 0, half: 50, down: 100 });
    const at = {
      x: tongue.x + between(random, -0.6, 0.6) * tongue.half,
      y: SAP_TOP + between(random, -60, tongue.down - 30),
    };
    const size = between(random, 2.5, 8);
    stroke(context, hsl(22, 60, 46, 0.4), 1.4, () => {
      traceOval(context, at, size, size, 0, 0);
    });
    fill(context, hsl(24, 50, 66, 0.4), () => {
      traceOval(
        context,
        { x: at.x - size * 0.35, y: at.y - size * 0.35 },
        size * 0.25,
        size * 0.25,
        0,
        0,
      );
    });
  }
  // The edge is dark inside its line: the sap is thick there.
  stroke(context, hsl(14, 70, 7, 0.6), 15, trace({ x: 0, y: 0 }));
  stroke(context, hsl(22, 70, 34, 0.5), 3.5, trace({ x: -3, y: -5 }));
  context.restore();
  // The gleam on the thick skin: soft bent strips at the top left of each tongue.
  for (const tongue of SAP_TONGUES) {
    const end = SAP_TOP + tongue.down;
    const x = tongue.x - tongue.half * 0.45;
    for (const [wide, alpha] of [
      [11, 0.12],
      [5.5, 0.26],
    ] as const) {
      stroke(context, hsl(24, 36, 74, alpha), wide, () => {
        const top = end - Math.min(tongue.down * 0.75, tongue.half * 2.2);
        context.moveTo(x + 4, top);
        context.quadraticCurveTo(
          x - 7,
          (top + end) / 2,
          x + tongue.half * 0.12,
          end - tongue.half * 0.6,
        );
      });
    }
  }
}
