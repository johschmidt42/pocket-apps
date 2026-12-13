import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { branch, placesApart, winding } from "./forest-form-shapes.ts";
import {
  anywhere,
  atSides,
  castShade,
  floorSheet,
  FORM_TILE,
  onTile,
  paintEdgeTwigs,
  paintShafts,
  paintStrokes,
  paintWood,
  scatter,
  spot,
  thingsSheet,
  wash,
} from "./forest-kit.ts";
import { FLOOR_SPEED } from "./forest-painter.ts";
import type { SceneLights } from "./lights.ts";
import {
  paintBeechCup,
  paintFeather,
  paintLitterLeaf,
  paintSkeletonLeaf,
  paintSnailShell,
} from "./litter-things.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
  glow,
  soften,
  softGround,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  hsl,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "litter" of the forest: the deep litter of leaves between the thicket and the old oak, at
 * night, seen from above. Leaves of beech and hornbeam lie in many layers on each other, the oldest at the bottom: muted
 * brown, plum and gray. Between them lie leaf skeletons, beech nuts, some snail shells and a feather. The moon falls
 * through the trees in soft cool patches. The middle of the field is darker and calmer: the enemies show there.
 */

const FLOOR: Tone = { hue: 276, saturation: 9, lightness: 8 };
const DEEP: Tone[] = [
  { hue: 260, saturation: 12, lightness: 6 },
  { hue: 278, saturation: 10, lightness: 9 },
  { hue: 12, saturation: 14, lightness: 11 },
  { hue: 20, saturation: 14, lightness: 14 },
];
/** The leaves, from the old ones deep in the litter to the last ones on top. */
const OLD: Tone[] = [
  { hue: 270, saturation: 11, lightness: 12 },
  { hue: 14, saturation: 18, lightness: 13 },
  { hue: 240, saturation: 8, lightness: 14 },
  { hue: 356, saturation: 14, lightness: 13 },
];
const LEAVES: Tone[] = [
  { hue: 18, saturation: 24, lightness: 20 },
  { hue: 8, saturation: 22, lightness: 18 },
  { hue: 280, saturation: 11, lightness: 19 },
  { hue: 250, saturation: 8, lightness: 22 },
  { hue: 24, saturation: 22, lightness: 23 },
  { hue: 348, saturation: 16, lightness: 19 },
];
const LAST: Tone[] = [
  { hue: 20, saturation: 27, lightness: 28 },
  { hue: 12, saturation: 27, lightness: 25 },
  { hue: 268, saturation: 10, lightness: 29 },
  { hue: 25, saturation: 20, lightness: 32 },
];
const BONE: Tone = { hue: 222, saturation: 14, lightness: 56 };
const CUP: Tone = { hue: 20, saturation: 26, lightness: 24 };
const SHELL: Tone = { hue: 26, saturation: 18, lightness: 52 };
const FEATHER: Tone = { hue: 216, saturation: 14, lightness: 46 };
const TWIG: Tone = { hue: 250, saturation: 8, lightness: 20 };
/** The light of the moon. */
const moon = (alpha: number) => hsl(214, 46, 70, alpha);

const MOON_SEED = 9701;

/** The patches of moonlight: the floor and the leaves on it need the same ones. They get them from their own seed. */
function moonPatches(): { center: Point; radius: number }[] {
  const random = cosmeticRandom(MOON_SEED);
  return Array.from({ length: 11 }, (_, index) => ({
    center: {
      x: index % 3 === 0 ? between(random, 420, WIDTH - 420) : atSides(random, 420).x,
      y: ((index + between(random, 0.2, 0.8)) * FORM_TILE) / 11,
    },
    radius: between(random, 150, 290),
  }));
}

/**
 * Lays the moonlight over a layer: each patch is a soft glow, dappled by the twigs of the trees, longer than wide. `mode`
 * "source-atop" lights only what is painted there.
 */
