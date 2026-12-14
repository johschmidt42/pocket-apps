import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { lampMoths, type Fliers } from "./fliers.ts";
import { anywhere, atSides, castShade, FORM_TILE, thingsSheet, wash } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawMoved,
  drawTurned,
  fill,
  FULL,
  glow,
  shadeOf,
  soften,
  softGround,
  stroke,
  traceLeaf,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  hsl,
  leaf,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import {
  at,
  CRUMB_ANTS,
  fallenAround,
  paintBoards,
  paintCrumbs,
  paintCutlery,
  paintDrop,
  paintPuddle,
  PICNIC_FORM_SPEED,
  type ClothLook,
  type Context,
} from "./picnic-form-kit.ts";
import {
  APRICOT,
  BLACKBERRY,
  LAMP,
  paintBottle,
  paintClothJar,
  paintDrink,
  paintLantern,
  paintOpenJar,
  PLUM,
} from "./picnic-jar-things.ts";
import { paintBread } from "./picnic-table-things.ts";
import type { SceneArt } from "./scene-art.ts";
import { smoothPath, trailAlong, workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the form "jars" of the picnic: the jam on the table in the blue evening, seen from above. The boards are
 * wet with dew and run across the field. Jars with cloth lids, open jars of jam, bottles and glasses stand at the sides.
 * Three lanterns throw a soft warm light on the wood, and moths fly around them. Jam dripped everywhere: the wasps come
 * for it.
 */

const WOOD: Tone[] = [
  { hue: 216, saturation: 30, lightness: 14 },
  { hue: 222, saturation: 28, lightness: 17 },
  { hue: 210, saturation: 30, lightness: 12 },
  { hue: 218, saturation: 24, lightness: 20 },
];
const PAPER: Tone = { hue: 214, saturation: 14, lightness: 48 };
/** The checks of the cloth lids. */
const CHECKS: ClothLook[] = [
  { hue: 212, saturation: 38, lightness: 24 },
  { hue: 152, saturation: 28, lightness: 21 },
  { hue: 262, saturation: 22, lightness: 27 },
].map((tone) => ({
  base: PAPER,
  bands: [{ offset: 0, width: 17, tone, alpha: 0.72 }],
  ...{ period: 34, crossed: true },
}));
const GREEN_GLASS: Tone = { hue: 154, saturation: 36, lightness: 16 };
const BROWN_GLASS: Tone = { hue: 20, saturation: 44, lightness: 15 };
const BLUE_GLASS: Tone = { hue: 206, saturation: 44, lightness: 22 };
const TEA: Tone = { hue: 20, saturation: 46, lightness: 22 };
const WATER: Tone = { hue: 200, saturation: 26, lightness: 30 };

/** The lanterns: the moths need the same places. */
const LANTERNS: Point[] = [
  { x: 330, y: 2520 },
  { x: 1300, y: 1560 },
  { x: 290, y: 560 },
];

/** Lays the light of the lanterns over a layer: a warm pool around each, with four brighter fans out of its panes. */
function shineLanterns(sheet: Sheet, strength: number, mode: GlobalCompositeOperation): void {
  const light = createSheet(256, 512, sheet.tile);
  const { context } = light;
  for (const lamp of LANTERNS) {
    for (const shift of wrapShifts(lamp.y, 560, sheet.tile)) {
      const pool = [0.95, 0.5, 0.2, 0.05, 0].map((part) => toneColor(LAMP, 8, strength * part));
      fill(context, glow(context, lamp, shift, 560, pool), () => {
        traceOval(context, lamp, 560, 560, 0, shift);
      });
      for (let side = 0; side < 4; side++) {
        const turn = 0.2 + (side * Math.PI) / 2;
        const fan = [0.5, 0.2, 0].map((part) => toneColor(LAMP, 12, strength * part));
        fill(context, glow(context, lamp, shift, 470, fan), () => {
          context.moveTo(lamp.x, lamp.y + shift);
          context.arc(lamp.x, lamp.y + shift, 470, turn - 0.5, turn + 0.5);
          context.closePath();
        });
      }
    }
  }
  sheet.context.globalCompositeOperation = mode;
  sheet.context.drawImage(soften(light, 3), 0, 0, WIDTH, sheet.tile);
  sheet.context.globalCompositeOperation = "source-over";
}

/** The far layer: wet boards across the field, rings that glasses left on them, the sky in the wet, and the light. */
function paintFloor(random: () => number): Painting {
  const sheet = createSheet(1024, 2048, FORM_TILE);
  paintBoards(sheet, random, { tones: WOOD, count: 15, way: "across", grain: 1.1 });
  // The evening sky in the thin film of dew: long soft streaks along the boards.
  const sky = createSheet(256, 512, FORM_TILE);
  for (let streak = 0; streak < 60; streak++) {
    const place = anywhere(random);
    const wide = between(random, 90, 330);
    fill(sky.context, hsl(212, 44, 66, between(random, 0.05, 0.16)), () => {
      for (const shift of wrapShifts(place.y, 60, FORM_TILE)) {
        traceOval(
          sky.context,
          place,
          wide,
          between(random, 7, 24),
          between(random, -0.06, 0.06),
          shift,
        );
      }
    });
  }
  sheet.context.drawImage(soften(sky, 2), 0, 0, WIDTH, FORM_TILE);
  for (let ring = 0; ring < 11; ring++) {
    const place = anywhere(random, 120);
    const size = between(random, 62, 92);
    const from = random() * FULL;
    drawTurned(sheet, random, place, from, size * 1.2, (context) => {
      for (const [color, wide, by] of [
        [hsl(216, 40, 5, 0.6), 9, 0],
        [hsl(212, 40, 60, 0.2), 3, -3],
      ] as const) {
        stroke(context, color, wide, () => {
          context.arc(by, by, size, 0, 4.9);
        });
      }
    });
  }
  shineLanterns(sheet, 0.72, "overlay");
  shineLanterns(sheet, 0.16, "source-over");
  return { canvas: softGround(sheet, 0.5, hsl(216, 30, 12)), tile: FORM_TILE };
}

/** The middle layer: the jars, the bottles, the glasses and the lanterns, with jam, spoons and bread between them. */
function paintThings(random: () => number): Painting {
  const sheet = thingsSheet();
  const put = (
    center: Point,
    angle: number,
    reach: number,
    draw: (context: Context, own: () => number) => void,
  ) => {
    drawTurned(sheet, random, center, angle, reach, draw);
  };
  paintJam(sheet, random);
  paintDew(sheet, random);
  paintCrumbs(sheet, random, {
    places: fallenAround(random, { x: 1330, y: 520 }, 34, 120, 360),
    ...{ sizes: [4, 13], tone: { hue: 26, saturation: 28, lightness: 34 } },
  });
  // Fallen leaves of the evening wind.
  for (let index = 0; index < 11; index++) {
    put(atSides(random, 640), random() * FULL, 90, (context, own) => {
      const long = between(own, 60, 96);
      const shape = leaf({ x: -long / 2, y: 0 }, 0, long, long * 0.46, 6);
      const tone: Tone = { hue: pick(own, [32, 90, 140], 90), saturation: 20, lightness: 22 };
      fill(context, toneColor(tone, between(own, -4, 4)), () => {
        traceLeaf(context, shape, 0);
      });
      stroke(context, toneColor(tone, 13, 0.6), 2, () => {
        context.moveTo(-long / 2, 0);
        context.lineTo(long * 0.46, 0);
      });
    });
  }
  put({ x: 1330, y: 520 }, 0.35, 220, (context) => {
    paintBread(context, 138, true);
  });
  put({ x: 560, y: 2140 }, 0.7, 260, (context) => {
    paintCutlery(context, "spoon");
  });
  put({ x: 1090, y: 840 }, 2.3, 260, (context) => {
    paintCutlery(context, "knife");
  });
  put({ x: 1180, y: 2960 }, -0.5, 260, (context) => {
    paintCutlery(context, "spoon");
  });
  // The low things first, then the tall ones: the shade of a bottle falls on a glass, not the other way round.
  for (const [x, y, size, drink] of [
    [220, 1170, 82, TEA],
    [1430, 2360, 80, WATER],
    [560, 320, 76, WATER],
  ] as const) {
    put({ x, y }, 0, 170, (context, own) => {
      paintDrink(context, own, size, drink);
    });
  }
  for (const [x, y, size, jam] of [
    [270, 2060, 138, BLACKBERRY],
    [1390, 890, 132, APRICOT],
    [1400, 2760, 140, PLUM],
    [390, 1480, 112, APRICOT],
  ] as const) {
    put({ x, y }, 0, 220, (context, own) => {
      paintOpenJar(context, own, size, jam);
    });
  }
  for (const [x, y, size, turn, nth] of [
    [180, 1760, 124, 0.3, 0],
    [1400, 1990, 134, -0.4, 1],
    [1440, 230, 122, 0.9, 2],
    [200, 2900, 130, 0.1, 1],
    [1180, 3180, 112, 0.6, 0],
  ] as const) {
    const look = CHECKS[nth];
    if (look === undefined) continue;
    put({ x, y }, turn, 250, (context, own) => {
      paintClothJar(context, own, size, look);
    });
  }
  for (const [x, y, size, glass, cork] of [
    [150, 870, 88, GREEN_GLASS, true],
    [1500, 1230, 84, BROWN_GLASS, false],
    [130, 2290, 78, BLUE_GLASS, false],
    [1230, 2180, 74, GREEN_GLASS, false],
    [1180, 90, 80, BROWN_GLASS, true],
    [480, 2830, 70, BLUE_GLASS, true],
  ] as const) {
    put({ x, y }, 0, 230, (context) => {
      paintBottle(context, size, glass, cork);
    });
  }
  castShade(sheet, hsl(226, 55, 4), { x: 6, y: 8 }, 0.6, 1.4);
  // The evening takes the light out of all, then the lanterns give some of it back.
  wash(sheet, hsl(220, 50, 10, 0.3));
  shineLanterns(sheet, 0.3, "source-atop");
  for (const lamp of LANTERNS) {
    put(lamp, 0.2, 190, (context) => {
      paintLantern(context, 112);
    });
  }
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** Jam on the boards: smears where the spoons lay, and rows of drops between the jars. */
function paintJam(sheet: Sheet, random: () => number): void {
  const jams: [number, number, number, Tone][] = [
    [470, 2060, 58, BLACKBERRY],
    [1180, 930, 52, APRICOT],
    [1230, 2800, 60, PLUM],
    [560, 1520, 42, APRICOT],
  ];
  for (const [x, y, size, jam] of jams) {
    const wet = { ...jam, lightness: jam.lightness + 9 };
    drawTurned(sheet, random, { x, y }, 0, size * 1.6, (context, own) => {
      paintPuddle(context, own, size, wet);
      at(context, { x: size * 0.2, y: size * 0.1 }, 0, () => {
        paintPuddle(context, own, size * 0.6, wet);
      });
    });
    for (const place of fallenAround(random, { x, y }, 12, size * 1.2, size * 5)) {
      const size2 = between(random, 6, 18);
      const center = { x: place.x, y: (place.y + FORM_TILE) % FORM_TILE };
      drawTurned(sheet, random, center, 0, 30, (context, own) => {
        paintDrop(context, own, { x: 0, y: 0 }, size2, wet, 0.95);
      });
    }
  }
}

/** The dew: many small clear drops on the boards. They are faint: a bright drop looks like a shot. */
function paintDew(sheet: Sheet, random: () => number): void {
  const dew: Tone = { hue: 212, saturation: 30, lightness: 26 };
  for (let index = 0; index < 190; index++) {
    const size = 2.5 + 8 * random() ** 3;
    drawTurned(sheet, random, anywhere(random), 0, 20, (context, own) => {
      paintDrop(context, own, { x: 0, y: 0 }, size, dew, 0.5);
    });
  }
}

/** Ants that are still awake: they walk to the bread and to the spilled jam. */
function workersOf(): Workers {
  const paths = [
    [
      { x: 1690, y: 660 },
      { x: 1560, y: 640 },
      { x: 1480, y: 560 },
      { x: 1390, y: 540 },
    ],
    [
      { x: -80, y: 1620 },
      { x: 100, y: 1590 },
      { x: 260, y: 1640 },
      { x: 420, y: 1600 },
      { x: 540, y: 1540 },
    ],
  ];
  const trails = paths.map((path) => trailAlong(smoothPath(path, 14), CRUMB_ANTS));
  return workersOn(FORM_TILE, trails, 8627);
}

/** The moths around the lanterns. The view has one lamp for the shadows: the first one. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(8629);
  return {
    ...{ speed: PICNIC_FORM_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.05 },
    fliers: LANTERNS.flatMap((lamp) =>
      lampMoths(random, lamp, 3).map((moth) => ({ ...moth, radius: moth.radius + 80 })),
    ),
  };
}

/** The near layer: twigs with leaves over the table at the two edges, nearly black against the evening. */
function paintNear(random: () => number): Painting {
  const tile = 3400;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  for (let twig = 0; twig < 5; twig++) {
    const right = twig % 2 === 0;
    const start = {
      x: right ? WIDTH + 30 : -30,
      y: ((twig + between(random, 0.2, 0.8)) * tile) / 5,
    };
    const angle = (right ? Math.PI : 0) + between(random, -0.45, 0.45);
    const long = between(random, 190, 320);
    const leaves = Array.from({ length: 9 }, (_, index) => {
      const base = away(start, angle, (long * (index + 1)) / 9);
      const turn = angle + (index % 2 === 0 ? 1 : -1) * between(random, 0.5, 1.1);
      const size = between(random, 70, 118) * (1.1 - index * 0.06);
      return leaf(base, turn, size, size * 0.5, 5);
    });
    for (const shift of wrapShifts(start.y, long + 130, tile)) {
      fill(context, hsl(206, 38, 6), () => {
        for (const shape of leaves) traceLeaf(context, shape, shift);
      });
      stroke(context, hsl(214, 34, 5), 10, () => {
        const tip = away(start, angle, long);
        context.moveTo(start.x, start.y + shift);
        context.lineTo(tip.x, tip.y + shift);
      });
    }
  }
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, hsl(226, 50, 3), 256, 3), { x: 28, y: 38 }, 0.45);
  context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.4), tile };
}

