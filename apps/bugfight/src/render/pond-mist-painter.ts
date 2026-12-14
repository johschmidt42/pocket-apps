import { Color } from "three";
import { branch, winding } from "./forest-form-shapes.ts";
import {
  castShade,
  floorSheet,
  FORM_TILE,
  onTile,
  paintStrokes,
  paintWood,
  thingsSheet,
} from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  FULL,
  paintLump,
  softGround,
  traceBlob,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  pick,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintMossCushion } from "./plant-brushes.ts";
import {
  BED_SPEED,
  paintDewThread,
  paintFallenLeaf,
  paintFar,
  paintGravel,
  paintNearby,
  paintSky,
  shoreOf,
  SURFACE_SPEED,
} from "./pond-form-kit.ts";
import { paintReeds } from "./pond-plants.ts";
import type { SceneArt } from "./scene-art.ts";
import { cloudPattern } from "./water-patterns.ts";

/**
 * The painter of the form "mist" of the pond: the shore in the early morning, seen from above. Pale gray green water lies
 * between two banks of wet pebbles. Roots of an alder reach into the water, and threads of spiders with dew hang between
 * them. Banks of mist drift over all of it, behind the figures.
 */

const WATER: Tone = { hue: 190, saturation: 17, lightness: 35 };
const STONES: Tone[] = [
  { hue: 204, saturation: 12, lightness: 34 },
  { hue: 190, saturation: 10, lightness: 42 },
  { hue: 214, saturation: 12, lightness: 28 },
  { hue: 168, saturation: 10, lightness: 38 },
  { hue: 30, saturation: 8, lightness: 40 },
];
/** The same stones under the water: all of them near to its color. */
const SUNK: Tone[] = [
  { hue: 190, saturation: 18, lightness: 30 },
  { hue: 184, saturation: 18, lightness: 36 },
  { hue: 200, saturation: 18, lightness: 26 },
  { hue: 172, saturation: 16, lightness: 32 },
];
const ROOT: Tone = { hue: 24, saturation: 14, lightness: 29 };
const MOSS: Tone[] = [
  { hue: 112, saturation: 22, lightness: 28 },
  { hue: 96, saturation: 24, lightness: 32 },
];
const SHADE = (alpha: number) => hsl(206, 34, 8, alpha);

/** The far layer: the water over the stones of the shore, which get lost in the deeper water of the middle. */
function paintBed(random: () => number): Painting {
  const sheet = floorSheet(random, WATER, [
    {
      tones: [
        { hue: 196, saturation: 20, lightness: 27 },
        { hue: 186, saturation: 18, lightness: 31 },
        { hue: 176, saturation: 16, lightness: 38 },
      ],
      ...{ count: 80, sizes: [110, 280], alpha: 0.4 },
    },
    {
      tones: [{ hue: 200, saturation: 12, lightness: 22 }],
      ...{ count: 46, sizes: [90, 180], alpha: 0.5, where: shoreOf(260) },
    },
  ]);
  paintGravel(sheet, random, {
    ...{ count: 1300, sizes: [7, 34], tones: SUNK, where: shoreOf(560, 1.25), shade: SHADE(0.3) },
  });
  // A veil of water over the stones: clearer at the shore.
  const veil = sheet.context.createLinearGradient(0, 0, WIDTH, 0);
  for (const [stop, alpha] of [
    [0, 0],
    [0.2, 0.35],
    [0.5, 0.75],
    [0.8, 0.35],
    [1, 0],
  ] as const) {
    veil.addColorStop(stop, hsl(190, 18, 33, alpha));
  }
  sheet.context.fillStyle = veil;
  sheet.context.fillRect(0, 0, WIDTH, FORM_TILE);
  paintStrokes(sheet, [WATER, { ...WATER, lightness: 47 }], 0.13, 420, () => ({
    center: { x: random() * WIDTH, y: random() * FORM_TILE },
    ...{ length: between(random, 60, 190), width: between(random, 2, 6) },
    ...{ angle: between(random, -0.08, 0.08), light: random() },
  }));
  paintSky(sheet, random, {
    ...{ count: 30, wide: [130, 330], flat: 0.22, color: hsl(196, 24, 66, 0.1) },
    where: (own) => ({ x: between(own, 300, WIDTH - 300), y: own() * FORM_TILE }),
  });
  return { canvas: softGround(sheet, 0.9, hsl(190, 17, 33)), tile: FORM_TILE };
}

