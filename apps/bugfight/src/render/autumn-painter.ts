import { Color } from "three";
import {
  huskSpines,
  LEAF_TONES,
  mapleLeaf,
  oakLeaf,
  twig,
  type LobedLeaf,
} from "./autumn-shapes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { butterflies, type Fliers } from "./fliers.ts";
import { DAY_LIGHTS } from "./lights.ts";
import { DAY_DUST, type SceneArt } from "./scene-art.ts";
import { loneSpiders, workersOn, type Workers } from "./workers.ts";
import {
  createSheet,
  drawMoved,
  fill,
  fillStrokes,
  FULL,
  glow,
  shadeOf,
  soften,
  softGround,
  stroke,
  traceBlade,
  traceBlob,
  traceLeaf,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
  type Stroke,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blade,
  blob,
  flowAt,
  hsl,
  leaf,
  lightAt,
  moved,
  near,
  type Point,
  sideX,
  type Tone,
  toneColor,
  tuft,
  wrapShifts,
} from "./paint-shapes.ts";

/**
 * The painter of the autumn garden: the camera looks down on brown earth under fallen leaves, with mushrooms,
 * chestnuts and acorns, in the low light of an autumn day. It paints each layer one time into a 2D canvas, with the
 * brushes of `paint-canvas.ts`.
 * The leaves are matte and darker than the figures: many enemies are red brown, and the ground must not hide them.
 * Nothing is pink (the enemy shots) and nothing is golden (the pollen).
 */

/** The color of all shade: a very dark red brown. */
const SHADE = hsl(14, 50, 4);
/** The color of the earth. */
const EARTH = hsl(24, 26, 19);
/** The rust of a leaf, if the list of the leaf colors has no entry. */
const RUST: Tone = { hue: 18, saturation: 50, lightness: 30 };

/** A random color of a fallen leaf. */
function leafTone(random: () => number): Tone {
  return LEAF_TONES[Math.floor(random() * LEAF_TONES.length)] ?? RUST;
}

/** The earth and the litter repeat after this length. */
const AUTUMN_TILE = 1600;
/** The earth and the litter need the same shade and light. They get them from the same seed. */
const LIGHT_SEED = 2711;
const SPIDER_SEED = 2729;
const BUTTERFLY_SEED = 2741;

/**
 * Two red admirals that fly over the fallen leaves at the two sides, slowly, with long glides. In autumn, a red admiral
 * drinks from fallen fruit and flies south. Its rust band is muted: no bright red.
 */
function fliersOf(): Fliers {
  return {
    speed: EARTH_SPEED,
    tile: AUTUMN_TILE,
    light: { kind: "sun" },
    lift: 0.12,
    fliers: butterflies(cosmeticRandom(BUTTERFLY_SEED), "red-admiral", [
      { center: { x: 330, y: 500 }, reach: 220, pair: false },
      { center: { x: WIDTH - 330, y: 1300 }, reach: 220, pair: false },
    ]),
  };
}

/** The shade of the trees and the light of the sun, the same on the earth and on the litter. */
function lightOf(): HTMLCanvasElement {
  return paintLight(cosmeticRandom(LIGHT_SEED), AUTUMN_TILE);
}

/** The wolf spiders that hunt alone in the leaf litter. */
function workersOf(): Workers {
  const trails = loneSpiders(cosmeticRandom(SPIDER_SEED), {
    tile: AUTUMN_TILE,
    count: 6,
    left: 160,
    right: WIDTH - 160,
    keepFree: [],
  });
  return workersOn(AUTUMN_TILE, trails, SPIDER_SEED + 1);
}

/**
 * Large areas of shade from the trees, and soft areas of the low sun. It is a small picture with soft edges.
 * The painter puts it on top of the ground and of the litter.
 */
