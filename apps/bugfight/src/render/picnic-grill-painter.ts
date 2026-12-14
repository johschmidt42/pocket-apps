import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FOOD_FLY_PLAN, stopFliers, type Fliers } from "./fliers.ts";
import { placesApart } from "./forest-form-shapes.ts";
import {
  anywhere,
  castShade,
  floorSheet,
  FORM_TILE,
  paintMist,
  paintPools,
  paintStrokes,
  thingsSheet,
} from "./forest-kit.ts";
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
  traceBlade,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blade,
  hsl,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import {
  at,
  fallenAround,
  paintCrumbs,
  PICNIC_FORM_SPEED,
  roundShade,
  type Context,
} from "./picnic-form-kit.ts";
import {
  EMBER,
  paintCoal,
  paintCorn,
  paintGrate,
  paintLid,
  paintSausage,
  paintSkewer,
  paintTongs,
  paintTray,
} from "./picnic-grill-things.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "grill" of the picnic: the round grill at dusk, seen from above. Under the grate glow the
 * embers, in the gaps between lumps of charcoal with ash on them. They are hot at the edge and have burned down in the
 * middle: there the fight is. The grass around the grill is scorched, with ash and fallen coals on it. The lid, the
 * tongs and a steel tray with corn and skewers lie in the dark grass. Sparks fly up, and smoke drifts past.
 * It is also the place of "Popcorn!" and the arena of the harvestman: the flight starts over the grill.
 */

const FLOOR: Tone = { hue: 150, saturation: 20, lightness: 11 };
/** The grass in the dusk, from its dark blades to its light ones. */
const GRASS: Tone[] = [
  { hue: 176, saturation: 26, lightness: 8 },
  { hue: 160, saturation: 26, lightness: 13 },
  { hue: 138, saturation: 24, lightness: 19 },
  { hue: 106, saturation: 24, lightness: 26 },
];
/** The grass near the fire: dry and burned. */
const SCORCHED: Tone[] = [
  { hue: 24, saturation: 22, lightness: 4 },
  { hue: 26, saturation: 24, lightness: 8 },
  { hue: 28, saturation: 26, lightness: 14 },
  { hue: 30, saturation: 28, lightness: 22 },
];
const ASH: Tone = { hue: 220, saturation: 4, lightness: 34 };

/** The grill: its middle and the radius of its bowl. The field is 900 high: the grill is larger than it. */
const GRILL = { x: 800, y: 2430, radius: 668 };
const GRATE = GRILL.radius * 0.925;
const TRAY: Point = { x: 1120, y: 1090 };
const LID: Point = { x: 250, y: 690 };

/** The way from a place on the floor to the middle of the grill, over the seam of the tile if it is shorter. */
function fromGrill(place: Point): Point {
  const y =
    ((((place.y - GRILL.y + FORM_TILE / 2) % FORM_TILE) + FORM_TILE) % FORM_TILE) - FORM_TILE / 2;
  return { x: place.x - GRILL.x, y };
}

/** How hot the coals are at a place of the grill, from 0 to 1: the middle has burned down, and some spots are cold. */
function heatAt({ x, y }: Point): number {
  const far = Math.hypot(x, y) / GRATE;
  const ring = Math.min(Math.max((far - 0.36) / 0.42, 0), 1);
  const patches = 0.5 + 0.28 * Math.sin(x / 120 + 1.4) + 0.28 * Math.sin(y / 104 + x / 260 + 0.5);
  return Math.min(Math.max(0.1 + ring * patches * 0.95, 0), 1);
}