function paintMoon(
  sheet: Sheet,
  random: () => number,
  strength: number,
  mode: GlobalCompositeOperation,
): void {
  const light = createSheet(256, 512, sheet.tile);
  for (const { center, radius } of moonPatches()) {
    for (const shift of wrapShifts(center.y, radius, sheet.tile)) {
      const colors = [moon(strength * 0.75), moon(strength * 0.3), moon(0)];
      fill(light.context, glow(light.context, center, shift, radius, colors), () => {
        traceOval(light.context, center, radius, radius, 0, shift);
      });
    }
    for (let index = 0; index < 7; index++) {
      const at = away(center, random() * FULL, radius * 0.7 * Math.sqrt(random()));
      const size = radius * between(random, 0.12, 0.3);
      spot(light, random, at, size, moon(strength * 0.4));
    }
  }
  sheet.context.globalCompositeOperation = mode;
  sheet.context.drawImage(soften(light, 4), 0, 0, WIDTH, sheet.tile);
  sheet.context.globalCompositeOperation = "source-over";
}

/** How far a place is from the middle of the field, from 0 (the middle) to 1 (a side). */
const sideness = (x: number) => Math.min(Math.abs(x / WIDTH - 0.5) * 2, 1);

/** Scatters many leaves over a layer, in all directions. They get darker to the middle of the field. */
function strewLeaves(
  sheet: Sheet,
  random: () => number,
  look: { count: number; tones: Tone[]; lengths: [number, number]; clear: number; lift: number },
): void {
  for (let index = 0; index < look.count; index++) {
    const at = anywhere(random, -30);
    const length = between(random, ...look.lengths);
    const tone = pick(random, look.tones, FLOOR);
    const lighter = look.lift + (sideness(at.x) ** 1.4 - 0.55) * 5 + between(random, -2, 2);
    const own = { ...tone, lightness: Math.max(tone.lightness + lighter, 5) };
    const kind = random() < 0.68 ? "beech" : "hornbeam";
    drawTurned(sheet, random, at, random() * FULL, length * 0.7, (context, dice) => {
      paintLitterLeaf(context, dice, kind, length, own, look.clear);
    });
  }
}

/** The far layer: the old litter, leaf over leaf, and the moonlight on it. */
function paintFloor(random: () => number): Painting {
  const sheet = floorSheet(random, FLOOR, [
    { tones: DEEP, count: 70, sizes: [80, 220], alpha: 0.45 },
  ]);
  strewLeaves(sheet, random, {
    ...{ count: 1500, tones: OLD, lengths: [46, 82] },
    ...{ clear: 0.35, lift: -1 },
  });
  // The crumbs and the stalks between the leaves.
  paintStrokes(sheet, DEEP, 0.7, 2600, () => ({
    center: anywhere(random),
    length: between(random, 7, 20),
    width: between(random, 1.6, 3.4),
    angle: random() * FULL,
    light: random(),
  }));
  strewLeaves(sheet, random, {
    ...{ count: 900, tones: LEAVES, lengths: [44, 76] },
    ...{ clear: 0.55, lift: -4 },
  });
  paintMoon(sheet, random, 0.85, "overlay");
  return { canvas: softGround(sheet, 0.7, toneColor(FLOOR, 0)), tile: FORM_TILE };
}

/** Paints an old twig that lies in the leaves, gray in the moonlight. */
function paintOldTwig(sheet: Sheet, random: () => number, at: Point): void {
  const length = between(random, 150, 300);
  const line = winding(random, at, random() * FULL, length, 4, 0.4);
  const one = branch(random, line, between(random, 8, 14), 3, 0.3);
  const seed = Math.floor(random() * 2 ** 31);
  onTile(sheet, one.points, 40, () => {
    paintWood(sheet.context, cosmeticRandom(seed), one, TWIG, 2);
  });
}