function paintLight(random: () => number, tile: number): HTMLCanvasElement {
  const sheet = createSheet(256, 256, tile);
  const { context } = sheet;
  // All areas of shade are one path. Thus two areas on top of each other are not darker than one.
  fill(context, hsl(12, 50, 4, 0.42), () => {
    for (let index = 0; index < 9; index++) {
      const center = { x: sideX(random, 0.7), y: random() * tile };
      const radius = between(random, 170, 320);
      const shape = blob(random, center, radius, 0.35, 8, between(random, 0.6, 1), random() * FULL);
      for (const shift of wrapShifts(center.y, radius * 1.4, tile))
        traceBlob(context, shape, shift);
    }
  });
  // The warm light of the low sun: some large, soft areas. They are faint: the light must not look like gold.
  fill(context, hsl(26, 60, 50, 0.15), () => {
    for (let index = 0; index < 8; index++) {
      const center = { x: between(random, 150, WIDTH - 150), y: random() * tile };
      const radius = between(random, 120, 230);
      const shape = blob(random, center, radius, 0.3, 7, between(random, 0.5, 0.8), 0.5);
      for (const shift of wrapShifts(center.y, radius * 1.3, tile))
        traceBlob(context, shape, shift);
    }
  });
  return soften(sheet, 6);
}

/**
 * The far layer: the brown earth as short strokes of a brush, patches of moss, many small fallen leaves out of
 * focus, thin twigs, small stones, and the shade of the trees. It is soft, because it is far from the camera.
 */
function paintEarth(random: () => number): Painting {
  const tile = AUTUMN_TILE;

  // First the large areas of color, small and blurred: each part of the earth gets its own brown, and some moss.
  const under = createSheet(256, 256, tile);
  under.context.fillStyle = EARTH;
  under.context.fillRect(0, 0, WIDTH, tile);
  for (let index = 0; index < 70; index++) {
    const center = { x: between(random, -100, WIDTH + 100), y: random() * tile };
    const radius = between(random, 90, 240);
    const lit = lightAt(center.x, center.y, tile);
    const shape = blob(random, center, radius, 0.3, 7, between(random, 0.6, 1), random() * FULL);
    const color = hsl(between(random, 16, 32), between(random, 18, 28), 14 + 10 * lit, 0.5);
    fill(under.context, color, () => {
      for (const shift of wrapShifts(center.y, radius * 1.3, tile)) {
        traceBlob(under.context, shape, shift);
      }
    });
  }
  for (let index = 0; index < 16; index++) {
    const center = { x: sideX(random, 0.7), y: random() * tile };
    const radius = between(random, 50, 120);
    const shape = blob(random, center, radius, 0.35, 7, between(random, 0.6, 1), random() * FULL);
    fill(under.context, hsl(between(random, 78, 96), 28, 17, 0.5), () => {
      for (const shift of wrapShifts(center.y, radius * 1.4, tile)) {
        traceBlob(under.context, shape, shift);
      }
    });
  }

  const sheet = createSheet(1024, 1024, tile);
  const { context } = sheet;
  context.drawImage(soften(under, 3), 0, 0, WIDTH, tile);

  // The strokes of the brush. Dark tones come first, light tones lie on top, as a painter works.
  const tones = 8;
  const strokes: Stroke[][] = Array.from({ length: tones }, () => []);
  for (let index = 0; index < 3000; index++) {
    const center = { x: random() * WIDTH, y: random() * tile };
    const lit = lightAt(center.x, center.y, tile);
    const tone = Math.min(Math.floor((0.6 * random() + 0.4 * lit) * tones), tones - 1);
    strokes[tone]?.push({
      center,
      length: between(random, 14, 34),
      width: between(random, 5, 9),
      angle: flowAt(center.x, center.y, tile) + between(random, -0.9, 0.9),
    });
  }
  strokes.forEach((list, tone) => {
    const light = tone / (tones - 1);
    fillStrokes(sheet, list, hsl(18 + 12 * light, 20 + 8 * light, 12 + 18 * light, 0.55));
  });

  // Many small fallen leaves, far below and out of focus. More of them lie at the sides than in the middle.
  const deep = createSheet(512, 512, tile);
  for (let index = 0; index < 480; index++) {
    const center = { x: sideX(random, 0.65), y: random() * tile };
    const lit = lightAt(center.x, center.y, tile);
    const tone = leafTone(random);
    const color = toneColor(tone, -5 + 5 * lit, 0.9);
    const angle = random() * FULL;
    if (random() < 0.4) {
      const length = between(random, 18, 28);
      const shape = mapleLeaf(random, center, angle, length);
      fill(deep.context, color, () => {
        for (const shift of wrapShifts(center.y, length, tile)) {
          traceLine(deep.context, shape.outline, shift, true);
        }
      });
    } else {
      const length = between(random, 32, 56);
      const shape = leaf(center, angle, length, length * between(random, 0.36, 0.48), 0);
      fill(deep.context, color, () => {
        for (const shift of wrapShifts(center.y, length, tile))
          traceLeaf(deep.context, shape, shift);
      });
    }
  }
  context.drawImage(soften(deep, 1.1), 0, 0, WIDTH, tile);

  // Thin twigs, dark and dull.
  stroke(context, hsl(20, 24, 9, 0.7), 3.2, () => {
    for (let index = 0; index < 18; index++) {
      const start = { x: random() * WIDTH, y: random() * tile };
      const length = between(random, 70, 160);
      const line = twig(random, start, random() * FULL, length, 5);
      const branch = twig(random, line[2] ?? start, random() * FULL, length * 0.4, 3);
      for (const shift of wrapShifts(start.y, length, tile)) {
        traceLine(context, line, shift);
        traceLine(context, branch, shift);
      }
    }
  });

  // Small stones, each with a light side and a shade: the sun is at the top left.
  for (let index = 0; index < 22; index++) {
    const center = { x: random() * WIDTH, y: random() * tile };
    const radius = between(random, 5, 12);
    const shape = blob(random, center, radius, 0.2, 7, between(random, 0.7, 0.95), random() * FULL);
    const shifts = wrapShifts(center.y, radius * 1.6, tile);
    const layers: [Point[], string][] = [
      [moved(shape, center, 1, { x: 3, y: 4 }), hsl(16, 50, 5, 0.55)],
      [shape, hsl(between(random, 20, 34), 10, between(random, 22, 27))],
      [moved(shape, center, 0.65, { x: -1.5, y: -2 }), hsl(30, 10, 33, 0.7)],
    ];
    for (const [corners, color] of layers) {
      fill(context, color, () => {
        for (const shift of shifts) traceBlob(context, corners, shift);
      });
    }
  }

  context.drawImage(lightOf(), 0, 0, WIDTH, tile);
  return { canvas: softGround(sheet, 0.8, EARTH), tile };
}

