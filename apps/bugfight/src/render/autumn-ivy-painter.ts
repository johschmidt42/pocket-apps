import { Color } from "three";
import {
  AUTUMN_FORM_SPEED,
  autumnShade,
  layLeaves,
  leafStamps,
  paintAutumnAir,
  paintAutumnTwigs,
  settle,
} from "./autumn-form-kit.ts";
import { paintStone } from "./cellar-form-kit.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { BUMBLEBEE_PLAN, stopFliers, type Fliers } from "./fliers.ts";
import { branch, waveAt, winding, type Wave } from "./forest-form-shapes.ts";
import {
  floorSheet,
  FORM_TILE,
  onTile,
  paintStrokes,
  paintWood,
  spot,
  thingsSheet,
} from "./forest-kit.ts";
import { ORIGIN, type Context, type Random } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  fill,
  FULL,
  glow,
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
import { putStamp, stampFor, sunOf } from "./sunflower-form-kit.ts";

/**
 * The painter of the form "ivy" of the autumn garden: the flight goes along the top of an old garden wall. Large capping
 * stones with lichen lie in the middle. At both sides, thick ivy hangs over the edge, with its round green flowers: the
 * last food of the year for the bumblebees. Where the ivy has a gap, the garden shows deep below. It moves slower than the
 * wall: thus the wall is high.
 */

/** The speed of the garden below, in field units per second. */
const DEEP_SPEED = 17;

const DEEP: Tone[] = [
  { hue: 118, saturation: 20, lightness: 6 },
  { hue: 100, saturation: 22, lightness: 9 },
  { hue: 80, saturation: 24, lightness: 13 },
  { hue: 44, saturation: 32, lightness: 15 },
];
const STONE: Tone[] = [
  { hue: 38, saturation: 15, lightness: 32 },
  { hue: 32, saturation: 14, lightness: 29 },
  { hue: 44, saturation: 13, lightness: 34 },
  { hue: 30, saturation: 10, lightness: 27 },
];
const IVY: Tone[] = [
  { hue: 122, saturation: 22, lightness: 14 },
  { hue: 112, saturation: 24, lightness: 18 },
  { hue: 100, saturation: 26, lightness: 22 },
  { hue: 90, saturation: 26, lightness: 25 },
  { hue: 18, saturation: 26, lightness: 20 },
];
const UMBEL: Tone = { hue: 74, saturation: 24, lightness: 31 };
const SUN = {
  ...{ seed: 9951, count: 12, strength: 0.17 },
  sun: { hue: 38, saturation: 70, lightness: 70 },
};

/** The wall: its left and its right edge. */
const LEFT = 330;
const RIGHT = 1270;

/** How far the ivy reaches from each side over the wall. */
const LEFT_IVY: Wave[] = [
  { turns: 2, reach: 105, phase: 1.2 },
  { turns: 5, reach: 52, phase: 0.4 },
];
const RIGHT_IVY: Wave[] = [
  { turns: 1, reach: 90, phase: 3.9 },
  { turns: 4, reach: 74, phase: 2 },
];
/** How deep a place is in the ivy: more than 0 in it, less than 0 on the bare stone, in field units. */
function inIvy({ x, y }: Point): number {
  const left = LEFT + 50 + waveAt(y, FORM_TILE, LEFT_IVY) - x;
  const right = x - (RIGHT - 50 + waveAt(y, FORM_TILE, RIGHT_IVY));
  return Math.max(left, right);
}
/** The gaps in the ivy: there the garden below shows. */
const GAPS = [
  { x: 60, y: 420, wide: 150, high: 250 },
  { x: 1500, y: 1180, wide: 170, high: 330 },
  { x: 40, y: 1880, wide: 170, high: 300 },
  { x: 1540, y: 2620, wide: 170, high: 280 },
];
function inGap({ x, y }: Point): boolean {
  return GAPS.some((gap) => ((x - gap.x) / gap.wide) ** 2 + ((y - gap.y) / gap.high) ** 2 < 1);
}

/** The far layer: the garden deep below, out of focus: bushes, a bed, and dark shade at the foot of the wall. */
function paintDeep(random: Random): Painting {
  const sheet = floorSheet(random, DEEP[1] ?? UMBEL, [
    { tones: DEEP, count: 90, sizes: [70, 220], alpha: 0.6 },
  ]);
  for (let bush = 0; bush < 60; bush++) {
    const at = { x: random() * WIDTH, y: random() * sheet.tile };
    const size = between(random, 50, 120);
    for (const [grow, lift, by] of [
      [1, -4, 12],
      [0.86, 1, 0],
      [0.5, 6, -14],
    ] as const) {
      spot(
        sheet,
        random,
        { x: at.x + by, y: at.y + by },
        size * grow,
        toneColor(pick(random, DEEP.slice(1), UMBEL), lift, 0.5),
      );
    }
  }
  return { canvas: softGround(sheet, 3, toneColor(DEEP[0] ?? UMBEL, 0)), tile: sheet.tile };
}

