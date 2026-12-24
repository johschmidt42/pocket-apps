import { Color } from "three";
import {
  AUTUMN_FORM_SPEED,
  autumnShade,
  driftOf,
  layLeaves,
  leafStamps,
  paintAutumnAir,
  paintAutumnTwigs,
  settle,
  sideness,
} from "./autumn-form-kit.ts";
import {
  paintBasket,
  paintFallenFruit,
  paintLadder,
  type FruitKind,
  type FruitState,
} from "./autumn-fruit-things.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FOOD_FLY_PLAN, stopFliers, type Fliers } from "./fliers.ts";
import { floorSheet, FORM_TILE, paintStrokes, thingsSheet } from "./forest-kit.ts";
import { lightOver, type Context, type Random } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import { at } from "./nest-form-kit.ts";
import {
  drawTurned,
  fill,
  FULL,
  softGround,
  traceBlade,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blade,
  hsl,
  lightAt,
  tileDistance,
  toneColor,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import type { SceneArt } from "./scene-art.ts";
import { layLongShades, putStamp, stampFor, sunOf, type Stamp } from "./sunflower-form-kit.ts";
import { loneWalkers, WASP_LOOK, workersOn, type Trail, type Workers } from "./workers.ts";

/**
 * The painter of the form "orchard" of the autumn garden: under the old apple trees on a golden afternoon in October. The
 * grass is long, and the wind combed it. In it lie the fallen apples, pears and plums: some are whole, some are bitten, and
 * some are brown with rings of mold and foam on them. Wasps walk around them, far below. A ladder fell over, and a basket
 * with apples stands beside it.
 */

const FLOOR: Tone = { hue: 57, saturation: 30, lightness: 20 };
/** The long grass, from its dark foot to its dry tips. */
const GRASS: Tone[] = [
  { hue: 78, saturation: 28, lightness: 11 },
  { hue: 68, saturation: 31, lightness: 16 },
  { hue: 60, saturation: 34, lightness: 22 },
  { hue: 52, saturation: 36, lightness: 28 },
  { hue: 45, saturation: 37, lightness: 34 },
];
const APPLE_LEAVES: Tone[] = [
  { hue: 22, saturation: 48, lightness: 28 },
  { hue: 34, saturation: 42, lightness: 29 },
  { hue: 54, saturation: 34, lightness: 27 },
  { hue: 14, saturation: 44, lightness: 24 },
];
const SUN = {
  ...{ seed: 9911, count: 15, strength: 0.2 },
  sun: { hue: 34, saturation: 74, lightness: 62 },
};

/** The ladder and the basket: two landmarks, each one time in the tile. */
const LADDER = { center: { x: 300, y: 980 }, length: 900, angle: 1.12 };
const BASKET: Spot = { center: { x: 1330, y: 1850 }, radius: 165 };

/** A windfall: many fruits of one tree around a place. */
type Windfall = { center: Point; reach: number; kind: FruitKind; count: number };
const WINDFALLS: Windfall[] = [
  { center: { x: 1330, y: 420 }, reach: 260, kind: "apple", count: 13 },
  { center: { x: 230, y: 330 }, reach: 230, kind: "plum", count: 15 },
  { center: { x: 1310, y: 1260 }, reach: 230, kind: "pear", count: 9 },
  { center: { x: 1300, y: 1990 }, reach: 290, kind: "apple", count: 11 },
  { center: { x: 260, y: 1780 }, reach: 260, kind: "pear", count: 11 },
  { center: { x: 250, y: 2520 }, reach: 280, kind: "apple", count: 14 },
  { center: { x: 1350, y: 2840 }, reach: 240, kind: "plum", count: 15 },
  // A few in the middle of the field, far apart.
  { center: { x: 800, y: 700 }, reach: 330, kind: "apple", count: 2 },
  { center: { x: 780, y: 1560 }, reach: 330, kind: "plum", count: 3 },
  { center: { x: 820, y: 2350 }, reach: 330, kind: "pear", count: 2 },
  { center: { x: 790, y: 3010 }, reach: 280, kind: "apple", count: 2 },
];
const SIZES: Record<FruitKind, [number, number]> = {
  apple: [48, 68],
  pear: [40, 53],
  plum: [24, 33],
};

type Fruit = Spot & { kind: FruitKind; state: FruitState };

/** All fallen fruit of the tile: none on another one, and none on the ladder or in the basket. */
function fruitsOf(): Fruit[] {
  const random = cosmeticRandom(9917);
  const fruits: Fruit[] = [];
  for (const { center, reach, kind, count } of WINDFALLS) {
    let placed = 0;
    for (let tries = 0; tries < count * 30 && placed < count; tries++) {
      const place = away(center, random() * FULL, reach * Math.sqrt(random()));
      const radius = between(random, ...SIZES[kind]);
      const spot = { x: place.x, y: (place.y + FORM_TILE) % FORM_TILE };
      const free =
        fruits.every(
          (other) => tileDistance(spot, other.center, FORM_TILE) > (other.radius + radius) * 1.12,
        ) &&
        tileDistance(spot, BASKET.center, FORM_TILE) > BASKET.radius + radius &&
        !nearLadder(spot, radius);
      if (!free) continue;
      const dice = random();
      fruits.push({
        center: spot,
        radius,
        kind,
        state: dice < 0.42 ? "whole" : dice < 0.7 ? "bitten" : "rotten",
      });
      placed++;
    }
  }
  return fruits;
}

/** True if a place is on the ladder, or nearer than `margin` to it. */
function nearLadder(place: Point, margin: number): boolean {
  const { center, length, angle } = LADDER;
  const [x, y] = [place.x - center.x, place.y - center.y];
  const along = x * Math.cos(angle) + y * Math.sin(angle);
  const across = -x * Math.sin(angle) + y * Math.cos(angle);
  return Math.abs(along) < length / 2 + margin && Math.abs(across) < 105 + margin;
}

/** The direction in which the wind combed the grass at a place. It fits at the seam. */
function combAt({ x, y }: Point): number {
  const turn = (FULL * y) / FORM_TILE;
  return -1.15 + 0.6 * Math.sin(x * 0.0037 + 2 * turn) + 0.4 * Math.sin(3 * turn - x * 0.0052 + 1);
}

/** The far layer: the grass deep down, and the long shades of the trunks. */
function paintFloor(random: Random): Painting {
  const sheet = floorSheet(random, FLOOR, [
    { tones: GRASS.slice(0, 2), count: 46, sizes: [100, 260], alpha: 0.4 },
    { tones: GRASS.slice(3), count: 40, sizes: [80, 210], alpha: 0.26 },
  ]);
  const { tile } = sheet;
  paintStrokes(sheet, GRASS, 0.75, 9000, () => {
    const center = { x: random() * WIDTH, y: random() * tile };
    return {
      center,
      ...{ length: between(random, 26, 60), width: between(random, 2.6, 5) },
      angle: combAt(center) + between(random, -0.45, 0.45),
      light: 0.62 * random() + 0.4 * lightAt(center.x, center.y, tile),
    };
  });
  layLeaves(
    sheet,
    random,
    leafStamps(sheet, random, { kinds: ["long"], tones: APPLE_LEAVES, sizes: [18, 28] }, 14),
    driftOf(random, tile, 420, ({ x }) => 0.25 + 0.75 * sideness(x, 600)),
  );
  layLongShades(sheet, {
    ...{ seed: 9913, angle: 0.62, length: [900, 1500], color: autumnShade, alpha: 0.5 },
    places: [
      { center: { x: -120, y: 260 }, radius: 130 },
      { center: { x: 500, y: 1060 }, radius: 80 },
      { center: { x: -80, y: 1420 }, radius: 150 },
      { center: { x: 640, y: 2080 }, radius: 90 },
      { center: { x: -100, y: 2620 }, radius: 140 },
    ],
  });
  lightOver(sheet, sunOf(SUN));
  return { canvas: softGround(sheet, 0.6, toneColor(FLOOR, 0)), tile };
}

/** Paints a tuft of long grass around (0, 0): its blades bend over to one side, in the direction `lean`. */
function paintLongGrass(context: Context, random: Random, lean: number, long: number): void {
  const blades = Array.from({ length: 13 }, () => {
    const foot = away({ x: 0, y: 0 }, random() * FULL, 15 * Math.sqrt(random()));
    const turn = lean + between(random, -0.62, 0.62);
    const length = long * between(random, 0.55, 1);
    return { foot, turn, length, bend: length * between(random, -0.16, 0.16), light: random() };
  }).sort((one, other) => one.light - other.light);
  for (const { foot, turn, length, bend, light } of blades) {
    const tone = GRASS[Math.min(Math.floor(1.4 + light * 3.6), 4)] ?? FLOOR;
    fill(context, autumnShade(0.3), () => {
      traceBlade(context, blade({ x: foot.x + 4, y: foot.y + 6 }, turn, length, 4, 3.4, bend), 0);
    });
    const tip = away(foot, turn, length);
    const along = context.createLinearGradient(foot.x, foot.y, tip.x, tip.y);
    along.addColorStop(0, toneColor(tone, -9));
    along.addColorStop(0.6, toneColor(tone, 0));
    along.addColorStop(1, toneColor(tone, 7));
    fill(context, along, () => {
      traceBlade(context, blade(foot, turn, length, 4, 3.4, bend), 0);
    });
  }
}

/** The stamps of the grass in some directions. */
const LEANS = 9;
function grassStamps(sheet: Sheet, random: Random): Stamp[][] {
  return Array.from({ length: LEANS }, (_, lean) =>
    [70, 105].map((long) =>
      stampFor(sheet, long + 24, (context) => {
        paintLongGrass(context, random, -2.35 + lean * 0.3, long);
      }),
    ),
  );
}

/** The middle layer: the long grass, the fallen leaves and fruit in it, the ladder and the basket. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { tile } = sheet;
  const stamps = grassStamps(sheet, random);
  const grass = (place: Point, long: number) => {
    const lean = Math.min(Math.max(Math.round((combAt(place) + 2.35) / 0.3), 0), LEANS - 1);
    const stamp = stamps[lean]?.[long];
    if (stamp !== undefined) putStamp(sheet, stamp, place);
  };
  const tufts = driftOf(random, tile, 720, ({ x }) => 0.34 + 0.66 * sideness(x, 640));
  for (const place of tufts) grass(place, random() < 0.5 ? 0 : 1);
  const leaves = leafStamps(
    sheet,
    random,
    { kinds: ["long"], tones: APPLE_LEAVES, sizes: [20, 33] },
    36,
  );
  layLeaves(
    sheet,
    random,
    leaves,
    driftOf(random, tile, 260, ({ x }) => 0.12 + 0.88 * sideness(x, 560)),
  );

  drawTurned(sheet, random, LADDER.center, 0, LADDER.length * 0.62, (context, own) => {
    paintLadder(context, own, LADDER.length, LADDER.angle);
  });
  drawTurned(sheet, random, BASKET.center, 0, BASKET.radius * 1.6, (context, own) => {
    paintBasket(context, own, BASKET.radius, () => {
      for (const [x, y] of [
        [-0.36, 0.3],
        [0.38, 0.34],
        [-0.42, -0.28],
        [0.34, -0.38],
        [0.02, 0.02],
      ] as const) {
        at(context, { x: x * BASKET.radius, y: y * BASKET.radius }, 0, () => {
          paintFallenFruit(context, own, "apple", BASKET.radius * 0.34, "whole");
        });
      }
    });
  });
  for (const { center, radius, kind, state } of fruitsOf()) {
    drawTurned(sheet, random, center, 0, radius * 2, (context, own) => {
      paintFallenFruit(context, own, kind, radius, state);
    });
    // The fruit lies in the grass: one or two tufts bend over its lower edge.
    const count = random() < 0.6 ? 2 : 1;
    for (let tuft = 0; tuft < count; tuft++) {
      const place = away(center, between(random, 0.5, 2.7), radius * between(random, 1.05, 1.35));
      grass({ x: place.x, y: (place.y + tile) % tile }, 0);
    }
  }
  // Some grass grows through the rungs of the ladder.
  for (let tuft = 0; tuft < 22; tuft++) {
    const along = away(LADDER.center, LADDER.angle, between(random, -0.48, 0.48) * LADDER.length);
    grass(away(along, LADDER.angle + Math.PI / 2, between(random, -100, 100)), 0);
  }
  layLeaves(
    sheet,
    random,
    leaves,
    driftOf(random, tile, 60, ({ x }) => sideness(x, 700)),
  );
  settle(sheet, sunOf(SUN), { by: 9, alpha: 0.5 });
  return { canvas: sheet.canvas, tile };
}

/** The places of the large fruits: the wasps and the flies go there. */
function sweetSpots(): Spot[] {
  return fruitsOf().filter(({ state, kind }) => state !== "whole" && kind !== "plum");
}

/** The wasps: each one walks around one bitten or rotten fruit, far below the fight. */
function workersOf(): Workers {
  const random = cosmeticRandom(9921);
  const trails: Trail[] = sweetSpots()
    .filter((_, index) => index % 2 === 0)
    .flatMap(({ center, radius }) =>
      loneWalkers(
        random,
        { tile: 1, count: 1, left: center.x, right: center.x, keepFree: [] },
        { ...WASP_LOOK, reach: { least: radius * 0.7, most: radius * 1.05 } },
      ).map((trail) => ({
        ...trail,
        size: 0.9,
        loop: trail.loop.map(({ x, y }) => ({ x, y: y + center.y })),
      })),
    );
  return workersOn(FORM_TILE, trails, 9922);
}

/** Flies that go from fruit to fruit. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(9925);
  const spots = sweetSpots();
  const routes = WINDFALLS.slice(0, 7).map(({ center }) =>
    spots
      .filter((spot) => Math.hypot(spot.center.x - center.x, spot.center.y - center.y) < 420)
      .slice(0, 5)
      .map((spot) => away(spot.center, random() * FULL, spot.radius * 0.5)),
  );
  return {
    ...{ speed: AUTUMN_FORM_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.12 },
    fliers: stopFliers(
      random,
      "house-fly",
      FOOD_FLY_PLAN,
      routes.filter((route) => route.length >= 3),
    ),
  };
}

/** The low golden sun of an afternoon in October. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#ffeccc", strength: 2.2, from: [-0.8, 0.65, 0.95] }],
  around: { color: "#f4ead0", strength: 0.86 },
};

/** The form "orchard": the windfall under the apple trees. */
export const ORCHARD_ART: SceneArt = {
  ground: { paint: paintFloor, speed: AUTUMN_FORM_SPEED },
  plants: { paint: paintThings, speed: AUTUMN_FORM_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: (random) =>
    paintAutumnTwigs(random, {
      ...{ count: 7, lengths: [240, 380], bark: { hue: 24, saturation: 20, lightness: 13 } },
      leaves: {
        ...{ kinds: ["long"], sizes: [52, 78], each: 2 },
        tones: [
          { hue: 30, saturation: 40, lightness: 15 },
          { hue: 60, saturation: 34, lightness: 14 },
        ],
      },
    }),
  blur: (random) =>
    paintAutumnAir(random, {
      shafts: { count: 5, hue: 36, saturation: 70, lightness: 66, strength: 0.03 },
      clouds: {
        count: 7,
        color: { hue: 34, saturation: 60, lightness: 60 },
        strength: 0.05,
        edge: 420,
      },
      leaves: {
        kinds: ["long"],
        count: 7,
        color: hsl(30, 40, 7, 0.55),
        small: hsl(26, 52, 20, 0.5),
      },
    }),
  haze: new Color(0.05, 0.034, 0.012),
  lights: LIGHTS,
  dust: 0.24,
};