/** How a fallen leaf is drawn: its outline, its middle, its veins and its size. */
export type FallenLeaf = {
  trace: (context: CanvasRenderingContext2D, shift: number) => void;
  middle: Point;
  veins: Point[][];
  /** The largest distance of a point of the leaf from its middle. */
  reach: number;
};

/**
 * Paints one fallen leaf: darker at its middle and lighter to its tips, lighter on the side of the sun (top left),
 * light veins and a dark rim.
 */
export function paintFallenLeaf(sheet: Sheet, shape: FallenLeaf, tone: Tone, lit: number): void {
  const { context, tile } = sheet;
  const { middle, reach } = shape;
  const lift = 6 * lit - 1;
  const colors = [toneColor(tone, lift - 5), toneColor(tone, lift), toneColor(tone, lift + 3)];
  const toSun = away(middle, -0.75 * Math.PI, reach * 0.6);
  const sun = [hsl(30, 40, 62, 0.12), hsl(24, 30, 30, 0), hsl(14, 50, 5, 0.3)];
  const vein = hsl(tone.hue + 6, tone.saturation - 12, tone.lightness + 12, 0.45);
  for (const shift of wrapShifts(middle.y, reach * 1.2, tile)) {
    fill(context, glow(context, middle, shift, reach, colors), () => {
      shape.trace(context, shift);
    });
    fill(context, glow(context, toSun, shift, reach * 1.8, sun), () => {
      shape.trace(context, shift);
    });
    stroke(context, vein, Math.max(reach * 0.025, 1.2), () => {
      for (const line of shape.veins) traceLine(context, line, shift);
    });
    stroke(context, toneColor(tone, -13, 0.6), Math.max(reach * 0.02, 1), () => {
      shape.trace(context, shift);
    });
  }
}

