import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { gnatColumn, type Fliers } from "./fliers.ts";
import { FORM_TILE, thingsSheet } from "./forest-kit.ts";
import {
  daylightOf,
  finishThings,
  floorWithThings,
  GREENHOUSE_FORM_SPEED,
  ORIGIN,
  paintAir,
  paintDarkBlade,
  paintGlassRoof,
  shade,
  type Daylight,
  type Random,
} from "./greenhouse-form-kit.ts";
import {
  BLOOMS,
  paintBasket,
  paintCorkSlab,
  paintMoss,
  paintPottedOrchid,
  type Bloom,
} from "./greenhouse-orchids-things.ts";
import { tomatoLeaf } from "./greenhouse-shapes.ts";
import { paintTomatoLeaf } from "./greenhouse-painter.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
  stroke,
  traceBlob,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import { between, blob, hsl, pick, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { paintGravel } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { cloudPattern } from "./water-patterns.ts";
import { loneSpiders, workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the form "orchids" of the greenhouse: the orchid house. The glass is white with lime, and the light is
 * pale and soft. Warm mist drifts over all. The floor is made of wet slate, with moss in its joints. Orchids in clay pots
 * and in baskets of slats stand at the sides, and slabs of cork bark with orchids and baskets hang from the frame of the
 * roof: they are near to the camera and move faster than the floor. The middle is the open floor.
 */

/** The gravel of the path: a cool gray, wet. */
const GRAVEL: Tone[] = [
  { hue: 170, saturation: 6, lightness: 30 },
  { hue: 190, saturation: 6, lightness: 27 },
  { hue: 40, saturation: 6, lightness: 29 },
  { hue: 200, saturation: 5, lightness: 33 },
];
/** The old wood of the benches, green with algae. */
const BENCH: Tone = { hue: 60, saturation: 10, lightness: 27 };
/** The benches at the two sides: the front edge of each, as a distance from the wall. */
const BENCH_EDGE = 470;

/** The pale light through the white glass: wide, soft, and the bars show little. */
const LIGHT: Daylight = {
  seed: 6301,
  count: 9,
  sun: { hue: 70, saturation: 14, lightness: 80 },
  strength: 0.08,
  bars: 0.1,
};

/** The far layer: the gravel path in the middle, the benches of slats at the sides, puddles, and the pots on the benches. */
function paintFloor(random: Random): Painting {
  const sheet = createSheet(1024, 2048, FORM_TILE);
  const { context, tile } = sheet;
  context.fillStyle = hsl(170, 8, 20);
  context.fillRect(0, 0, WIDTH, tile);
  paintGravel(sheet, random, {
    count: 4200,
    sizes: [4, 9],
    tones: GRAVEL,
    where: (own) => ({
      x: between(own, BENCH_EDGE - 30, WIDTH - BENCH_EDGE + 30),
      y: own() * tile,
    }),
    shade: shade(0.4),
  });
  // Puddles on the path: dark, with the pale light of the white glass in them.
  for (let index = 0; index < 4; index++) {
    const center = { x: between(random, 640, WIDTH - 640), y: ((index + random()) * tile) / 4 };
    drawTurned(sheet, random, center, Math.PI / 2, 260, (own, draws) => {
      const shape = blob(
        draws,
        ORIGIN,
        between(draws, 140, 220),
        0.22,
        12,
        between(draws, 0.45, 0.6),
        0,
      );
      for (const [part, alpha] of [
        [1.06, 0.25],
        [1, 0.45],
        [0.9, 0.4],
      ] as const) {
        fill(own, hsl(170, 20, 10, alpha), () => {
          traceBlob(
            own,
            shape.map(({ x, y }) => ({ x: x * part, y: y * part })),
            0,
          );
        });
      }
      fill(own, hsl(80, 10, 70, 0.08), () => {
        traceBlob(
          own,
          shape.map(({ x, y }) => ({ x: x * 0.55 - 30, y: y * 0.3 - 16 })),
          0,
        );
      });
    });
  }
  for (const right of [false, true]) {
    const slats = 9;
    const wide = BENCH_EDGE / slats;
    for (let slat = 0; slat < slats; slat++) {
      const left = right ? WIDTH - (slat + 1) * wide : slat * wide;
      const front = slat === (right ? 0 : slats - 1) ? 6 : 0;
      context.fillStyle = hsl(150, 24, 5);
      context.fillRect(left, 0, wide, tile);
      const tone = { ...BENCH, lightness: BENCH.lightness + between(random, -2, 2) + front * 0.5 };
      context.fillStyle = toneColor(tone, 0);
      context.fillRect(left + 4, 0, wide - 8, tile);
      context.fillStyle = toneColor(tone, 7, 0.5);
      context.fillRect(left + 5, 0, 4, tile);
      context.fillStyle = shade(0.5);
      context.fillRect(left + wide - 7, 0, 3, tile);
    }
    // The front board of the bench throws a shade on the gravel.
    const edge = right ? WIDTH - BENCH_EDGE : BENCH_EDGE;
    context.fillStyle = shade(0.35);
    context.fillRect(right ? edge - 26 : edge, 0, 26, tile);
  }
  // Algae and moss on the slats, and moss at the edges of the path.
  stroke(context, hsl(98, 26, 20, 0.6), 9, () => {
    for (let index = 0; index < 160; index++) {
      const inside = between(random, 0, BENCH_EDGE + 40);
      const x = random() < 0.5 ? inside : WIDTH - inside;
      const y = random() * tile;
      context.moveTo(x, y);
      context.lineTo(x + between(random, -6, 6), y + between(random, 20, 70));
    }
  });
  const light = daylightOf(LIGHT);
  context.drawImage(light, 0, 0, WIDTH, tile);
  return floorWithThings(sheet, hsl(150, 18, 12), light, (things) => {
    paintFloorThings(things, random);
  });
}

/** The pots, the baskets and the moss on the floor, at the two sides. */
function paintFloorThings(sheet: Sheet, random: Random): void {
  const put = (
    at: Point,
    reach: number,
    draw: (context: CanvasRenderingContext2D, own: Random) => void,
  ) => {
    drawTurned(sheet, random, at, 0, reach, draw);
  };
  const bloom = (): Bloom =>
    pick(random, BLOOMS, {
      petal: { hue: 44, saturation: 24, lightness: 72 },
      lip: { hue: 28, saturation: 34, lightness: 46 },
    });
  for (let index = 0; index < 18; index++) {
    const inside = between(random, 440, 540);
    const at = {
      x: index % 2 === 0 ? inside : WIDTH - inside,
      y: ((index + random()) * FORM_TILE) / 18,
    };
    put(at, 90, (context, own) => {
      paintMoss(context, own, between(own, 40, 80));
    });
  }
  for (let index = 0; index < 14; index++) {
    const inside = between(random, 240, 400);
    const at = {
      x: index % 2 === 0 ? inside : WIDTH - inside,
      y: ((index + between(random, 0.2, 0.8)) * FORM_TILE) / 14,
    };
    const flower = bloom();
    if (index % 3 === 1) {
      put(at, 230, (context, own) => {
        paintBasket(context, own, 170, flower);
      });
    } else {
      const radius = between(random, 54, 66);
      put(at, radius * 3.4, (context, own) => {
        paintPottedOrchid(context, own, radius, flower);
      });
    }
  }
}

/** The middle layer: the slabs of cork and the baskets that hang from the frame, high over the floor. */
function paintHanging(random: Random): Painting {
  const sheet = thingsSheet();
  const bloom = (): Bloom =>
    pick(random, BLOOMS, {
      petal: { hue: 352, saturation: 26, lightness: 58 },
      lip: { hue: 350, saturation: 30, lightness: 40 },
    });
  for (const right of [false, true]) {
    const count = 9;
    for (let index = 0; index < count; index++) {
      const y = ((index + (right ? 0.5 : 0) + between(random, -0.15, 0.15)) * FORM_TILE) / count;
      const flower = bloom();
      const turn = between(random, -0.3, 0.3) + Math.PI / 2;
      if (index % 2 === 0) {
        const x = right ? WIDTH - between(random, 110, 190) : between(random, 110, 190);
        drawTurned(sheet, random, { x, y }, turn, 220, (context, own) => {
          paintCorkSlab(context, own, between(own, 230, 290), flower);
        });
      } else {
        const x = right ? WIDTH - between(random, 170, 250) : between(random, 170, 250);
        drawTurned(sheet, random, { x, y }, between(random, -0.3, 0.3), 220, (context, own) => {
          paintBasket(context, own, 190, flower);
          // The four wires to the hook.
          stroke(context, hsl(200, 6, 46, 0.7), 2, () => {
            for (const [cx, cy] of [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1],
            ] as const) {
              context.moveTo(cx * 95, cy * 95);
              context.lineTo(cx * 20, cy * 20);
            }
          });
          fill(context, hsl(200, 6, 40), () => {
            context.arc(0, 0, 6, 0, FULL);
          });
        });
      }
    }
  }
  finishThings(sheet, daylightOf({ ...LIGHT, bars: 0 }), {
    by: { x: 22, y: 30 },
    alpha: 0.45,
    soft: 3,
  });
  return { canvas: sheet.canvas, tile: sheet.tile };
}

/** The near layer: the white glass of the roof, and dark ferns under it. */
function paintNear(random: Random): Painting {
  return paintGlassRoof(random, {
    mist: { hue: 60, saturation: 10, lightness: 84 },
    strength: 0.2,
    drops: 30,
    wash: 0.1,
    bars: { hue: 150, saturation: 8, lightness: 12 },
    under: (sheet, own) => {
      for (let index = 0; index < 12; index++) {
        const right = index % 2 === 1;
        const base = { x: right ? WIDTH + 20 : -20, y: ((index + own()) * sheet.tile) / 12 };
        const angle = (right ? Math.PI : 0) + between(own, -0.6, 0.6);
        if (index % 3 === 0) {
          paintDarkBlade(sheet, base, angle, between(own, 160, 220), between(own, 40, 60), {
            hue: 140,
            saturation: 22,
            lightness: 10,
          });
          continue;
        }
        const shape = tomatoLeaf(
          own,
          base,
          angle,
          between(own, 160, 220),
          5,
          between(own, -30, 30),
        );
        sheet.context.save();
        paintTomatoLeaf(sheet.context, shape, { hue: 128, saturation: 24, lightness: 11 }, 0);
        sheet.context.restore();
      }
    },
  });
}

/** Small spiders hunt on the wet slate in the middle. */
function workersOf(): Workers {
  const trails = loneSpiders(cosmeticRandom(6311), {
    tile: FORM_TILE,
    count: 4,
    left: 640,
    right: WIDTH - 640,
    keepFree: [],
  });
  return workersOn(FORM_TILE, trails, 6312);
}

/** Fungus gnats dance over the pots at the sides. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(6321);
  return {
    speed: GREENHOUSE_FORM_SPEED,
    tile: FORM_TILE,
    light: { kind: "sun" },
    lift: 0.08,
    fliers: [
      ...gnatColumn(random, { x: 470, y: 900 }, 8),
      ...gnatColumn(random, { x: WIDTH - 480, y: 2400 }, 8),
    ],
  };
}

/** The pale light under the white glass: the sun is weak, and much light comes from all sides. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#f4f6ee", strength: 1.55, from: [-0.5, 0.7, 1] }],
  around: { color: "#eaf0ea", strength: 1.3 },
};

/** The form "orchids": the misty orchid house. */
export const ORCHIDS_ART: SceneArt = {
  ground: { paint: paintFloor, speed: GREENHOUSE_FORM_SPEED },
  plants: { paint: paintHanging, speed: 46 },
  workers: workersOf,
  fliers: fliersOf,
  near: paintNear,
  blur: (random) =>
    paintAir(random, {
      shafts: null,
      clouds: {
        count: 14,
        color: { hue: 120, saturation: 10, lightness: 88 },
        strength: 0.08,
        edge: 420,
      },
    }),
  haze: new Color(0.018, 0.028, 0.026),
  lights: LIGHTS,
  dust: 0.1,
  water: {
    films: [
      {
        // The warm mist of the orchid house: thin clouds that drift slowly over all.
        ...{ pattern: cloudPattern, join: "both", size: { x: 1700, y: 1400 } },
        ...{
          drifts: [
            { x: 10, y: -8 },
            { x: -14, y: 6 },
          ],
          flow: 0.3,
        },
        ...{ color: "#e2e8e2", strength: 0.16, from: 0.25, to: 0.9 },
        ...{ mode: "cover", over: "plants" },
      },
    ],
  },
};
