import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { butterflies, BUMBLEBEE_PLAN, flowerRoute, stopFliers, type Fliers } from "./fliers.ts";
import { waveAt, type Wave } from "./forest-form-shapes.ts";
import {
  anywhere,
  atSides,
  castShade,
  floorSheet,
  FORM_TILE,
  paintPools,
  paintStrokes,
  scatter,
  thingsSheet,
  type Clouds,
} from "./forest-kit.ts";
import { DAY_LIGHTS } from "./lights.ts";
import {
  createSheet,
  drawMoved,
  drawTurned,
  fill,
  FULL,
  glow,
  paintBlurLeaves,
  paintLump,
  paintNestHole,
  shadeOf,
  soften,
  softGround,
  stroke,
  traceBlade,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  between,
  blade,
  blob,
  clearOf,
  hsl,
  stonesAlong,
  toneColor,
  wrapShifts,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import {
  paintClover,
  paintDaisy,
  paintDandelionClock,
  paintDandelionLeaves,
} from "./picnic-flowers.ts";
import {
  CRUMB_ANTS,
  outlineShade,
  paintLeafShade,
  paintStripes,
  paintWeave,
  PICNIC_FORM_SPEED,
  roundShade,
  within,
  type Context,
  type ShadeTwig,
} from "./picnic-form-kit.ts";
import { mownAt, ringPiece } from "./picnic-form-shapes.ts";
import { blanketOutline, STRIPES, type Blanket } from "./picnic-shapes.ts";
import { DAY_DUST, type SceneArt } from "./scene-art.ts";
import { smoothPath, trailAlong, workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the form "lawn" of the picnic: the mown lawn of the park at noon, seen from above and from near. The
 * mower left light and dark stripes. A path of large flat stones runs at the left. Daisies, clover and dandelions grow
 * at the sides. A beach ball and a flying disc lie in the grass, and the corner of the first blanket reaches in from the
 * right. The shade of a tree falls on all of it.
 */

/** The grass, from its dark stripes to its light ones. */
const GRASS: Tone[] = [
  { hue: 128, saturation: 36, lightness: 15 },
  { hue: 118, saturation: 38, lightness: 20 },
  { hue: 106, saturation: 40, lightness: 25 },
  { hue: 94, saturation: 42, lightness: 31 },
  { hue: 84, saturation: 42, lightness: 37 },
];
const FLOOR: Tone = { hue: 108, saturation: 38, lightness: 23 };
const STONE: Tone = { hue: 205, saturation: 7, lightness: 44 };
const EARTH: Tone = { hue: 30, saturation: 22, lightness: 28 };
/** The shade of the tree: a cool dark green. */
const LEAF_SHADE: Tone = { hue: 170, saturation: 46, lightness: 10 };
/** The stripes of the mower: how many in the tile, and their slant. */
const MOWN = { count: 12, slope: 0.42 };

const STONE_SEED = 8101;
const FLOWER_SEED = 8111;
const LIFE_SEED = 8117;
const SHADE_SEED = 8123;

const PATH_WAVES: Wave[] = [
  { turns: 1, reach: 120, phase: 0.9 },
  { turns: 2, reach: 45, phase: 2.6 },
];
/** The middle of the path of stones at the height `y`. */
const pathAt = (y: number) => 380 + waveAt(y, FORM_TILE, PATH_WAVES);

/** The large flat stones of the path. The floor, the plants and the ants need the same ones. */
function stonesOf(): Spot[] {
  return stonesAlong(
    cosmeticRandom(STONE_SEED),
    { count: 13, rowAt: pathAt, jitter: 26, least: 78, most: 104 },
    FORM_TILE,
  );
}

/** The corner of the first blanket: most of it lies out of the field at the right. */
const BLANKET: Blanket = {
  center: { x: 1780, y: 1180 },
  angle: 0.24,
  across: 1120,
  along: 900,
  plaid: STRIPES,
  phase: 0.7,
};
const BALL: Spot = { center: { x: 1290, y: 2760 }, radius: 150 };
const DISC: Spot = { center: { x: 1080, y: 2040 }, radius: 128 };
/** The nest of the ants that walk to the blanket. */
const HOLE: Point = { x: 660, y: 1560 };

/** The shade of the tree: twigs that reach in from the top left corner of the field, at three places of the tile. */
function twigsOf(): ShadeTwig[] {
  const random = cosmeticRandom(SHADE_SEED);
  return [
    { x: -60, y: 260, angle: 0.25, twigs: 4 },
    { x: -60, y: 2240, angle: 0.3, twigs: 4 },
    { x: WIDTH + 60, y: 1960, angle: Math.PI - 0.25, twigs: 3 },
    { x: WIDTH + 60, y: 20, angle: Math.PI + 0.2, twigs: 2 },
  ].flatMap(({ x, y, angle, twigs }) =>
    Array.from({ length: twigs }, (_, index) => ({
      at: { x, y: y + index * 150 },
      angle: angle + (index - 1) * 0.14 + between(random, -0.1, 0.1),
      length: between(random, 400, 700),
    })),
  );
}

/** The pools of sun on the lawn, between the shades of the tree. */
const SUN: Spot[] = [
  { center: { x: 900, y: 520 }, radius: 430 },
  { center: { x: 620, y: 1640 }, radius: 380 },
  { center: { x: 900, y: 2640 }, radius: 450 },
];

/** The far layer: the mown stripes of the lawn, earth around the stones of the path, and the sun. */
function paintFloor(random: () => number): Painting {
  // The stripes are under the blur of the floor: the mower has no hard edge.
  const mown = (under: Sheet) => {
    const step = 10;
    for (let y = 0; y < under.tile; y += step) {
      for (let x = 0; x < WIDTH; x += step) {
        const way = mownAt({ x, y: y + step / 2 }, under.tile, MOWN.count, MOWN.slope);
        under.context.fillStyle =
          way > 0 ? hsl(88, 46, 42, 0.42 * way) : hsl(140, 46, 6, -0.42 * way);
        under.context.fillRect(x, y, step, step);
      }
    }
  };
  const grass: Clouds[] = [{ tones: GRASS.slice(0, 4), count: 46, sizes: [60, 170], alpha: 0.35 }];
  const sheet = floorSheet(random, FLOOR, grass, mown);
  const { tile } = sheet;
  paintStrokes(sheet, GRASS, 0.8, 17000, () => {
    const center = anywhere(random);
    const way = mownAt(center, tile, MOWN.count, MOWN.slope);
    // The mower bends the blades along its way: up in the one stripe, down in the next one.
    const lean = (way > 0 ? -0.4 : Math.PI - 0.4) + between(random, -0.45, 0.45);
    return {
      center,
      length: between(random, 15, 34),
      width: between(random, 2.2, 4.4),
      angle: lean,
      light: 0.48 + 0.25 * way + between(random, -0.3, 0.3),
    };
  });
  for (const { center, radius } of stonesOf()) {
    drawTurned(sheet, random, center, 0, radius * 1.4, (own, dice) => {
      fill(own, toneColor(EARTH, -10, 0.55), () => {
        const edge = blob(dice, { x: 4, y: 6 }, radius * 1.1, 0.06, 13);
        traceLine(own, edge, 0, true);
      });
    });
  }
  paintPools(sheet, random, {
    color: (alpha) => hsl(70, 50, 76, alpha),
    strength: 0.62,
    pools: SUN,
    mode: "overlay",
  });
  paintLeafShade(sheet, cosmeticRandom(SHADE_SEED + 1), twigsOf(), LEAF_SHADE, 0.62, false);
  return { canvas: softGround(sheet, 0.6, toneColor(FLOOR, 0)), tile };
}

/** Paints a large flat stone of the path: worn, with fine pits, pale lichen and a crack. */
function paintPathStone(context: Context, random: () => number, radius: number): void {
  const tone = { ...STONE, lightness: STONE.lightness + between(random, -5, 4) };
  const shape = blob(random, { x: 0, y: 0 }, radius, 0.08, 11, between(random, 0.84, 1), random());
  paintLump(context, shape, radius, tone, 0.5);
  within(
    context,
    () => {
      traceLine(context, shape, 0, true);
    },
    () => {
      for (const [lift, by] of [
        [-13, 0],
        [12, -1.2],
      ] as const) {
        fill(context, toneColor(tone, lift, 0.4), () => {
          for (let pit = 0; pit < 70; pit++) {
            const far = radius * Math.sqrt(random());
            const turn = random() * FULL;
            const place = { x: Math.cos(turn) * far + by, y: Math.sin(turn) * far + by };
            traceOval(context, place, between(random, 1, 3.4), between(random, 0.8, 2), turn, 0);
          }
        });
      }
      for (let patch = 0; patch < 3; patch++) {
        const turn = random() * FULL;
        const middle = { x: Math.cos(turn) * radius * 0.6, y: Math.sin(turn) * radius * 0.6 };
        fill(context, hsl(100, 12, 58, 0.22), () => {
          traceLine(context, blob(random, middle, radius * 0.2, 0.4, 12), 0, true);
        });
      }
    },
  );
}

/** Paints the beach ball from above: six panels that meet at its top, a round light and a deep shade. */
function paintBeachBall(context: Context, radius: number): void {
  roundShade(context, radius, radius * 0.34, 0.8);
  const panels: Tone[] = [
    { hue: 204, saturation: 34, lightness: 36 },
    { hue: 210, saturation: 8, lightness: 58 },
    { hue: 158, saturation: 26, lightness: 34 },
    { hue: 210, saturation: 8, lightness: 58 },
    { hue: 258, saturation: 18, lightness: 36 },
    { hue: 210, saturation: 8, lightness: 58 },
  ];
  // The pole of the ball is a little off its middle: nobody puts a ball down straight.
  const pole = { x: -radius * 0.2, y: radius * 0.16 };
  within(
    context,
    () => {
      traceOval(context, { x: 0, y: 0 }, radius, radius, 0, 0);
    },
    () => {
      panels.forEach((tone, index) => {
        const from = 0.3 + (index / panels.length) * FULL;
        const to = from + FULL / panels.length;
        const seam = (angle: number, back: boolean) => {
          const end = { x: Math.cos(angle) * radius * 1.1, y: Math.sin(angle) * radius * 1.1 };
          const bend = {
            x: (pole.x + end.x) / 2 - Math.sin(angle) * radius * 0.16,
            y: (pole.y + end.y) / 2 + Math.cos(angle) * radius * 0.16,
          };
          const goal = back ? pole : end;
          context.quadraticCurveTo(bend.x, bend.y, goal.x, goal.y);
        };
        fill(context, toneColor(tone, 0), () => {
          context.moveTo(pole.x, pole.y);
          seam(from, false);
          context.arc(0, 0, radius * 1.1, from, to);
          seam(to, true);
        });
      });
      fill(context, hsl(210, 8, 62), () => {
        traceOval(context, pole, radius * 0.15, radius * 0.15, 0, 0);
      });
      fill(
        context,
        glow(context, { x: -radius * 0.4, y: -radius * 0.45 }, 0, radius * 1.6, [
          hsl(210, 20, 92, 0.34),
          hsl(210, 20, 92, 0.06),
          hsl(225, 40, 5, 0.25),
          hsl(225, 40, 5, 0.66),
        ]),
        () => {
          traceOval(context, { x: 0, y: 0 }, radius, radius, 0, 0);
        },
      );
      stroke(context, hsl(100, 40, 46, 0.3), radius * 0.07, () => {
        context.arc(0, 0, radius * 0.95, 0.2, 1.5);
      });
    },
  );
  fill(context, hsl(210, 30, 92, 0.55), () => {
    traceOval(
      context,
      { x: -radius * 0.44, y: -radius * 0.48 },
      radius * 0.15,
      radius * 0.08,
      -0.75,
      0,
    );
  });
}

/** Paints the flying disc from above: a flat disc with a round edge, fine grooves and a printed ring. */
function paintFlyingDisc(context: Context, radius: number): void {
  const tone: Tone = { hue: 190, saturation: 34, lightness: 33 };
  roundShade(context, radius, radius * 0.16, 0.75);
  const disc = (size: number) => () => {
    traceOval(context, { x: 0, y: 0 }, size, size, 0, 0);
  };
  fill(context, toneColor(tone, -12), disc(radius));
  fill(
    context,
    glow(context, { x: -radius * 0.5, y: -radius * 0.55 }, 0, radius * 1.9, [
      toneColor(tone, 16),
      toneColor(tone, 2),
      toneColor(tone, -10),
    ]),
    disc(radius * 0.97),
  );
  stroke(context, toneColor(tone, -12, 0.5), radius * 0.05, disc(radius * 0.8));
  stroke(context, toneColor(tone, 18, 0.4), radius * 0.02, disc(radius * 0.765));
  for (let groove = 0; groove < 7; groove++) {
    stroke(
      context,
      toneColor(tone, groove % 2 === 0 ? -8 : 9, 0.3),
      1.4,
      disc(radius * (0.7 - groove * 0.03)),
    );
  }
  // The print: a ring of short pale rays around a star.
  fill(context, hsl(200, 10, 66, 0.55), () => {
    for (let ray = 0; ray < 12; ray++) {
      const from = (ray / 12) * FULL;
      traceLine(context, ringPiece(radius * 0.26, radius * 0.4, from, from + 0.26, 3), 0, true);
    }
    traceOval(context, { x: 0, y: 0 }, radius * 0.13, radius * 0.13, 0, 0);
  });
}

/** Paints the corner of the blanket that reaches in from the right, with its hem, its weave and its fringe. */
function paintBlanketCorner(sheet: Sheet, random: () => number): void {
  const { plaid, across, along, angle, center } = BLANKET;
  const outline = blanketOutline(BLANKET);
  const area = {
    left: -across / 2 - 20,
    top: -along / 2 - 20,
    wide: across + 40,
    high: along + 40,
  };
  drawTurned(sheet, random, center, angle, along, (context, dice) => {
    outlineShade(context, outline, 13, 0.7);
    for (const [color, wide] of [
      [toneColor(plaid.base, -16), 5],
      [toneColor(plaid.base, 2), 3],
    ] as const) {
      const own = cosmeticRandom(3);
      stroke(context, color, wide, () => {
        for (let x = -across / 2 + 8; x < across / 2; x += 13) {
          for (const end of [-1, 1]) {
            const y = (end * along) / 2;
            context.moveTo(x, y - end * 6);
            context.quadraticCurveTo(
              x + between(own, -7, 7),
              y + end * 14,
              x + between(own, -12, 12),
              y + end * between(own, 26, 38),
            );
          }
        }
      });
    }
    within(
      context,
      () => {
        traceLine(context, outline, 0, true);
      },
      () => {
        const wide = plaid.bands.map((band) => ({
          ...band,
          offset: band.offset * 1.6,
          width: band.width * 1.6,
        }));
        paintStripes(context, area, { ...plaid, bands: wide, period: plaid.period * 1.6 });
        paintWeave(context, dice, area, 5, 1);
      },
    );
    const hem = () => {
      traceLine(
        context,
        outline.map(({ x, y }) => ({ x: x * 0.97, y: y * 0.965 })),
        0,
        true,
      );
    };
    context.setLineDash([15, 10]);
    stroke(context, hsl(230, 30, 6, 0.5), 4, () => {
      context.translate(1.5, 2.5);
      hem();
      context.translate(-1.5, -2.5);
    });
    stroke(context, toneColor(plaid.base, 22, 0.8), 3, hem);
    context.setLineDash([]);
  });
}

/** The middle layer: the path, the plants of the lawn, the things of the people and the corner of the blanket. */
function paintThings(random: () => number): Painting {
  const sheet = thingsSheet();
  const stones = stonesOf();
  const keep = [...stones, BALL, DISC, { center: HOLE, radius: 50 }];
  const onGrass = (reach: number) => (place: Point) =>
    clearOf(place, reach, keep, FORM_TILE) && !(place.x > 1080 && place.y > 560 && place.y < 1860);
  for (const { center, radius } of stones) {
    drawTurned(sheet, random, center, 0, radius * 1.3, (context, dice) => {
      paintPathStone(context, dice, radius);
    });
  }
  drawTurned(sheet, random, HOLE, 0, 60, (context, dice) => {
    paintNestHole(context, dice, 34, EARTH);
  });
  const plants = { turned: false, where: (own: () => number) => atSides(own, 620) };
  scatter(sheet, random, {
    ...{ ...plants, count: 12, apart: 300, reach: 130, free: onGrass(220) },
    paint: (context, own) => {
      paintDandelionLeaves(context, own, between(own, 84, 122));
    },
  });
  // Clover in patches: many leaves around one place.
  for (let patch = 0; patch < 13; patch++) {
    const middle = atSides(random, 640);
    for (let leaf = 0; leaf < 15; leaf++) {
      const place = {
        x: middle.x + between(random, -110, 110),
        y: (middle.y + between(random, -90, 90) + FORM_TILE) % FORM_TILE,
      };
      if (!onGrass(60)(place)) continue;
      drawTurned(sheet, random, place, 0, 50, (context, own) => {
        paintClover(context, own, between(own, 17, 27));
      });
    }
  }
  for (const { center, size } of daisiesOf()) {
    drawTurned(sheet, random, center, 0, size * 1.4, (context, own) => {
      paintDaisy(context, own, size);
    });
  }
  scatter(sheet, random, {
    ...{ ...plants, count: 8, apart: 420, reach: 110, free: onGrass(170) },
    paint: (context, own) => {
      paintDandelionClock(context, own, between(own, 48, 66));
    },
  });
  paintBlanketCorner(sheet, random);
  drawTurned(sheet, random, DISC.center, 0.4, 190, (context) => {
    paintFlyingDisc(context, DISC.radius);
  });
  drawTurned(sheet, random, BALL.center, 0, 260, (context) => {
    paintBeachBall(context, BALL.radius);
  });
  castShade(sheet, hsl(150, 50, 4), { x: 5, y: 7 }, 0.6, 1.2);
  paintLeafShade(sheet, cosmeticRandom(SHADE_SEED + 1), twigsOf(), LEAF_SHADE, 0.5, true);
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** The daisies: some groups at the sides. The bumblebees need the same places. */
function daisiesOf(): { center: Point; size: number }[] {
  const random = cosmeticRandom(FLOWER_SEED);
  const keep = [...stonesOf(), BALL, DISC];
  return [
    { x: 150, y: 250 },
    { x: 1400, y: 330 },
    { x: 660, y: 900 },
    { x: 130, y: 1330 },
    { x: 620, y: 2180 },
    { x: 1450, y: 2230 },
    { x: 170, y: 2900 },
    { x: 1000, y: 3090 },
  ].flatMap((middle, group) =>
    Array.from({ length: group % 2 === 0 ? 8 : 6 }, () => ({
      center: {
        x: middle.x + between(random, -130, 130),
        y: (middle.y + between(random, -110, 110) + FORM_TILE) % FORM_TILE,
      },
      size: between(random, 24, 40),
    })).filter(({ center }, index, all) =>
      [
        clearOf(center, 60, keep, FORM_TILE),
        ...all
          .slice(0, index)
          .map((other) => Math.hypot(other.center.x - center.x, other.center.y - center.y) > 52),
      ].every(Boolean),
    ),
  );
}

/** Ants that walk from their hole to the blanket and carry crumbs back. */
function workersOf(): Workers {
  const path = [
    HOLE,
    { x: 760, y: 1500 },
    { x: 900, y: 1530 },
    { x: 1060, y: 1400 },
    { x: 1230, y: 1340 },
    { x: 1420, y: 1250 },
  ];
  const trail = trailAlong(smoothPath(path, 14), CRUMB_ANTS);
  return workersOn(FORM_TILE, [trail], LIFE_SEED);
}

/** Cabbage whites over the lawn, and bumblebees on the daisies. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(LIFE_SEED + 2);
  const flowers = daisiesOf().map(({ center, size }) => ({ center, radius: size }));
  const routes = [
    { x: 160, y: 270 },
    { x: 640, y: 2180 },
    { x: 1440, y: 2230 },
  ]
    .map((home) => flowerRoute(random, flowers, home, 190, FORM_TILE))
    .filter((route) => route.length >= 2);
  return {
    ...{ speed: PICNIC_FORM_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.14 },
    fliers: [
      ...butterflies(random, "cabbage-white", [
        { center: { x: 260, y: 700 }, reach: 210, pair: true },
        { center: { x: 1300, y: 2420 }, reach: 190, pair: false },
      ]),
      ...stopFliers(random, "bumblebee", BUMBLEBEE_PLAN, routes),
    ],
  };
}

/** The near layer: long blades of grass that the mower missed at the two edges, a little out of focus. */
function paintNear(random: () => number): Painting {
  const tile = 3000;
  const sheet = createSheet(512, 1024, tile);
  for (let index = 0; index < 70; index++) {
    const right = index % 2 === 1;
    const group = Math.floor(index / 10);
    const base = {
      x: right ? WIDTH + 24 : -24,
      y: (((group + 0.5) * tile) / 7 + between(random, -110, 110) + tile) % tile,
    };
    const long = between(random, 130, 270);
    const angle = (right ? Math.PI : 0) + between(random, -0.6, 0.6);
    const shape = blade(base, angle, long, 10, 9, between(random, -36, 36));
    fill(sheet.context, hsl(between(random, 92, 124), 40, between(random, 11, 20)), () => {
      for (const shift of wrapShifts(base.y, long, tile)) traceBlade(sheet.context, shape, shift);
    });
  }
  sheet.context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, hsl(140, 40, 4), 256, 3), { x: 26, y: 36 }, 0.4);
  sheet.context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.2), tile };
}

/** The form "lawn": the mown lawn of the park at noon. */
export const LAWN_ART: SceneArt = {
  ground: { paint: paintFloor, speed: PICNIC_FORM_SPEED },
  plants: { paint: paintThings, speed: PICNIC_FORM_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: paintNear,
  blur: (random) => paintBlurLeaves(random, hsl(120, 44, 8, 0.5)),
  haze: new Color(0.035, 0.095, 0.03),
  lights: DAY_LIGHTS,
  dust: DAY_DUST,
};