/** A maple leaf on the ground, with its five lobes. `size` is the distance from its middle to its tip. */
function mapleOnGround(random: () => number, middle: Point, size: number): FallenLeaf {
  const shape: LobedLeaf = mapleLeaf(random, middle, random() * FULL, size);
  return {
    trace: (context, shift) => {
      traceLine(context, shape.outline, shift, true);
    },
    middle,
    veins: shape.veins,
    reach: size,
  };
}

/** An oak leaf on the ground, with its round lobes. `size` is its length. */
export function oakOnGround(random: () => number, middle: Point, size: number): FallenLeaf {
  const angle = random() * FULL;
  const base = away(middle, angle + Math.PI, size / 2);
  const shape = oakLeaf(base, angle, size, size * between(random, 0.45, 0.55), 4, 36);
  return {
    trace: (context, shift) => {
      traceLine(context, shape.outline, shift, true);
    },
    middle,
    veins: shape.veins,
    reach: size / 2,
  };
}

/** A long leaf on the ground, as a beech or a cherry has. `size` is its length. */
export function longOnGround(random: () => number, middle: Point, size: number): FallenLeaf {
  const angle = random() * FULL;
  const base = away(middle, angle + Math.PI, size / 2);
  const bend = between(random, -0.1, 0.1) * size;
  const shape = leaf(base, angle, size, size * between(random, 0.4, 0.5), bend);
  const tip = away(base, angle, size * 0.95);
  const veins = [[base, tip]];
  for (const part of [0.25, 0.45, 0.65]) {
    const from = away(base, angle, size * part);
    for (const sign of [-1, 1]) veins.push([from, away(from, angle + sign * 0.8, size * 0.2)]);
  }
  return {
    trace: (context, shift) => {
      traceLeaf(context, shape, shift);
    },
    middle,
    veins,
    reach: size / 2,
  };
}

/** Paints a group of dull grass that still grows between the leaves: olive and straw, not green. */
function paintGrass(sheet: Sheet, random: () => number, center: Point, size: number): void {
  const { context, tile } = sheet;
  const lit = lightAt(center.x, center.y, tile);
  const lean = flowAt(center.x, center.y, tile) + between(random, -0.7, 0.7);
  const hue = between(random, 48, 78);
  const light = 17 + 6 * lit;
  const stalks = tuft(random, center, lean, 1.2, Math.floor(between(random, 6, 11)), size, 6);
  const outlines = stalks.map((one) =>
    blade(one.base, one.angle, one.length, one.width, one.width * 0.7, one.bend),
  );
  const colors = [
    hsl(hue + 10, 24, light - 5),
    hsl(hue, 26, light + 2),
    hsl(hue - 4, 28, light + 7),
  ];
  for (const shift of wrapShifts(center.y, size * 1.2, tile)) {
    fill(context, glow(context, center, shift, size, colors), () => {
      for (const outline of outlines) traceBlade(context, outline, shift);
    });
  }
}

/**
 * How a mushroom looks from above: the colors of its cap from the middle to the rim, the rim, and the color of its
 * stem. A mushroom leans a little to the top left: its stem shows under the cap, to the bottom of the picture.
 */
type CapLook = { colors: string[]; rim: string; stem: string };

/** A bolete: a broad brown cap with a lighter rim, and a thick pale stem. */
const BOLETE: CapLook = {
  colors: [hsl(26, 42, 29), hsl(22, 44, 25), hsl(18, 46, 20)],
  rim: hsl(30, 28, 36, 0.5),
  stem: hsl(38, 18, 42),
};
/** A small brown mushroom of a group, darker in its middle. */
const SMALL_CAP: CapLook = {
  colors: [hsl(22, 44, 20), hsl(28, 38, 29), hsl(30, 34, 31)],
  rim: hsl(26, 30, 20, 0.6),
  stem: hsl(36, 16, 40),
};
/**
 * A fly agaric: a dark red cap with pale flakes. The red is dark and goes to orange at the rim, never to white:
 * a red that gets lighter to white looks pink, as the enemy shots are.
 */
