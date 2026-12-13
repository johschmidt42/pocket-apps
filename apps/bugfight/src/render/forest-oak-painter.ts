import { Color } from "three";
import type { Root } from "./antnest-shapes.ts";
import { oakOnGround, paintAcorn, paintFallenLeaf } from "./autumn-painter.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { branch, placesApart, winding } from "./forest-form-shapes.ts";
import {
  anywhere,
  floorSheet,
  FORM_TILE,
  onTile,
  paintEdgeTwigs,
  paintMossOnWood,
  paintPools,
  paintShafts,
  paintStrokes,
  paintWood,
  thingsSheet,
  wash,
} from "./forest-kit.ts";
import { FLOOR_SPEED } from "./forest-painter.ts";
import type { SceneLights } from "./lights.ts";

import { FULL, softGround, WIDTH, type Painting, type Sheet } from "./paint-canvas.ts";
import {
  away,
  between,
  hsl,
  pick,
  tileDistance,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "oak" of the forest: the floor under the old oak, seen from above, late in the evening. Huge
 * gnarled roots come from the trunks at the sides, fork and cross the floor. Between them lie the brown leaves of many
 * years and acorns. The low sun is a dull red orange: it is not golden, because the pollen is golden.
 */

const LITTER: Tone[] = [
  { hue: 16, saturation: 34, lightness: 8 },
  { hue: 18, saturation: 34, lightness: 12 },
  { hue: 20, saturation: 34, lightness: 17 },
  { hue: 23, saturation: 34, lightness: 22 },
];
const FLOOR: Tone = { hue: 18, saturation: 34, lightness: 12 };
/** The bark of the roots: a gray brown, lighter than the floor. */
const BARK: Tone = { hue: 24, saturation: 17, lightness: 27 };
const MOSS: Tone[] = [
  { hue: 82, saturation: 28, lightness: 20 },
  { hue: 92, saturation: 26, lightness: 17 },
  { hue: 70, saturation: 28, lightness: 23 },
];
/** The fallen leaves of the oak. */
const LEAVES: Tone[] = [
  { hue: 22, saturation: 38, lightness: 25 },
  { hue: 17, saturation: 42, lightness: 22 },
  { hue: 27, saturation: 34, lightness: 29 },
  { hue: 14, saturation: 44, lightness: 24 },
  { hue: 24, saturation: 26, lightness: 19 },
];

const ROOT_SEED = 9601;

/** A huge root: where it begins at a side, its direction, its length, and its width at its start. */
type Start = { from: Point; angle: number; length: number; thick: number };

/**
 * The large roots of the tile. Two old trunks stand outside the picture, one at each side: their roots come in as a fan.
 * Some roots cross the whole floor.
 */
const STARTS: Start[] = [
  { from: { x: -90, y: 2840 }, angle: -0.5, length: 1150, thick: 170 },
  { from: { x: -90, y: 2930 }, angle: 0.12, length: 900, thick: 130 },
  { from: { x: -90, y: 2700 }, angle: -1.05, length: 900, thick: 125 },
  { from: { x: WIDTH + 90, y: 2080 }, angle: Math.PI + 0.28, length: 1500, thick: 175 },
  { from: { x: WIDTH + 90, y: 2190 }, angle: Math.PI - 0.4, length: 1000, thick: 140 },
  { from: { x: WIDTH + 90, y: 1960 }, angle: Math.PI + 0.95, length: 800, thick: 115 },
  { from: { x: -90, y: 1270 }, angle: 0.3, length: 1250, thick: 165 },
  { from: { x: -90, y: 1150 }, angle: -0.38, length: 1050, thick: 145 },
  { from: { x: WIDTH + 90, y: 520 }, angle: Math.PI - 0.22, length: 1350, thick: 170 },
  { from: { x: WIDTH + 90, y: 400 }, angle: Math.PI + 0.55, length: 950, thick: 130 },
  { from: { x: WIDTH + 90, y: 640 }, angle: Math.PI - 0.85, length: 750, thick: 105 },
];

/** All roots of the tile, the thin ones first: each large root with its forks, which fork again. */
function rootsOf(random: () => number): Root[] {
  const all: { one: Root; level: number }[] = [];
  const grow = (start: Start, level: number) => {
    const { from, angle, length, thick } = start;
    const points = winding(random, from, angle, length, level === 0 ? 6 : 4, 0.48);
    const one = branch(random, points, thick, 4, 0.34);
    all.push({ one, level });
    if (level === 2) return;
    const forks = level === 0 ? 4 : 2;
    for (let fork = 0; fork < forks; fork++) {
      const part = (fork + between(random, 0.6, 1.2)) / (forks + 0.6);
      const index = Math.min(Math.floor(part * one.points.length), one.points.length - 2);
      const at = one.points[index];
      const next = one.points[index + 1];
      if (at === undefined || next === undefined) continue;
      const heading = Math.atan2(next.y - at.y, next.x - at.x);
      grow(
        {
          from: at,
          angle: heading + (fork % 2 === 0 ? 1 : -1) * between(random, 0.5, 0.95),
          length: length * between(random, 0.3, 0.5),
          thick: (one.widths[index] ?? 20) * between(random, 0.5, 0.7),
        },
        level + 1,
      );
    }
  };
  for (const start of STARTS) grow(start, 0);
  return all.toSorted((one, two) => two.level - one.level).map(({ one }) => one);
}

/** The far layer: the brown litter of many years, and the red light of the evening between the roots. */
function paintFloor(random: () => number): Painting {
  const sheet = floorSheet(random, FLOOR, [
    { tones: LITTER.slice(0, 2), count: 60, sizes: [80, 210], alpha: 0.5 },
    { tones: LITTER.slice(2), count: 44, sizes: [60, 170], alpha: 0.42 },
  ]);
  // Old leaves that fall to pieces: broad dabs. Then the crumbs.
  paintStrokes(sheet, LITTER, 0.55, 3600, () => ({
    center: anywhere(random),
    length: between(random, 22, 50),
    width: between(random, 9, 20),
    angle: random() * FULL,
    light: random() ** 1.15,
  }));
  paintStrokes(sheet, LITTER, 0.85, 6000, () => ({
    center: anywhere(random),
    length: between(random, 6, 16),
    width: between(random, 2, 5),
    angle: random() * FULL,
    light: random(),
  }));
  paintPools(sheet, random, {
    color: (alpha) => hsl(16, 70, 60, alpha),
    strength: 0.5,
    pools: Array.from({ length: 9 }, (_, index) => ({
      center: { x: between(random, 300, WIDTH - 300), y: ((index + random()) * FORM_TILE) / 9 },
      radius: between(random, 190, 340),
    })),
    mode: "overlay",
  });
  return { canvas: softGround(sheet, 0.6, toneColor(FLOOR, 0)), tile: FORM_TILE };
}

/** True if a place is on one of the roots, or nearer than `margin` to its edge. */
function onRoots(roots: Root[], place: Point, margin: number): boolean {
  return roots.some((one) =>
    one.points.some(
      (point, index) =>
        tileDistance(point, place, FORM_TILE) < (one.widths[index] ?? 0) / 2 + margin,
    ),
  );
}

/** The middle layer: leaves below the roots, the roots with their moss, and leaves and acorns on top. */
function paintThings(random: () => number): Painting {
  const sheet = thingsSheet();
  const roots = rootsOf(cosmeticRandom(ROOT_SEED));
  const leavesAt = (count: number, apart: number, lit: number) => {
    const search = { count, apart, where: (own: () => number) => anywhere(own, -20) };
    for (const place of placesApart(random, FORM_TILE, search)) {
      const leaf = oakOnGround(random, place, between(random, 62, 104));
      paintFallenLeaf(sheet, leaf, pick(random, LEAVES, FLOOR), lit);
    }
  };
  leavesAt(190, 46, -0.5);
  for (const one of roots) {
    const seed = Math.floor(random() * 2 ** 31);
    const thick = one.widths[0] ?? 0;
    onTile(sheet, one.points, 100, () => {
      const own = cosmeticRandom(seed);
      paintWood(sheet.context, own, one, BARK, Math.round(2 + thick / 13));
      if (thick > 60) paintMossOnWood(sheet.context, own, one, MOSS, Math.round(thick / 6));
    });
  }
  leavesAt(46, 150, 0.6);
  // The acorns lie on the litter, in small groups next to the roots.
  const groups = {
    count: 26,
    apart: 170,
    where: (own: () => number) => anywhere(own, 60),
    free: (place: Point) => !onRoots(roots, place, 22) && onRoots(roots, place, 130),
  };
  for (const place of placesApart(random, FORM_TILE, groups)) {
    const count = 1 + Math.floor(random() * 3);
    for (let acorn = 0; acorn < count; acorn++) {
      const at = away(place, acorn * 2.2 + random(), acorn * 30);
      paintAcorn(sheet, random, at, between(random, 30, 40));
    }
  }
  // The evening takes the yellow out of the acorns and of the moss.
  wash(sheet, hsl(14, 46, 13, 0.24));
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** A twig of the oak near the camera: dark, with some large leaves at its end. */
export function growOakTwig(
  sheet: Sheet,
  random: () => number,
  start: Point,
  angle: number,
  length: number,
): void {
  const line = branch(random, winding(random, start, angle, length * 0.8, 4, 0.4), 22, 6, 0.4);
  const seed = Math.floor(random() * 2 ** 31);
  onTile(sheet, line.points, 60, () => {
    paintWood(
      sheet.context,
      cosmeticRandom(seed),
      line,
      { hue: 18, saturation: 26, lightness: 12 },
      0,
    );
  });
  const end = line.points.at(-1) ?? start;
  for (let leaf = 0; leaf < 5; leaf++) {
    const at = away(end, random() * FULL, between(random, 20, 80));
    const tone: Tone = { hue: 16, saturation: 36, lightness: between(random, 11, 16) };
    paintFallenLeaf(
      sheet,
      oakOnGround(random, { x: at.x, y: (at.y + sheet.tile) % sheet.tile }, 130),
      tone,
      0,
    );
  }
}

/** The lights of the evening: a warm, low sun from the left, and a cool sky. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#ffe2c8", strength: 2, from: [-0.9, 0.5, 0.8] },
    { color: "#c4ccec", strength: 0.35, from: [0.7, -0.4, 0.8] },
  ],
  around: { color: "#f0e2da", strength: 0.85 },
};

/** The form "oak": the roots of the old oak in the evening. */
export const OAK_ART: SceneArt = {
  ground: { paint: paintFloor, speed: FLOOR_SPEED },
  plants: { paint: paintThings, speed: FLOOR_SPEED },
  workers: null,
  fliers: null,
  near: (random) =>
    paintEdgeTwigs(random, {
      tile: 3000,
      count: 7,
      lengths: [260, 400],
      grow: growOakTwig,
      shade: hsl(16, 40, 3),
    }),
  blur: (random) => paintShafts(random, { count: 3, hue: 18, saturation: 60, strength: 0.028 }),
  haze: new Color(0.032, 0.013, 0.009),
  lights: LIGHTS,
  dust: 0.2,
};