/** The roots that reach into the water: where they start, where they go, and how thick they are. */
const ROOTS: [x: number, y: number, angle: number, length: number, thick: number][] = [
  [-60, 420, 0.35, 520, 64],
  [-60, 560, -0.1, 400, 40],
  [1660, 1180, 2.9, 560, 70],
  [1660, 1020, 3.4, 380, 38],
  [-60, 1980, 0.2, 470, 58],
  [1660, 2620, 3.0, 480, 62],
  [1660, 2780, 3.35, 420, 34],
  [-60, 2960, -0.25, 360, 40],
];

/** The middle layer: the wet banks, the roots with their moss, and the threads with the dew. */
function paintShore(random: () => number): Painting {
  const sheet = thingsSheet();
  const bank = shoreOf(190, 1.5);
  paintGravel(sheet, random, {
    ...{ count: 900, sizes: [5, 17], tones: STONES, where: bank, shade: SHADE(0.5) },
  });
  for (let index = 0; index < 150; index++) {
    const size = 15 + 46 * random() ** 2;
    const place = shoreOf(230 - size, 1.7)(random);
    drawTurned(sheet, random, place, 0, size * 1.6, (context, own) => {
      const shape = blob(own, { x: 0, y: 0 }, size, 0.13, 9, between(own, 0.7, 0.95), own() * 3);
      paintLump(context, shape, size, pick(own, STONES, WATER), 0.7);
    });
  }
  for (const [x, y, angle, length, thick] of ROOTS)
    paintRoot(sheet, random, { x, y }, angle, length, thick);
  for (let index = 0; index < 20; index++) {
    drawTurned(sheet, random, shoreOf(620, 1.1)(random), random() * FULL, 70, (context, own) => {
      const tone: Tone = { hue: pick(own, [28, 86, 100], 86), saturation: 18, lightness: 34 };
      paintFallenLeaf(context, own, between(own, 46, 84), tone, own() < 0.4);
    });
  }
  castShade(sheet, hsl(206, 40, 6), { x: 8, y: 11 }, 0.45, 1.6);
  paintThreads(sheet, random);
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** One root with its side roots and cushions of moss near the bank. */
function paintRoot(
  sheet: Sheet,
  random: () => number,
  start: Point,
  angle: number,
  length: number,
  thick: number,
): void {
  const main = branch(random, winding(random, start, angle, length, 5, 0.38), thick, 9, 0.55);
  const sides = [0.35, 0.55, 0.72].map((part, index) => {
    const from = main.points[Math.floor(main.points.length * part)] ?? start;
    const turn = angle + (index % 2 === 0 ? 1 : -1) * between(random, 0.5, 0.9);
    const way = winding(random, from, turn, length * between(random, 0.25, 0.42), 4, 0.4);
    return branch(random, way, thick * (0.62 - part * 0.4), 4, 0.5);
  });
  onTile(sheet, main.points, 260, () => {
    for (const side of sides) paintWood(sheet.context, random, side, ROOT, 3);
    paintWood(sheet.context, random, main, ROOT, 7);
  });
  for (const part of [0.14, 0.26, 0.4]) {
    const place = main.points[Math.floor(main.points.length * part)];
    if (place === undefined) continue;
    const spot = away(place, random() * FULL, thick * 0.2);
    drawTurned(
      sheet,
      random,
      { x: spot.x, y: (spot.y + FORM_TILE) % FORM_TILE },
      0,
      60,
      (context, own) => {
        paintMossCushion(context, own, thick * between(own, 0.3, 0.5), 0.6, MOSS);
      },
    );
  }
}

/** The threads of the spiders: some webs in the corners between the roots and the bank, with dew on each thread. */
function paintThreads(sheet: Sheet, random: () => number): void {
  const corners: { hub: Point; spokes: number[]; size: number }[] = [
    { hub: { x: 250, y: 720 }, spokes: [-2.6, -2.05, -1.5, -0.9, 2.6, 3.05], size: 190 },
    { hub: { x: 1340, y: 880 }, spokes: [-0.9, -0.3, 0.3, 0.9, 1.5, 2.1], size: 180 },
    { hub: { x: 290, y: 2190 }, spokes: [-2.5, -1.9, -1.3, 2.2, 2.8, 3.4], size: 200 },
    { hub: { x: 1310, y: 2480 }, spokes: [-1.2, -0.6, 0, 0.6, 1.2, 1.7], size: 170 },
  ];
  for (const { hub, spokes, size } of corners) {
    onTile(sheet, [hub], size * 1.4, () => {
      const ends = spokes.map((angle) => away(hub, angle, size * between(random, 0.85, 1.25)));
      for (const end of ends) paintDewThread(sheet.context, random, hub, end, 11);
      // The rings of the web between the spokes.
      for (const part of [0.28, 0.46, 0.64, 0.82]) {
        ends.slice(1).forEach((end, index) => {
          const before = ends[index] ?? end;
          const on = (to: Point): Point => ({
            x: hub.x + (to.x - hub.x) * part,
            y: hub.y + (to.y - hub.y) * part,
          });
          if (Math.hypot(end.x - before.x, end.y - before.y) < size * 1.1) {
            paintDewThread(sheet.context, random, on(before), on(end), Math.round(3 + part * 5));
          }
        });
      }
    });
  }
}

/** The near layer: sedges at the two banks, gray green in the mist. */
function paintSedges(random: () => number): Painting {
  return paintNearby(
    3400,
    { shade: hsl(206, 36, 14), by: { x: 24, y: 34 }, alpha: 0.3, soft: 1.5 },
    (sheet) => {
      for (let index = 0; index < 7; index++) {
        const right = index % 2 === 1;
        const foot = {
          x: right ? WIDTH + 40 : -40,
          y: ((index + between(random, 0.2, 0.8)) * sheet.tile) / 7,
        };
        for (const shift of wrapShifts(foot.y, 420, sheet.tile)) {
          paintReeds(
            sheet.context,
            random,
            foot,
            right ? Math.PI : 0,
            0.95,
            {
              tone: { hue: 148, saturation: 14, lightness: 27 },
              tip: { hue: 130, saturation: 16, lightness: 40 },
              ...{ blades: 21, cattails: 0, length: [170, 360], width: 12 },
            },
            shift,
          );
        }
      }
    },
  );
}

/** The nearest layer: wisps of mist that pass very near to the camera, at the sides. */
function paintWisps(random: () => number): Painting {
  return paintFar(4000, 9, (sheet) => {
    for (let index = 0; index < 9; index++) {
      const at = {
        x: index % 2 === 0 ? between(random, -100, 260) : WIDTH - between(random, -100, 260),
        y: ((index + random()) * sheet.tile) / 9,
      };
      const wide = between(random, 240, 420);
      const shape = blob(
        random,
        at,
        wide,
        0.3,
        9,
        between(random, 0.3, 0.5),
        between(random, -0.3, 0.3),
      );
      fill(sheet.context, hsl(196, 20, 74, 0.17), () => {
        for (const shift of wrapShifts(at.y, wide, sheet.tile))
          traceBlob(sheet.context, shape, shift);
      });
    }
  });
}

/** The light of a misty morning: cool and soft, from all sides nearly as strong as from the sun. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#eaf4ff", strength: 1.7, from: [-0.6, 0.8, 1] }],
  around: { color: "#dcebf2", strength: 1.2 },
};

/** The form "mist": the shore in the early morning. */
export const MIST_ART: SceneArt = {
  ground: { paint: paintBed, speed: BED_SPEED },
  plants: { paint: paintShore, speed: SURFACE_SPEED },
  workers: null,
  fliers: null,
  near: paintSedges,
  blur: paintWisps,
  haze: new Color(0.062, 0.1, 0.12),
  lights: LIGHTS,
  dust: 0.1,
  water: {
    ground: { x: 5, y: 3, length: 520, seconds: 7 },
    near: { x: 5, y: 2, length: 900, seconds: 6 },
    films: [
      // Low mist on the water, and larger banks that go over the shore too.
      {
        ...{ pattern: cloudPattern, join: "both", size: { x: 1500, y: 620 }, flow: 0.8 },
        drifts: [
          { x: 34, y: 0 },
          { x: 17, y: 5 },
        ],
        ...{ color: "#b9cfd6", strength: 0.34, from: 0.14, to: 0.7, mode: "cover", over: "ground" },
      },
      {
        ...{ pattern: cloudPattern, join: "both", size: { x: 2300, y: 900 }, flow: 1.1 },
        drifts: [
          { x: 52, y: 4 },
          { x: 26, y: -6 },
        ],
        ...{ color: "#c6d8dd", strength: 0.36, from: 0.2, to: 0.75, mode: "cover", over: "near" },
      },
    ],
  },
};