const AGARIC: CapLook = {
  colors: [hsl(2, 54, 25), hsl(6, 56, 30), hsl(12, 58, 33)],
  rim: hsl(16, 50, 38, 0.5),
  stem: hsl(36, 16, 46),
};

/**
 * Paints a mushroom from above: its stem and the cap on it, a low dome with the light at the top left and a lighter
 * rim. The stem is wide and short, so that the mushroom does not look like a coin or a button.
 */
function paintMushroom(
  sheet: Sheet,
  random: () => number,
  center: Point,
  radius: number,
  look: CapLook,
): void {
  const { context, tile } = sheet;
  const shape = blob(
    random,
    center,
    radius,
    0.06,
    9,
    between(random, 0.82, 0.92),
    random() * 0.6 - 0.3,
  );
  const sun = away(center, -0.75 * Math.PI, radius * 0.4);
  const lean = Math.PI / 2 - 0.35 + between(random, -0.2, 0.2);
  const foot = away(center, lean, radius * 0.62);
  const flakes =
    look === AGARIC
      ? Array.from({ length: Math.floor(between(random, 7, 12)) }, () => ({
          center: away(center, random() * FULL, radius * Math.sqrt(random()) * 0.72),
          size: between(random, 1.8, 3.6),
          angle: random() * FULL,
        }))
      : [];
  for (const shift of wrapShifts(center.y, radius * 1.6, tile)) {
    fill(context, look.stem, () => {
      traceOval(context, foot, radius * 0.62, radius * 0.34, lean, shift);
    });
    // The underside of the cap casts a shade on the top of the stem.
    fill(
      context,
      glow(context, center, shift, radius * 1.3, [hsl(20, 40, 8, 0.6), hsl(20, 40, 8, 0)]),
      () => {
        traceOval(context, foot, radius * 0.62, radius * 0.34, lean, shift);
      },
    );
    fill(context, glow(context, center, shift, radius, look.colors), () => {
      traceBlob(context, shape, shift);
    });
    stroke(context, look.rim, radius * 0.08, () => {
      traceBlob(context, moved(shape, center, 0.93, { x: 0, y: 0 }), shift);
    });
    const dome = [hsl(30, 40, 62, 0.2), hsl(26, 30, 30, 0), hsl(14, 50, 5, 0.35)];
    fill(context, glow(context, sun, shift, radius * 1.5, dome), () => {
      traceBlob(context, shape, shift);
    });
    // The flakes are matte and small. They are cream, not white, and their edges are hard.
    fill(context, hsl(38, 22, 66, 0.9), () => {
      for (const flake of flakes) {
        traceOval(context, flake.center, flake.size, flake.size * 0.75, flake.angle, shift);
      }
    });
  }
}

/**
 * Paints a chestnut: a shiny brown nut, broad and flat, with a large pale base and a gleam at the top left.
 * `angle` is the direction from the base to the tip.
 */
function paintChestnut(
  sheet: Sheet,
  random: () => number,
  center: Point,
  radius: number,
  angle = random() * FULL,
): void {
  const { context, tile } = sheet;
  const shape = blob(random, center, radius, 0.06, 7, 0.82, angle);
  const base = away(center, angle + Math.PI, radius * 0.62);
  const gleam = away(center, -0.75 * Math.PI, radius * 0.35);
  const colors = [hsl(24, 50, 30), hsl(20, 54, 21), hsl(16, 56, 14)];
  for (const shift of wrapShifts(center.y, radius * 1.3, tile)) {
    fill(context, glow(context, gleam, shift, radius * 1.6, colors), () => {
      traceBlob(context, shape, shift);
    });
    fill(context, hsl(36, 20, 40, 0.9), () => {
      traceOval(context, base, radius * 0.5, radius * 0.3, angle + Math.PI / 2, shift);
    });
    fill(context, hsl(24, 30, 54, 0.45), () => {
      traceOval(context, gleam, radius * 0.3, radius * 0.12, -0.75 * Math.PI + 1.2, shift);
    });
    // A small dark tip.
    fill(context, hsl(20, 30, 10), () => {
      traceOval(
        context,
        away(center, angle, radius * 0.78),
        radius * 0.09,
        radius * 0.09,
        0,
        shift,
      );
    });
  }
}