/** Paints the bowl of the grill with the embers and the coals, in its own units. */
function paintEmbers(context: Context, random: () => number): void {
  const { radius } = GRILL;
  const disc = (size: number) => () => {
    traceOval(context, { x: 0, y: 0 }, size, size, 0, 0);
  };
  roundShade(context, radius, 34, 1);
  fill(context, hsl(220, 16, 6), disc(radius));
  fill(context, hsl(220, 14, 3), disc(radius * 0.95));
  // The bed of embers under the coals: it shows in the gaps.
  const places = placesApart(random, 1e6, {
    count: 420,
    apart: 47,
    where: (own) => away({ x: 0, y: 0 }, own() * FULL, GRATE * 1.02 * Math.sqrt(own())),
  });
  for (const place of places) {
    const heat = heatAt(place);
    fill(
      context,
      glow(context, place, 0, 62, [
        toneColor(EMBER, -16 + 24 * heat, 0.9),
        toneColor(EMBER, -20 + 18 * heat, 0.55),
        toneColor(EMBER, -20, 0),
      ]),
      () => {
        traceOval(context, place, 62, 62, 0, 0);
      },
    );
  }
  for (const place of places) {
    at(context, place, 0, () => {
      paintCoal(context, random, between(random, 25, 33), heatAt(place) * between(random, 0.7, 1));
    });
  }
}

/** The far layer: the grass, burned near the grill, the ash on it, the bowl with its embers, and the light of them. */
function paintFloor(random: () => number): Painting {
  const sheet = floorSheet(random, FLOOR, [
    { tones: GRASS.slice(0, 3), count: 60, sizes: [70, 190], alpha: 0.4 },
    {
      tones: SCORCHED.slice(0, 3),
      ...{ count: 60, sizes: [80, 200], alpha: 0.6 },
      where: (own) => {
        const place = away(GRILL, own() * FULL, GRILL.radius * between(own, 0.9, 1.3));
        return { x: place.x, y: (place.y + FORM_TILE) % FORM_TILE };
      },
    },
  ]);
  const { context, tile } = sheet;
  for (const burned of [false, true]) {
    paintStrokes(sheet, burned ? SCORCHED : GRASS, 0.85, 9000, () => {
      const center = anywhere(random);
      const way = fromGrill(center);
      const near = (Math.hypot(way.x, way.y) - GRILL.radius) / 320;
      if (near < -0.12 || burned === near > between(random, 0.35, 1.1)) return null;
      return {
        center,
        length: between(random, 16, 38),
        width: between(random, 2.4, 4.6),
        // Near the fire, the dry blades lie flat and point away from it.
        angle: burned
          ? Math.atan2(way.y, way.x) + between(random, -0.7, 0.7)
          : -1.2 + between(random, -0.8, 0.8),
        light: between(random, 0, 1),
      };
    });
  }
  // Fine ash on the grass around the grill.
  for (let index = 0; index < 900; index++) {
    const place = away(GRILL, random() * FULL, GRILL.radius * (1 + 0.7 * random() ** 2));
    const y = (place.y + tile) % tile;
    fill(context, toneColor(ASH, between(random, -12, 8), between(random, 0.15, 0.6)), () => {
      traceOval(
        context,
        { x: place.x, y },
        between(random, 1.5, 7),
        between(random, 1, 3.5),
        random() * 3,
        0,
      );
    });
  }
  drawTurned(sheet, random, GRILL, 0, GRILL.radius * 1.1, paintEmbers);
  shineEmbers(sheet);
  paintPools(sheet, random, {
    color: (alpha) => hsl(216, 40, 70, alpha),
    strength: 0.6,
    pools: [
      { center: { x: 360, y: 420 }, radius: 420 },
      { center: { x: 1180, y: 960 }, radius: 460 },
    ],
    mode: "overlay",
  });
  return { canvas: softGround(sheet, 0.5, toneColor(FLOOR, 0)), tile };
}