/** Paints the capping stones: large worn slabs in one row across the wall, with moss in their joints. */
function paintSlabs(sheet: Sheet, random: Random): void {
  const { context, tile } = sheet;
  // The mortar and the earth under the slabs.
  context.fillStyle = hsl(28, 24, 10);
  context.fillRect(LEFT + 8, 0, RIGHT - LEFT - 16, tile);
  const rows = 10;
  const joints: Point[] = [];
  for (let row = 0; row < rows; row++) {
    const top = (row / rows) * tile;
    const bottom = ((row + 1) / rows) * tile;
    const middle = WIDTH / 2 + between(random, -190, 190);
    // Each second row is one slab across the whole wall, the others are two.
    const parts =
      row % 3 === 1
        ? [[LEFT, RIGHT] as const]
        : [[LEFT, middle] as const, [middle, RIGHT] as const];
    for (const [from, to] of parts) {
      const corner = (x: number, y: number) => ({
        x: x + between(random, -7, 7),
        y: y + between(random, -5, 5),
      });
      const inset = 8;
      const outline = [
        [from + inset, top + inset + 14],
        [from + inset + 14, top + inset],
        [(from + to) / 2, top + inset + 2],
        [to - inset - 16, top + inset],
        [to - inset, top + inset + 15],
        [to - inset - 2, (top + bottom) / 2],
        [to - inset, bottom - inset - 15],
        [to - inset - 14, bottom - inset],
        [(from + to) / 2, bottom - inset - 2],
        [from + inset + 15, bottom - inset],
        [from + inset, bottom - inset - 14],
        [from + inset + 2, (top + bottom) / 2],
      ].map(([x = 0, y = 0]) => corner(x, y));
      paintStone(context, random, outline, {
        tone: pick(random, STONE, UMBEL),
        lift: between(random, -2, 2),
        edge: 7,
        grain: 30,
      });
    }
    for (let step = 0; step < 100; step++)
      joints.push({ x: between(random, LEFT + 10, RIGHT - 10), y: top + between(random, -6, 6) });
    if (row % 3 !== 1) {
      for (let step = 0; step < 30; step++)
        joints.push({ x: middle + between(random, -6, 6), y: between(random, top, bottom) });
    }
  }
  // Moss grows in the joints: small soft pads, in groups.
  for (const joint of joints) {
    if (Math.sin(joint.x * 0.011 + joint.y * 0.0031) < -0.1) continue;
    const size = between(random, 4, 12);
    spot(sheet, random, { x: joint.x + 2, y: joint.y + 3 }, size * 1.15, autumnShade(0.4));
    spot(sheet, random, joint, size, hsl(between(random, 74, 100), 26, between(random, 15, 22)));
    spot(
      sheet,
      random,
      { x: joint.x - size * 0.2, y: joint.y - size * 0.25 },
      size * 0.55,
      hsl(76, 28, 29, 0.7),
    );
  }
}

/** Paints the lichen on the stones: flat round crusts with a paler rim, gray green and dull ocher. */
function paintLichen(sheet: Sheet, random: Random): void {
  const { context } = sheet;
  const tones: Tone[] = [
    { hue: 84, saturation: 10, lightness: 43 },
    { hue: 40, saturation: 32, lightness: 34 },
    { hue: 70, saturation: 9, lightness: 38 },
  ];
  for (let crust = 0; crust < 95; crust++) {
    const at = { x: between(random, LEFT + 30, RIGHT - 30), y: random() * sheet.tile };
    const size = between(random, 9, 40) * between(random, 0.6, 1);
    const tone = pick(random, tones, UMBEL);
    for (const [grow, lift, alpha] of [
      [1, 3, 0.5],
      [0.84, -5, 0.5],
      [0.55, -1, 0.4],
      [0.3, -9, 0.4],
    ] as const) {
      spot(sheet, random, at, size * grow, toneColor(tone, lift, alpha));
    }
    fill(context, toneColor(tone, 6, 0.55), () => {
      for (let lobe = 0; lobe < size; lobe++) {
        const place = away(at, random() * FULL, size * between(random, 0.78, 1.12));
        for (const shift of wrapShifts(place.y, 5, sheet.tile))
          traceOval(context, place, between(random, 1.4, 3.6), 2, random() * 3, shift);
      }
    });
  }
}