/**
 * Paints the husk of a chestnut that split open: a round brown husk with many short spines, the pale soft inside,
 * and the nut in it. It is brown, not green: the chestnut rocket of the player is a green spiny ball.
 */
function paintHusk(sheet: Sheet, random: () => number, center: Point, radius: number): void {
  const { context, tile } = sheet;
  const body = blob(random, center, radius, 0.08, 9, between(random, 0.9, 1), random() * FULL);
  const inside = blob(random, center, radius * 0.74, 0.12, 8, 0.85, random() * FULL);
  const spines = huskSpines(random, center, radius, radius * 0.32, 34);
  for (const shift of wrapShifts(center.y, radius * 1.5, tile)) {
    stroke(context, hsl(34, 24, 18, 0.9), Math.max(radius * 0.045, 1.2), () => {
      for (const spine of spines) traceLine(context, spine, shift);
    });
    fill(context, glow(context, center, shift, radius, [hsl(34, 26, 24), hsl(32, 26, 17)]), () => {
      traceBlob(context, body, shift);
    });
    fill(
      context,
      glow(context, center, shift, radius * 0.74, [hsl(40, 18, 46), hsl(36, 20, 34)]),
      () => {
        traceBlob(context, inside, shift);
      },
    );
  }
  paintChestnut(sheet, random, center, radius * 0.58);
}

/** Paints an acorn: an oval nut with a scaly cup at its base and a small dark tip. Some acorns lost their cup. */
export function paintAcorn(
  sheet: Sheet,
  random: () => number,
  center: Point,
  length: number,
): void {
  const { context, tile } = sheet;
  const angle = random() * FULL;
  const cup = random() < 0.75;
  const nut = away(center, angle, length * 0.08);
  const base = away(center, angle + Math.PI, length * 0.3);
  const tip = away(center, angle, length * 0.52);
  const colors = [hsl(36, 40, 32), hsl(32, 42, 26), hsl(26, 44, 19)];
  const gleam = away(center, -0.75 * Math.PI, length * 0.2);
  for (const shift of wrapShifts(center.y, length, tile)) {
    fill(context, glow(context, gleam, shift, length * 0.7, colors), () => {
      traceOval(context, nut, length * 0.46, length * 0.32, angle, shift);
    });
    fill(context, hsl(24, 30, 12), () => {
      traceOval(context, tip, length * 0.05, length * 0.05, 0, shift);
    });
    if (cup) {
      fill(context, hsl(30, 18, 21), () => {
        traceOval(context, base, length * 0.26, length * 0.36, angle, shift);
      });
      stroke(context, hsl(32, 16, 31, 0.8), length * 0.035, () => {
        for (const side of [-1, 0, 1]) {
          const from = away(base, angle + Math.PI / 2, side * length * 0.16);
          traceLine(
            context,
            [away(from, angle, -length * 0.12), away(from, angle, length * 0.12)],
            shift,
          );
        }
      });
    }
  }
}

/**
 * The middle layer: the large fallen leaves, grass, mushrooms, chestnuts and acorns. It is the sharp layer.
 * Most of them are at the sides: the middle stays calm for the fight. Each one casts a soft shade to the bottom right.
 * The same shade of the trees and light of the sun as on the earth lie on them.
 */