/** The nearest layer: soft round lights of the lanterns in the trees, far out of focus and very faint. */
function paintBlur(random: () => number): Painting {
  const tile = 4000;
  const sheet = createSheet(256, 512, tile);
  for (let index = 0; index < 9; index++) {
    const side = index % 2 === 0;
    const center = {
      x: side ? between(random, 0, 300) : WIDTH - between(random, 0, 300),
      y: ((index + random()) * tile) / 9,
    };
    const size = between(random, 60, 130);
    const warm = index % 3 !== 2;
    const color = (alpha: number) =>
      warm ? hsl(34, 30, 50, alpha * 0.7) : hsl(214, 50, 56, alpha);
    for (const shift of wrapShifts(center.y, size, tile)) {
      fill(sheet.context, color(0.07), () => {
        traceOval(sheet.context, center, size, size, 0, shift);
      });
      stroke(sheet.context, color(0.05), 12, () => {
        traceOval(sheet.context, center, size * 0.94, size * 0.94, 0, shift);
      });
    }
  }
  return { canvas: soften(sheet, 1.6), tile };
}

/** The blue evening: the sky is cool, and a lantern behind the figures lights their right edges. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#dbe6ff", strength: 1.9, from: [-0.6, 0.8, 1] },
    { color: "#ffb06c", strength: 0.95, from: [1, -0.3, -0.35] },
  ],
  around: { color: "#c6d2ff", strength: 0.85 },
};

/** The form "jars": the jars of jam in the blue evening. */
export const JARS_ART: SceneArt = {
  ground: { paint: paintFloor, speed: PICNIC_FORM_SPEED },
  plants: { paint: paintThings, speed: PICNIC_FORM_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: paintNear,
  blur: paintBlur,
  haze: new Color(0.018, 0.032, 0.085),
  lights: LIGHTS,
  dust: 0.1,
};