/** Paints a round flower head of the ivy around (0, 0): small green knobs on short stalks, as a ball. */
function paintUmbel(context: Context, random: Random, radius: number): void {
  fill(
    context,
    glow(context, { x: 4, y: 6 }, 0, radius * 1.35, [
      autumnShade(0.7),
      autumnShade(0.5),
      autumnShade(0),
    ]),
    () => {
      traceOval(context, { x: 4, y: 6 }, radius * 1.35, radius * 1.35, 0, 0);
    },
  );
  const knobs = 30;
  const places = Array.from({ length: knobs }, (_, index) =>
    away(ORIGIN, index * 2.4, radius * Math.sqrt((knobs - index - 0.4) / knobs)),
  );
  for (const place of places) {
    const out = Math.hypot(place.x, place.y) / radius;
    const lit = -(place.x * 0.6 + place.y * 0.8) / radius;
    const size = radius * (0.23 - 0.05 * out);
    const lift = 5 * lit - 7 * out * out;
    fill(context, toneColor(UMBEL, lift - 15), () => {
      traceOval(
        context,
        { x: place.x + size * 0.2, y: place.y + size * 0.3 },
        size * 1.1,
        size * 1.1,
        0,
        0,
      );
    });
    fill(context, toneColor(UMBEL, lift), () => {
      traceOval(context, place, size, size, 0, 0);
    });
    fill(context, toneColor({ ...UMBEL, hue: 54 }, lift + 9, 0.8), () => {
      traceOval(
        context,
        { x: place.x - size * 0.25, y: place.y - size * 0.3 },
        size * 0.4,
        size * 0.4,
        0,
        0,
      );
    });
    if (random() < 0.5) {
      // Five short stamens around the knob.
      fill(context, hsl(48, 34, 46, 0.8), () => {
        for (let stamen = 0; stamen < 5; stamen++) {
          const at = away(place, (stamen / 5) * FULL + index01(place), size * 1.35);
          traceOval(context, at, size * 0.16, size * 0.16, 0, 0);
        }
      });
    }
  }
}
/** A steady angle for a place. */
const index01 = ({ x, y }: Point) => Math.abs(Math.sin(x * 3.1 + y * 1.7)) * 6;

/** The places of the flowers in the ivy. The bumblebees fly between them. */
const FLOWERS: Point[] = (() => {
  const random = cosmeticRandom(9953);
  const list: Point[] = [];
  for (let tries = 0; tries < 900 && list.length < 56; tries++) {
    const place = { x: random() * WIDTH, y: random() * FORM_TILE };
    const deep = inIvy(place);
    if (deep < 25 || deep > 340 || inGap(place)) continue;
    if (list.every((other) => Math.hypot(other.x - place.x, other.y - place.y) > 74))
      list.push(place);
  }
  return list;
})();