function paintLitter(random: () => number): Painting {
  const tile = AUTUMN_TILE;
  const low = createSheet(2048, 2048, tile);
  const high = createSheet(2048, 2048, tile);
  const place = (sides: number): Point => ({ x: sideX(random, sides), y: random() * tile });

  for (let group = 0; group < 9; group++) {
    const middle = place(0.6);
    for (let index = 0; index < 3; index++) {
      paintGrass(low, random, near(random, middle, 70, tile), between(random, 34, 60));
    }
  }
  // A carpet of fallen leaves at each side: dense at the edge, and thinner to the middle. Some single leaves lie
  // in the middle. The leaves have different kinds and colors and lie on top of each other.
  const fallen = (center: Point) => {
    const kind = random();
    const shape =
      kind < 0.45
        ? mapleOnGround(random, center, between(random, 30, 46))
        : kind < 0.75
          ? oakOnGround(random, center, between(random, 70, 100))
          : longOnGround(random, center, between(random, 56, 80));
    paintFallenLeaf(low, shape, leafTone(random), lightAt(center.x, center.y, tile));
  };
  for (let index = 0; index < 230; index++) {
    const band = random() ** 1.6 * 400 - 30;
    fallen({ x: random() < 0.5 ? band : WIDTH - band, y: random() * tile });
  }
  for (let index = 0; index < 14; index++) {
    fallen({ x: between(random, 380, WIDTH - 380), y: random() * tile });
  }

  // Mushrooms at the sides: groups of boletes, of small brown mushrooms, and some fly agarics. In a group, a
  // mushroom lower in the picture stands in front of the mushrooms above it.
  const mushrooms = (
    look: CapLook,
    groups: number,
    sides: number,
    reach: number,
    sizes: [number, number],
  ) => {
    for (let group = 0; group < groups; group++) {
      const middle = place(sides);
      const own = look === BOLETE && group % 3 === 2 ? AGARIC : look;
      const count =
        look === SMALL_CAP ? Math.floor(between(random, 3, 6)) : Math.floor(between(random, 1, 4));
      const places = Array.from({ length: count }, () => near(random, middle, reach, tile));
      places.sort((one, other) => one.y - other.y);
      for (const center of places)
        paintMushroom(high, random, center, between(random, ...sizes), own);
    }
  };
  mushrooms(BOLETE, 7, 1, 50, [20, 30]);
  mushrooms(SMALL_CAP, 4, 0.8, 30, [10, 14]);
  // Chestnuts: open husks with their nuts, and loose nuts.
  for (let index = 0; index < 6; index++) {
    paintHusk(high, random, { x: sideX(random, 0.8), y: random() * tile }, between(random, 26, 34));
  }
  for (let index = 0; index < 10; index++) {
    paintChestnut(
      high,
      random,
      { x: sideX(random, 0.6), y: random() * tile },
      between(random, 12, 16),
    );
  }
  // Acorns in small groups.
  for (let group = 0; group < 7; group++) {
    const middle = place(0.6);
    const count = Math.floor(between(random, 1, 4));
    for (let index = 0; index < count; index++) {
      paintAcorn(high, random, near(random, middle, 40, tile), between(random, 28, 34));
    }
  }

  // The shade of the low things goes under them. The shade of the high things also falls on the leaves.
  low.context.globalCompositeOperation = "destination-over";
  drawMoved(low, shadeOf(low, SHADE, 512, 1.5), { x: 3, y: 4 }, 0.55);
  low.context.globalCompositeOperation = "source-over";
  drawMoved(low, shadeOf(high, SHADE, 512, 2), { x: 5, y: 7 }, 0.65);
  drawMoved(low, high.canvas, { x: 0, y: 0 }, 1);

  // The shade of the trees and the light of the sun go only on what is painted: the same as on the earth. The litter
  // lies on the earth and moves with it.
  low.context.globalCompositeOperation = "source-atop";
  drawMoved(low, lightOf(), { x: 0, y: 0 }, 1);
  low.context.globalCompositeOperation = "source-over";
  return { canvas: low.canvas, tile };
}

/**
 * The near layer: bare twigs with some last leaves that reach into the picture from the left and the right edge.
 * They are dark and a little out of focus, because they are nearer to the camera than the leaves on the ground.
 */
