import { Color } from "three";
import type { Root } from "./antnest-shapes.ts";
import { longOnGround, paintFallenLeaf } from "./autumn-painter.ts";
import { SILK, webThreads } from "./cave-shapes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { branch, placesApart, thornsOf, toothedLeaf, winding } from "./forest-form-shapes.ts";
import {
  anywhere,
  floorSheet,
  FORM_TILE,
  onTile,
  paintEdgeTwigs,
  paintMist,
  paintPools,
  paintStrokes,
  paintWood,
  scatter,
  thingsSheet,
  type Context,
} from "./forest-kit.ts";
import { FLOOR_SPEED } from "./forest-painter.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  fill,
  FULL,
  glow,
  soften,
  softGround,
  stroke,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import { away, between, hsl, pick, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "thicket" of the forest: the thicket of the spiders at dusk, seen from above. All is blue
 * green and dark. Brambles arch in from the two sides, with thorns, toothed leaves and dark berries. Only some thin
 * canes cross the middle. Large orb webs with drops of dew hang between the canes at the sides. On old twigs, small
 * fungi glow with a weak teal light.
 */

const LITTER: Tone[] = [
  { hue: 200, saturation: 30, lightness: 7 },
  { hue: 194, saturation: 26, lightness: 11 },
  { hue: 186, saturation: 24, lightness: 15 },
  { hue: 176, saturation: 22, lightness: 20 },
];
const FLOOR: Tone = { hue: 194, saturation: 27, lightness: 11 };
/** The canes of the brambles: a dull brown that the dusk makes gray. */
const CANE: Tone = { hue: 18, saturation: 22, lightness: 25 };
const OLD_CANE: Tone = { hue: 200, saturation: 8, lightness: 24 };
/** The leaves of the brambles, and dry leaves on the floor. */
const LEAVES: Tone[] = [
  { hue: 164, saturation: 30, lightness: 22 },
  { hue: 172, saturation: 30, lightness: 19 },
  { hue: 154, saturation: 28, lightness: 25 },
];
const DRY: Tone[] = [
  { hue: 24, saturation: 18, lightness: 20 },
  { hue: 200, saturation: 12, lightness: 22 },
  { hue: 30, saturation: 16, lightness: 25 },
];
const BERRIES: Tone = { hue: 232, saturation: 30, lightness: 17 };
/** The weak light of the fungi. */
const GLOW: Tone = { hue: 172, saturation: 60, lightness: 50 };

const CANE_SEED = 9511;
const WEB_SEED = 9539;

/** A cane of a bramble: its line, and how large its leaves are (0: it has none). */
type Cane = { line: Root; leaves: number };

/**
 * The canes of the tile. The thick ones come in from the sides, by turns left and right, and end before the middle. Some
 * thin ones cross the whole floor.
 */
function canes(random: () => number): Cane[] {
  const list: Cane[] = [];
  const count = 18;
  for (let index = 0; index < count; index++) {
    const right = index % 2 === 1;
    const start = {
      x: right ? WIDTH + 70 : -70,
      y: ((index + between(random, 0.1, 0.9)) * FORM_TILE) / count,
    };
    const angle = (right ? Math.PI : 0) + between(random, -0.85, 0.85);
    const points = winding(random, start, angle, between(random, 420, 720), 4, 0.5);
    list.push({ line: branch(random, points, between(random, 17, 28), 5, 0.12), leaves: 1 });
  }
  for (const [y, angle, right] of [
    [2700, -0.3, false],
    [1900, 0.28, true],
    [1180, 0.2, false],
    [330, -0.34, true],
  ] as const) {
    const start = { x: right ? WIDTH + 60 : -60, y };
    const points = winding(random, start, (right ? Math.PI : 0) + angle, 1850, 7, 0.24);
    list.push({ line: branch(random, points, 13, 6, 0.1), leaves: 0.62 });
  }
  return list;
}

/** Paints one leaflet of a bramble: its toothed outline, light at one half, and its sunken veins. */
function paintLeaflet(
  context: Context,
  random: () => number,
  base: Point,
  angle: number,
  length: number,
  tone: Tone,
): void {
  const outline = toothedLeaf(base, angle, length, length * between(random, 0.62, 0.74), 7);
  fill(context, hsl(205, 40, 3, 0.45), () => {
    traceLine(
      context,
      outline.map((point) => ({ x: point.x + 5, y: point.y + 8 })),
      0,
      true,
    );
  });
  const middle = away(base, angle, length * 0.45);
  fill(
    context,
    glow(context, { x: middle.x - length * 0.2, y: middle.y - length * 0.25 }, 0, length * 0.8, [
      toneColor(tone, 8),
      toneColor(tone, 1),
      toneColor(tone, -8),
    ]),
    () => {
      traceLine(context, outline, 0, true);
    },
  );
  stroke(context, toneColor(tone, 15, 0.55), Math.max(length * 0.025, 1), () => {
    const tip = away(base, angle, length * 0.92);
    context.moveTo(base.x, base.y);
    context.lineTo(tip.x, tip.y);
    for (let vein = 1; vein < 6; vein++) {
      const from = away(base, angle, (length * vein) / 7);
      const reach = length * 0.3 * Math.sin(Math.PI * (vein / 7) ** 0.72);
      for (const side of [-1, 1]) {
        const to = away(from, angle + side * 0.95, reach);
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
      }
    }
  });
}

/** Paints a leaf of a bramble: a stalk with three or five leaflets that spread like the fingers of a hand. */
function paintBrambleLeaf(
  context: Context,
  random: () => number,
  foot: Point,
  angle: number,
  size: number,
): void {
  const tone = pick(random, LEAVES, FLOOR);
  const hand = away(foot, angle, size * 0.5);
  stroke(context, toneColor(CANE, 0), 2.6, () => {
    context.moveTo(foot.x, foot.y);
    context.lineTo(hand.x, hand.y);
  });
  const pairs = random() < 0.5 ? 2 : 1;
  for (let pair = pairs; pair > 0; pair--) {
    for (const side of [-1, 1]) {
      const turn = angle + side * (0.25 + pair * 0.85) + between(random, -0.1, 0.1);
      paintLeaflet(context, random, hand, turn, size * (1 - pair * 0.16), tone);
    }
  }
  paintLeaflet(context, random, hand, angle + between(random, -0.1, 0.1), size * 1.1, tone);
}

/** Paints a small heap of dark berries: each one is a ball of small beads. */
function paintBerries(context: Context, random: () => number, at: Point): void {
  const count = 2 + Math.floor(random() * 4);
  for (let berry = 0; berry < count; berry++) {
    const center = away(at, random() * FULL, between(random, 4, 22));
    fill(context, hsl(205, 40, 3, 0.5), () => {
      traceOval(context, { x: center.x + 3, y: center.y + 4 }, 10, 10, 0, 0);
    });
    fill(context, toneColor(BERRIES, -6), () => {
      traceOval(context, center, 9.5, 9.5, 0, 0);
    });
    for (let bead = 0; bead < 12; bead++) {
      const spot = away(center, bead * 2.4, 8.4 * Math.sqrt((bead + 0.4) / 12));
      fill(context, toneColor(BERRIES, 3), () => {
        traceOval(context, spot, 2.7, 2.7, 0, 0);
      });
      fill(context, toneColor(BERRIES, 34, 0.6), () => {
        traceOval(context, { x: spot.x - 0.9, y: spot.y - 0.9 }, 0.8, 0.8, 0, 0);
      });
    }
  }
}

/** Paints a cane with its thorns, its leaves and its berries. The leaves lie over the cane. */
function paintCane(context: Context, random: () => number, { line, leaves }: Cane): void {
  const thorns = thornsOf(random, line, leaves < 1 ? 3 : 2, leaves < 1 ? 13 : 20);
  const paintThorns = (color: string, by: number) => {
    fill(context, color, () => {
      for (const { foot, tip, along, half } of thorns) {
        const before = away(foot, along, -half);
        const after = away(foot, along, half);
        context.moveTo(before.x + by, before.y + by);
        context.lineTo(tip.x + by, tip.y + by);
        context.lineTo(after.x + by, after.y + by);
        context.closePath();
      }
    });
  };
  paintThorns(hsl(205, 40, 3, 0.45), 5);
  paintWood(context, random, line, CANE, leaves < 1 ? 1 : 3);
  paintThorns(toneColor(CANE, 12), 0);
  const step = leaves < 1 ? 9 : 6;
  for (let index = 5; index < line.points.length; index += step) {
    const point = line.points[index];
    const before = line.points[index - 1];
    if (point === undefined || before === undefined) continue;
    const heading = Math.atan2(point.y - before.y, point.x - before.x);
    const side = random() < 0.5 ? -1 : 1;
    if (random() < 0.2) paintBerries(context, random, away(point, heading - side * 1.4, 22));
    const size = between(random, 52, 84) * leaves;
    paintBrambleLeaf(context, random, point, heading + side * between(random, 0.6, 1.3), size);
  }
}

/** Where the orb webs hang: between the canes, near the sides. */
const WEBS: { hub: Point; radius: number }[] = [
  { hub: { x: 290, y: 2860 }, radius: 215 },
  { hub: { x: 1370, y: 2420 }, radius: 190 },
  { hub: { x: 210, y: 1960 }, radius: 170 },
  { hub: { x: 1330, y: 1500 }, radius: 225 },
  { hub: { x: 270, y: 1010 }, radius: 205 },
  { hub: { x: 1400, y: 560 }, radius: 180 },
  { hub: { x: 330, y: 150 }, radius: 160 },
];

/** Paints an orb web over the canes: its long guy threads, its fine rings, and the drops of dew on them. */
function paintOrbWeb(context: Context, random: () => number, hub: Point, radius: number): void {
  const { lines } = webThreads(random, { hub, radius, angle: random() * FULL, kind: "orb" });
  // The first twelve lines are the spokes. Some go on as guy threads to the canes.
  const spokes = lines.slice(0, 12);
  stroke(context, toneColor(SILK, -8, 0.26), 1.2, () => {
    for (const [, end] of spokes.filter((_, index) => index % 2 === 0)) {
      if (end === undefined) continue;
      const far = { x: hub.x + (end.x - hub.x) * 1.5, y: hub.y + (end.y - hub.y) * 1.5 };
      context.moveTo(end.x, end.y);
      context.lineTo(far.x, far.y);
    }
  });
  fill(
    context,
    glow(context, hub, 0, radius, [
      toneColor(SILK, 0, 0.1),
      toneColor(SILK, 0, 0.05),
      toneColor(SILK, 0, 0),
    ]),
    () => {
      traceOval(context, hub, radius, radius, 0, 0);
    },
  );
  stroke(context, toneColor(SILK, -4, 0.42), 1.2, () => {
    for (const line of spokes) traceLine(context, line, 0);
  });
  // The catching thread goes round many times: more rings between the rings.
  const rings = lines.slice(12);
  stroke(context, toneColor(SILK, 0, 0.3), 0.9, () => {
    for (const ring of rings) {
      for (const scale of [1, 0.92, 0.85]) {
        traceLine(
          context,
          ring.map((point) => ({
            x: hub.x + (point.x - hub.x) * scale,
            y: hub.y + (point.y - hub.y) * scale,
          })),
          0,
        );
      }
    }
  });
  for (const ring of rings) {
    ring.slice(1).forEach((point, index) => {
      const before = ring[index] ?? point;
      for (let drop = 0; drop < 3; drop++) {
        if (random() < 0.45) continue;
        const part = random();
        const at = {
          x: before.x + (point.x - before.x) * part,
          y: before.y + (point.y - before.y) * part,
        };
        const size = between(random, 1.1, 2.6);
        fill(context, hsl(188, 30, 62, 0.6), () => {
          traceOval(context, at, size, size, 0, 0);
        });
        fill(context, hsl(186, 30, 90, 0.8), () => {
          traceOval(
            context,
            { x: at.x - size * 0.3, y: at.y - size * 0.3 },
            size * 0.4,
            size * 0.4,
            0,
            0,
          );
        });
      }
    });
  }
}

/** Paints an old twig with a row of small round fungi that glow a little. */
function paintGlowTwig(context: Context, random: () => number): void {
  const length = between(random, 90, 150);
  const twig = branch(
    random,
    winding(random, { x: -length / 2, y: 0 }, 0, length, 3, 0.35),
    between(random, 11, 17),
    6,
    0.4,
  );
  paintWood(context, random, twig, OLD_CANE, 3);
  const count = 5 + Math.floor(random() * 5);
  for (let cap = 0; cap < count; cap++) {
    const at = twig.points[Math.floor(random() * twig.points.length)] ?? { x: 0, y: 0 };
    const center = { x: at.x + between(random, -9, 9), y: at.y + between(random, -11, 11) };
    const size = between(random, 3.5, 8);
    fill(
      context,
      glow(context, center, 0, size * 4.5, [
        toneColor(GLOW, 0, 0.26),
        toneColor(GLOW, 0, 0.08),
        toneColor(GLOW, 0, 0),
      ]),
      () => {
        traceOval(context, center, size * 4.5, size * 4.5, 0, 0);
      },
    );
    fill(
      context,
      glow(context, center, 0, size, [
        toneColor(GLOW, 8, 0.95),
        toneColor(GLOW, -8, 0.95),
        toneColor(GLOW, -24, 0.95),
      ]),
      () => {
        traceOval(context, center, size, size * 0.92, 0, 0);
      },
    );
  }
}

/** The far layer: damp dark litter in the dusk, with cold pools of the last light. */
function paintFloor(random: () => number): Painting {
  const sheet = floorSheet(random, FLOOR, [
    { tones: LITTER.slice(0, 2), count: 60, sizes: [90, 230], alpha: 0.5 },
    { tones: LITTER.slice(2), count: 34, sizes: [70, 170], alpha: 0.4 },
  ]);
  paintStrokes(sheet, LITTER, 0.5, 2600, () => ({
    center: anywhere(random),
    length: between(random, 24, 52),
    width: between(random, 10, 24),
    angle: random() * FULL,
    light: random() ** 1.3,
  }));
  paintStrokes(sheet, LITTER, 0.8, 6000, () => ({
    center: anywhere(random),
    length: between(random, 9, 24),
    width: between(random, 1.8, 4),
    angle: random() * FULL,
    light: random() ** 1.1,
  }));
  paintPools(sheet, random, {
    color: (alpha) => hsl(190, 44, 64, alpha),
    strength: 0.42,
    pools: Array.from({ length: 8 }, (_, index) => ({
      center: { x: between(random, 450, WIDTH - 450), y: ((index + random()) * FORM_TILE) / 8 },
      radius: between(random, 190, 330),
    })),
    mode: "overlay",
  });
  return { canvas: softGround(sheet, 0.6, toneColor(FLOOR, 0)), tile: FORM_TILE };
}

/** The middle layer: dry leaves, twigs with glowing fungi, the brambles, and the webs over them. */
function paintThings(random: () => number): Painting {
  const sheet = thingsSheet();
  const dry = { count: 70, apart: 70, where: (own: () => number) => anywhere(own, 20) };
  for (const place of placesApart(random, FORM_TILE, dry)) {
    const leaf = longOnGround(random, place, between(random, 40, 70));
    paintFallenLeaf(sheet, leaf, pick(random, DRY, FLOOR), 0.1);
  }
  scatter(sheet, random, {
    count: 12,
    apart: 260,
    where: (own) => anywhere(own, 120),
    reach: 120,
    turned: true,
    paint: paintGlowTwig,
  });
  const grown = cosmeticRandom(CANE_SEED);
  for (const cane of canes(grown).reverse()) {
    const seed = Math.floor(grown() * 2 ** 31);
    onTile(sheet, cane.line.points, 150, () => {
      paintCane(sheet.context, cosmeticRandom(seed), cane);
    });
  }
  const spun = cosmeticRandom(WEB_SEED);
  for (const { hub, radius } of WEBS) {
    const seed = Math.floor(spun() * 2 ** 31);
    onTile(sheet, [hub], radius * 1.5, () => {
      paintOrbWeb(sheet.context, cosmeticRandom(seed), hub, radius);
    });
  }
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** A cane of a bramble near the camera: a dark outline with thorns and leaves, out of focus. */
function growCane(
  sheet: Sheet,
  random: () => number,
  start: Point,
  angle: number,
  length: number,
): void {
  const { context } = sheet;
  const line = branch(random, winding(random, start, angle, length, 4, 0.45), 24, 8, 0.1);
  const seed = Math.floor(random() * 2 ** 31);
  onTile(sheet, line.points, 120, () => {
    const own = cosmeticRandom(seed);
    paintWood(context, own, line, { hue: 196, saturation: 22, lightness: 12 }, 0);
    fill(context, hsl(196, 24, 10), () => {
      for (const { foot, tip, along, half } of thornsOf(own, line, 3, 30)) {
        const before = away(foot, along, -half);
        const after = away(foot, along, half);
        context.moveTo(before.x, before.y);
        context.lineTo(tip.x, tip.y);
        context.lineTo(after.x, after.y);
        context.closePath();
      }
    });
  });
}

/** The nearest layer: wisps of cold mist. */
function paintDusk(random: () => number): Painting {
  const sheet = createSheet(256, 512, 4000);
  paintMist(sheet, random, 14, hsl(190, 24, 62, 0.04));
  return { canvas: soften(sheet, 3), tile: 4000 };
}

/** The lights of the thicket: the last cold daylight. It is strong on the figures, so that they stay clear. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#dcecf4", strength: 2, from: [-0.6, 0.7, 1] },
    { color: "#b8d8dc", strength: 0.4, from: [0.8, -0.3, 0.8] },
  ],
  around: { color: "#d4e2ea", strength: 0.9 },
};

/** The form "thicket": the dark thicket of the spiders. */
export const THICKET_ART: SceneArt = {
  ground: { paint: paintFloor, speed: FLOOR_SPEED },
  plants: { paint: paintThings, speed: FLOOR_SPEED },
  workers: null,
  fliers: null,
  near: (random) =>
    paintEdgeTwigs(random, {
      tile: 2900,
      count: 7,
      lengths: [260, 420],
      grow: growCane,
      shade: hsl(200, 40, 3),
    }),
  blur: paintDusk,
  haze: new Color(0.005, 0.018, 0.028),
  lights: LIGHTS,
  dust: 0.12,
};