/** The light of the embers: a soft glow over the coals, and a warm light on the grass around the bowl. */
function shineEmbers(sheet: Sheet): void {
  const light = createSheet(256, 512, sheet.tile);
  const { context } = light;
  const soft = (center: Point, radius: number, strength: number) => {
    for (const shift of wrapShifts(center.y, radius, sheet.tile)) {
      const colors = [
        toneColor(EMBER, 6, strength),
        toneColor(EMBER, 2, strength * 0.4),
        toneColor(EMBER, 0, 0),
      ];
      fill(context, glow(context, center, shift, radius, colors), () => {
        traceOval(context, center, radius, radius, 0, shift);
      });
    }
  };
  for (let x = -GRATE; x <= GRATE; x += 88) {
    for (let y = -GRATE; y <= GRATE; y += 88) {
      if (Math.hypot(x, y) > GRATE) continue;
      const heat = heatAt({ x, y });
      soft({ x: GRILL.x + x, y: GRILL.y + y }, 120, 0.3 * heat ** 2);
    }
  }
  for (let turn = 0; turn < FULL; turn += FULL / 18) {
    const place = away(GRILL, turn, GRILL.radius * 1.04);
    soft({ x: place.x, y: (place.y + sheet.tile) % sheet.tile }, 230, 0.13);
  }
  sheet.context.globalCompositeOperation = "lighter";
  sheet.context.drawImage(soften(light, 2), 0, 0, WIDTH, sheet.tile);
  sheet.context.globalCompositeOperation = "source-over";
}

/** Paints the rim of the bowl: black enamel with the cool sky at its top left and the fire at its inner edge. */
function paintRim(context: Context): void {
  const { radius } = GRILL;
  const ring = (size: number) => () => {
    traceOval(context, { x: 0, y: 0 }, size, size, 0, 0);
  };
  stroke(context, hsl(220, 18, 5), radius * 0.066, ring(radius * 0.972));
  stroke(context, hsl(220, 16, 12), radius * 0.04, ring(radius * 0.975));
  stroke(context, toneColor(EMBER, 2, 0.55), 5, ring(radius * 0.942));
  for (const [wide, lightness, alpha] of [
    [14, 34, 0.35],
    [5, 58, 0.6],
  ] as const) {
    stroke(context, hsl(220, 20, lightness, alpha), wide, () => {
      context.arc(0, 0, radius * 0.982, 3.3, 4.75);
    });
  }
  // Three rivets for the legs.
  for (const turn of [0.5, 2.6, 4.7]) {
    at(context, away({ x: 0, y: 0 }, turn, radius * 0.973), 0, () => {
      roundShade(context, 11, 4, 0.8);
      fill(
        context,
        glow(context, { x: -4, y: -4 }, 0, 18, [hsl(220, 12, 52), hsl(220, 12, 14)]),
        () => {
          traceOval(context, { x: 0, y: 0 }, 11, 11, 0, 0);
        },
      );
    });
  }
}

/** The middle layer: the grate with the food on it, the lid, the tongs, the tray, and the coals that fell out. */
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
  paintCrumbs(sheet, random, {
    places: [
      ...fallenAround(random, { x: 560, y: 1560 }, 34, 20, 320),
      ...fallenAround(random, { x: 1300, y: 1640 }, 30, 20, 260),
    ],
    ...{ sizes: [4, 13], tone: { hue: 225, saturation: 7, lightness: 12 } },
  });
  for (let index = 0; index < 26; index++) {
    const place = away(GRILL, random() * FULL, GRILL.radius * between(random, 1.1, 1.75));
    if (place.x < 0 || place.x > WIDTH) continue;
    put({ x: place.x, y: (place.y + FORM_TILE) % FORM_TILE }, 0, 60, (context, own) => {
      paintCoal(context, own, between(own, 15, 34), 0);
    });
  }
  put(LID, 0, 420, (context) => {
    paintLid(context, 300);
  });
  put({ x: 440, y: 1480 }, 0.12, 380, (context) => {
    paintTongs(context, 620);
  });
  put(TRAY, 0.12, 460, (context, own) => {
    paintTray(context, own, 660, 440);
    for (const [x, y, turn] of [
      [-150, -96, 0.1],
      [-170, 14, -0.06],
      [-140, 120, 0.08],
    ] as const) {
      at(context, { x, y }, turn, () => {
        paintCorn(context, own, 250);
      });
    }
    for (const [x, y, turn] of [
      [165, -70, 1.42],
      [235, 20, 1.6],
    ] as const) {
      at(context, { x, y }, turn, () => {
        paintSkewer(context, own, 370);
      });
    }
  });
  put({ x: 1330, y: 360 }, 0.8, 260, (context, own) => {
    paintSkewer(context, own, 400);
  });
  put({ x: GRILL.x, y: GRILL.y }, 0, GRILL.radius * 1.1, (context, own) => {
    paintRim(context);
    paintGrate(context, GRATE, 21, heatAt);
    for (const [x, y, turn] of [
      [-455, -150, 1.45],
      [-385, -120, 1.6],
      [-470, 170, 1.7],
    ] as const) {
      at(context, { x, y }, turn, () => {
        paintSausage(context, own, 235);
      });
    }
    for (const [x, y, turn] of [
      [440, -190, 1.3],
      [400, 190, 1.85],
    ] as const) {
      at(context, { x, y }, turn, () => {
        paintCorn(context, own, 270);
      });
    }
    at(context, { x: 300, y: -330 }, 0.7, () => {
      paintSkewer(context, own, 330);
    });
    at(context, { x: -250, y: 400 }, -2.5, () => {
      paintSkewer(context, own, 330);
    });
  });
  castShade(sheet, hsl(222, 45, 3), { x: 5, y: 7 }, 0.6, 1.3);
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** Some house flies on the tray: the last ones of the day. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(8521);
  const routes: Point[][] = [
    [
      { x: 970, y: 1000 },
      { x: 1280, y: 1060 },
      { x: 960, y: 1190 },
      { x: 1350, y: 1130 },
    ],
    [
      { x: 1290, y: 320 },
      { x: 1380, y: 420 },
      { x: 1250, y: 240 },
    ],
  ];
  return {
    ...{ speed: PICNIC_FORM_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.12 },
    fliers: stopFliers(random, "house-fly", FOOD_FLY_PLAN, routes),
  };
}