function paintTwigs(random: () => number): Painting {
  const tile = 3200;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  const groups = 7;
  for (let group = 0; group < groups; group++) {
    const right = group % 2 === 1;
    const start = {
      x: right ? WIDTH + between(random, 20, 80) : -between(random, 20, 80),
      y: ((group + between(random, 0.2, 0.8)) * tile) / groups,
    };
    const lean = (right ? Math.PI : 0) + between(random, -0.6, 0.6);
    const length = between(random, 260, 420);
    const main = twig(random, start, lean, length, 6);
    const branches = [2, 3, 4].map((step) => {
      const from = main[step] ?? start;
      const side = random() < 0.5 ? -1 : 1;
      return twig(
        random,
        from,
        lean + side * between(random, 0.5, 1),
        length * between(random, 0.25, 0.4),
        3,
      );
    });
    const tone = leafTone(random);
    const shifts = wrapShifts(start.y, length + 120, tile);
    for (const shift of shifts) {
      stroke(context, hsl(16, 30, 7), 12, () => {
        traceLine(context, main, shift);
      });
      stroke(context, hsl(16, 30, 7), 6, () => {
        for (const branch of branches) traceLine(context, branch, shift);
      });
    }
    // The last leaves hang at the ends of the twigs.
    for (const branch of [main, ...branches]) {
      const end = branch.at(-1) ?? start;
      if (random() < 0.3) continue;
      const shape = mapleLeaf(
        random,
        away(end, random() * FULL, 30),
        random() * FULL,
        between(random, 60, 90),
      );
      fill(context, toneColor({ ...tone, lightness: 12 }, 0), () => {
        for (const shift of shifts) traceLine(context, shape.outline, shift, true);
      });
      stroke(context, toneColor({ ...tone, lightness: 20 }, 0, 0.5), 3, () => {
        for (const shift of shifts) {
          for (const line of shape.veins) traceLine(context, line, shift);
        }
      });
    }
  }
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, SHADE, 256, 3), { x: 30, y: 42 }, 0.45);
  context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.4), tile };
}

/**
 * Leaves that fall very near to the camera, far out of focus: large dark maple leaves, turned in all directions.
 * Most of them pass at the left and the right edge, fast, which gives the picture depth.
 */
function paintFallingLeaves(random: () => number): Painting {
  const tile = 4000;
  const sheet = createSheet(256, 512, tile);
  const { context } = sheet;
  const leaves = 9;
  for (let index = 0; index < leaves; index++) {
    const right = index % 2 === 1;
    // Each third leaf is smaller, a warm rust, and falls a little farther in. The large ones are nearly black.
    const small = index % 3 === 2;
    const size = small ? between(random, 90, 130) : between(random, 220, 300);
    const inside = small ? between(random, 70, 190) : between(random, -130, 0);
    const middle = {
      x: right ? WIDTH - inside : inside,
      y: ((index + between(random, 0.25, 0.75)) * tile) / leaves,
    };
    const shape = mapleLeaf(random, middle, random() * FULL, size);
    const color = small ? hsl(between(random, 16, 26), 55, 17, 0.5) : hsl(14, 45, 7, 0.62);
    fill(context, color, () => {
      for (const shift of wrapShifts(middle.y, size, tile)) {
        traceLine(context, shape.outline, shift, true);
      }
    });
  }
  return { canvas: soften(sheet, 4), tile };
}

/** The speed of the earth and of the things on it, in field units per second. */
const EARTH_SPEED = 28;

/**
 * The autumn garden: the earth, the fallen leaves with mushrooms, chestnuts and acorns, wolf spiders that hunt in the
 * litter, bare twigs at the edges and falling leaves. The earth moves a little slower than the lawn. The fallen
 * leaves, mushrooms and chestnuts lie on the earth: they move with it, at the same speed. Else they slide over the
 * earth and seem to float.
 */
export const AUTUMN_ART: SceneArt = {
  ground: { paint: paintEarth, speed: EARTH_SPEED },
  plants: { paint: paintLitter, speed: EARTH_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: paintTwigs,
  blur: paintFallingLeaves,
  haze: new Color(0.075, 0.03, 0.016),
  lights: DAY_LIGHTS,
  dust: DAY_DUST,
};