/** The middle layer: the last leaves that fell, each with its shade, and the small things between them. */
function paintThings(random: () => number): Painting {
  const sheet = thingsSheet();
  strewLeaves(sheet, random, {
    ...{ count: 300, tones: LEAVES, lengths: [48, 80] },
    ...{ clear: 0.8, lift: 0 },
  });
  castShade(sheet, hsl(262, 40, 3), { x: 4, y: 6 }, 0.75);
  for (const at of placesApart(random, FORM_TILE, {
    ...{ count: 9, apart: 320, where: (own) => atSides(own, 560) },
  })) {
    paintOldTwig(sheet, random, at);
  }
  // The top leaves lie mostly at the two sides. Each one has its own shade.
  const top = thingsSheet();
  for (const at of placesApart(random, FORM_TILE, {
    count: 120,
    apart: 74,
    where: (own) => (own() < 0.7 ? atSides(own, 520) : anywhere(own, 20)),
  })) {
    const length = between(random, 56, 92);
    const tone = pick(random, LAST, FLOOR);
    const own = { ...tone, lightness: tone.lightness - 6 * (1 - sideness(at.x)) };
    drawTurned(top, random, at, random() * FULL, length * 0.7, (context, dice) => {
      paintLitterLeaf(context, dice, dice() < 0.7 ? "beech" : "hornbeam", length, own, 1);
    });
  }
  const things = {
    ...{ turned: true, reach: 60 },
    where: (own: () => number) => (own() < 0.6 ? atSides(own, 500) : anywhere(own, 60)),
  };
  scatter(top, random, {
    ...{ ...things, count: 26, apart: 150 },
    paint: (context, own) => {
      paintSkeletonLeaf(context, own, between(own, 60, 88), BONE);
    },
  });
  scatter(top, random, {
    ...{ ...things, count: 34, apart: 110 },
    paint: (context, own) => {
      paintBeechCup(context, own, between(own, 13, 18), CUP);
    },
  });
  scatter(top, random, {
    ...{ ...things, count: 9, apart: 330, turned: false },
    where: (own) => atSides(own, 480),
    paint: (context, own) => {
      paintSnailShell(context, own, between(own, 13, 21), SHELL);
    },
  });
  scatter(top, random, {
    ...{ ...things, count: 3, apart: 900, reach: 110 },
    where: (own) => atSides(own, 560),
    paint: (context, own) => {
      paintFeather(context, own, between(own, 130, 180), FEATHER);
    },
  });
  castShade(top, hsl(262, 40, 2), { x: 6, y: 9 }, 0.8, 1.1);
  sheet.context.drawImage(top.canvas, 0, 0, WIDTH, FORM_TILE);
  // The night takes the color out of all, then the moon lights its patches.
  wash(sheet, hsl(250, 30, 8, 0.2));
  paintMoon(sheet, random, 0.34, "source-atop");
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** A twig of a beech near the camera: dark, with some leaves that stay on it in winter. */
function growBeechTwig(
  sheet: Sheet,
  random: () => number,
  start: Point,
  angle: number,
  length: number,
): void {
  const line = branch(random, winding(random, start, angle, length, 4, 0.35), 18, 4, 0.25);
  const seed = Math.floor(random() * 2 ** 31);
  onTile(sheet, line.points, 110, () => {
    const own = cosmeticRandom(seed);
    paintWood(sheet.context, own, line, { hue: 252, saturation: 12, lightness: 9 }, 0);
    for (let index = 8; index < line.points.length; index += 5) {
      const at = line.points[index];
      if (at === undefined) continue;
      const long = between(own, 80, 120);
      const turn = angle + (index % 2 === 0 ? 1 : -1) * between(own, 0.5, 1.1);
      const middle = away(at, turn, long * 0.55);
      sheet.context.save();
      sheet.context.translate(middle.x, middle.y);
      sheet.context.rotate(turn);
      const tone = { hue: 262, saturation: 12, lightness: between(own, 9, 13) };
      paintLitterLeaf(sheet.context, own, "beech", long, tone, 0.5);
      sheet.context.restore();
    }
  });
}

/** The lights of the figures: a clear cool moon, and enough light from all sides, so that they show well. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#e2eaff", strength: 2.1, from: [-0.7, 0.7, 1] },
    { color: "#b9b4e4", strength: 0.4, from: [0.8, -0.4, 0.7] },
  ],
  around: { color: "#dcdff2", strength: 0.95 },
};

/** The form "litter": the deep leaves at night. */
export const LITTER_ART: SceneArt = {
  ground: { paint: paintFloor, speed: FLOOR_SPEED },
  plants: { paint: paintThings, speed: FLOOR_SPEED },
  workers: null,
  fliers: null,
  near: (random) =>
    paintEdgeTwigs(random, {
      ...{ tile: 3100, count: 6, lengths: [260, 400] },
      grow: growBeechTwig,
      shade: hsl(256, 40, 2),
    }),
  // Pale shafts of moonlight fall through the crowns. (Thin mist showed hard stripes: its colors are too weak for a canvas.)
  blur: (random) => paintShafts(random, { count: 3, hue: 216, saturation: 34, strength: 0.05 }),
  haze: new Color(0.012, 0.011, 0.026),
  lights: LIGHTS,
  dust: 0.12,
};