/** The near layer: dark grass at the two edges, with the light of the fire on some of its tips. */
function paintNear(random: () => number): Painting {
  const tile = 3000;
  const sheet = createSheet(512, 1024, tile);
  for (let index = 0; index < 64; index++) {
    const right = index % 2 === 1;
    const base = { x: right ? WIDTH + 24 : -24, y: random() * tile };
    const long = between(random, 120, 260);
    const angle = (right ? Math.PI : 0) + between(random, -0.6, 0.6);
    const shape = blade(base, angle, long, 10, 9, between(random, -30, 30));
    const color = index % 7 === 0 ? hsl(22, 34, 17) : hsl(160, 22, between(random, 3, 8));
    fill(sheet.context, color, () => {
      for (const shift of wrapShifts(base.y, long, tile)) traceBlade(sheet.context, shape, shift);
    });
  }
  sheet.context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, hsl(225, 40, 3), 256, 3), { x: 26, y: 36 }, 0.45);
  sheet.context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.3), tile };
}

/** The nearest layer: thin smoke that drifts over the grill. It is faint: no enemy can hide in it. */
function paintBlur(random: () => number): Painting {
  const tile = 4000;
  const sheet = createSheet(256, 512, tile);
  paintMist(sheet, random, 11, hsl(222, 14, 56, 0.07));
  paintMist(sheet, random, 7, hsl(20, 30, 46, 0.05));
  return { canvas: soften(sheet, 6), tile };
}

/** The dusk: a cool light from the sky, and the fire below and behind the figures. It lights their lower edges. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#dfe4fa", strength: 1.85, from: [-0.6, 0.8, 1] },
    { color: "#ff8a4c", strength: 1.05, from: [0.35, -1, -0.3] },
  ],
  around: { color: "#e2cfd0", strength: 0.85 },
};

/** The form "grill": the round grill with its embers at dusk. */
export const GRILL_ART: SceneArt = {
  ground: { paint: paintFloor, speed: PICNIC_FORM_SPEED },
  plants: { paint: paintThings, speed: PICNIC_FORM_SPEED },
  workers: null,
  fliers: fliersOf,
  near: paintNear,
  blur: paintBlur,
  haze: new Color(0.018, 0.017, 0.03),
  lights: LIGHTS,
  dust: 0.08,
  arena: GRILL.y - 40,
  sparks: { count: 26, color: "#ff5a1c", strength: 0.75 },
};