/** The middle layer: the top of the wall, and the ivy that hangs over its edges with its flowers. */
function paintWall(random: Random): Painting {
  const sheet = thingsSheet();
  const { context, tile } = sheet;
  paintSlabs(sheet, random);
  paintLichen(sheet, random);
  // A few dry crumbs and seeds on the stone.
  paintStrokes(
    sheet,
    [
      { hue: 28, saturation: 26, lightness: 15 },
      { hue: 40, saturation: 20, lightness: 44 },
    ],
    0.5,
    700,
    () => ({
      center: { x: between(random, LEFT + 20, RIGHT - 20), y: random() * tile },
      ...{
        length: between(random, 3, 9),
        width: between(random, 1.5, 3),
        angle: random() * FULL,
        light: random(),
      },
    }),
  );
  context.globalCompositeOperation = "source-atop";
  context.drawImage(sunOf(SUN), 0, 0, WIDTH, tile);
  context.globalCompositeOperation = "source-over";
  const layer = (stamps: ReturnType<typeof leafStamps>, count: number, least: number) => {
    const places: Point[] = [];
    for (let leaf = 0; leaf < count; leaf++) {
      const place = { x: between(random, -20, WIDTH + 20), y: random() * tile };
      if (inIvy(place) > least + between(random, -26, 26) && !inGap(place)) places.push(place);
    }
    layLeaves(sheet, random, stamps, places);
  };
  // Shoots that creep over the stone, with small leaves at both sides.
  const small = leafStamps(
    sheet,
    random,
    { kinds: ["ivy"], tones: IVY.slice(1), sizes: [20, 30] },
    20,
  );
  for (let shoot = 0; shoot < 26; shoot++) {
    const right = shoot % 2 === 0;
    const y = ((shoot + random()) * tile) / 26;
    const edge = right
      ? RIGHT - 40 + waveAt(y, tile, RIGHT_IVY)
      : LEFT + 40 + waveAt(y, tile, LEFT_IVY);
    const start = { x: edge + (right ? 50 : -50), y };
    const stem = branch(
      random,
      winding(
        random,
        start,
        (right ? Math.PI : 0) + between(random, -0.8, 0.8),
        between(random, 150, 320),
        4,
        0.5,
      ),
      7,
      3,
      0.2,
    );
    onTile(sheet, stem.points, 50, () => {
      paintWood(context, random, stem, { hue: 30, saturation: 20, lightness: 22 }, 0);
    });
    const places = stem.points
      .filter((_, step) => step % 4 === 2)
      .map((point, index) => ({
        x: point.x + (index % 2 === 0 ? 12 : -12),
        y: (point.y + (index % 2 === 0 ? -13 : 13) + tile) % tile,
      }));
    layLeaves(sheet, random, small, places);
  }
  const looks = (tones: Tone[], sizes: [number, number]) =>
    leafStamps(sheet, random, { kinds: ["ivy"], tones, sizes }, 22);
  const dark = looks(
    [
      { hue: 124, saturation: 22, lightness: 8 },
      { hue: 116, saturation: 22, lightness: 10 },
    ],
    [36, 52],
  );
  layer(dark, 1900, 6);
  context.globalAlpha = 1;
  layer(looks(IVY.slice(0, 3), [34, 50]), 1000, 0);
  layer(looks(IVY.slice(1), [28, 44]), 700, 8);
  const umbels = Array.from({ length: 8 }, () => {
    const radius = between(random, 17, 26);
    return stampFor(sheet, radius * 1.7, (own) => {
      paintUmbel(own, random, radius);
    });
  });
  for (const place of FLOWERS) {
    for (let ball = 0; ball < 3; ball++) {
      const stamp = umbels[Math.floor(random() * umbels.length)];
      const at = away(place, ball * 2.1 + place.x, ball === 0 ? 0 : between(random, 34, 46));
      if (stamp !== undefined && random() < 0.86)
        putStamp(sheet, stamp, { x: at.x, y: (at.y + tile) % tile });
    }
  }
  settle(sheet, null, { by: 34, alpha: 0.6, soft: 4 });
  return { canvas: sheet.canvas, tile };
}

/** Bumblebees that fly from flower to flower in the ivy. */
function fliersOf(): Fliers {
  const routes = Array.from({ length: 7 }, (_, index) => {
    const home = FLOWERS[(index * 11) % FLOWERS.length];
    if (home === undefined) return [];
    return FLOWERS.filter(
      ({ x, y }) => Math.abs(x - home.x) < 260 && Math.abs(y - home.y) < 420,
    ).slice(0, 7);
  });
  return {
    ...{ speed: AUTUMN_FORM_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.12 },
    fliers: stopFliers(
      cosmeticRandom(9955),
      "bumblebee",
      BUMBLEBEE_PLAN,
      routes.filter((route) => route.length >= 3),
    ),
  };
}

/** The light of honey in the late forenoon: warm and low. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#ffe8c0", strength: 2.15, from: [-0.75, 0.7, 0.95] }],
  around: { color: "#f2e6cc", strength: 0.88 },
};

/** The form "ivy": the top of the old wall. */
export const IVY_ART: SceneArt = {
  ground: { paint: paintDeep, speed: DEEP_SPEED },
  plants: { paint: paintWall, speed: AUTUMN_FORM_SPEED },
  workers: null,
  fliers: fliersOf,
  near: (random) =>
    paintAutumnTwigs(random, {
      ...{ count: 7, lengths: [170, 280], bark: { hue: 40, saturation: 16, lightness: 11 } },
      leaves: {
        ...{ kinds: ["ivy"], sizes: [62, 96], each: 3 },
        tones: [
          { hue: 116, saturation: 24, lightness: 10 },
          { hue: 96, saturation: 26, lightness: 13 },
        ],
      },
    }),
  blur: (random) =>
    paintAutumnAir(random, {
      shafts: { count: 5, hue: 36, saturation: 74, lightness: 66, strength: 0.028 },
      clouds: {
        count: 6,
        color: { hue: 34, saturation: 64, lightness: 58 },
        strength: 0.028,
        edge: 460,
      },
      leaves: {
        kinds: ["ivy"],
        count: 6,
        color: hsl(110, 34, 5, 0.6),
        small: hsl(100, 30, 12, 0.5),
      },
    }),
  haze: new Color(0.034, 0.025, 0.01),
  lights: LIGHTS,
  dust: 0.26,
};
