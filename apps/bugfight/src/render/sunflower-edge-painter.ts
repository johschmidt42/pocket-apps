import { Color } from "three";
import { waveAt, type Wave } from "./forest-form-shapes.ts";
import { floorSheet, FORM_TILE, paintStrokes, scatter, thingsSheet } from "./forest-kit.ts";
import { lightOver, ORIGIN, type Context, type Random } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import { paintStone } from "./nest-form-kit.ts";
import {
  drawTurned,
  fill,
  FULL,
  softGround,
  stroke,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  hsl,
  lightAt,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintClover, paintDandelionClock } from "./picnic-flowers.ts";
import { paintGrassTuft } from "./plant-brushes.ts";
import { paintDewThread } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import {
  BLOOM,
  fieldAnts,
  FIELD_FORM_SPEED,
  finishThings,
  headIn,
  paintFieldAir,
  paintNearLeaves,
  paintPlant,
  paintYoung,
  sunOf,
} from "./sunflower-form-kit.ts";
import { straightRows } from "./sunflower-form-shapes.ts";
import { smoothPath } from "./workers.ts";

/**
 * The painter of the form "edge" of the sunflower field: the edge of the field in the cool morning. At the left and in the
 * middle is wet grass with clover, drops of dew and the webs of spiders between the blades. At the right starts the field:
 * dark, damp earth with a row of young plants and the first row of tall sunflowers. The light is cool and pale.
 */

/** The wet grass of the morning, from its dark foot to its tips: a cool green. */
const GRASS: Tone[] = [
  { hue: 162, saturation: 28, lightness: 13 },
  { hue: 154, saturation: 26, lightness: 18 },
  { hue: 146, saturation: 24, lightness: 23 },
  { hue: 136, saturation: 22, lightness: 29 },
  { hue: 124, saturation: 20, lightness: 35 },
];
const LAWN: Tone = { hue: 150, saturation: 26, lightness: 20 };
/** The damp earth of the field. */
const EARTH: Tone[] = [
  { hue: 26, saturation: 24, lightness: 12 },
  { hue: 28, saturation: 22, lightness: 17 },
  { hue: 30, saturation: 20, lightness: 22 },
  { hue: 34, saturation: 18, lightness: 28 },
];
const CLOVER: Tone = { hue: 142, saturation: 24, lightness: 25 };
const TUFT: Tone = { hue: 140, saturation: 22, lightness: 27 };
const LEAF: Tone = { hue: 124, saturation: 24, lightness: 24 };
const STONE: Tone = { hue: 190, saturation: 8, lightness: 33 };
const DEW: Tone = { hue: 196, saturation: 24, lightness: 78 };

const SUN = {
  seed: 9101,
  count: 9,
  sun: { hue: 70, saturation: 34, lightness: 78 },
  strength: 0.12,
};

const FOOT_WAVES: Wave[] = [
  { turns: 1, reach: 44, phase: 0.8 },
  { turns: 3, reach: 18, phase: 2.4 },
  { turns: 7, reach: 7, phase: 1.1 },
];
/** The x where the grass ends and the earth of the field starts. */
const footAt = (y: number) => 1130 + waveAt(y, FORM_TILE, FOOT_WAVES);

/** The way of the ants: from the field into the grass and back to a second hole. */
const ANTS: Point[] = smoothPath(
  [
    { x: 1085, y: 1330 },
    { x: 1010, y: 1490 },
    { x: 1030, y: 1690 },
    { x: 940, y: 1880 },
    { x: 980, y: 2090 },
  ],
  30,
);

/** The far layer: the wet grass, and the damp earth of the field at the right. */
function paintFloor(random: Random): Painting {
  const sheet = floorSheet(
    random,
    LAWN,
    [
      { tones: GRASS.slice(0, 3), count: 44, sizes: [90, 230], alpha: 0.5 },
      {
        tones: [{ hue: 176, saturation: 26, lightness: 24 }],
        count: 12,
        sizes: [120, 260],
        alpha: 0.3,
      },
    ],
    ({ context, tile }) => {
      fill(context, toneColor(EARTH[1] ?? LAWN, 0), () => {
        context.moveTo(WIDTH + 40, -40);
        for (let y = -40; y <= tile + 40; y += 20) context.lineTo(footAt(y) + 12, y);
        context.lineTo(WIDTH + 40, tile + 40);
        context.closePath();
      });
      // The furrows of the field: straight lines along the flight.
      for (const x of [1215, 1375, 1545]) {
        stroke(context, hsl(24, 30, 5, 0.5), 34, () => {
          context.moveTo(x, -40);
          context.lineTo(x, tile + 40);
        });
      }
    },
  );
  const { tile } = sheet;
  paintStrokes(sheet, EARTH, 0.6, 2100, () => {
    const center = { x: between(random, 1070, WIDTH), y: random() * tile };
    if (center.x < footAt(center.y) + 8) return null;
    return {
      center,
      length: between(random, 12, 30),
      width: between(random, 5, 10),
      angle: Math.PI / 2 + between(random, -0.7, 0.7),
      light: 0.6 * random() + 0.4 * lightAt(center.x, center.y, tile),
    };
  });
  paintStrokes(sheet, GRASS, 0.85, 15500, () => {
    const center = { x: between(random, 0, 1240), y: random() * tile };
    if (center.x > footAt(center.y) + between(random, -8, 26)) return null;
    const flow = 1.1 * Math.sin((FULL * 2 * center.y) / tile + center.x * 0.004);
    return {
      center,
      length: between(random, 16, 38),
      width: between(random, 2.4, 4.6),
      angle: -1.9 + 0.6 * flow + between(random, -0.6, 0.6),
      light: 0.7 * random() + 0.36 * lightAt(center.x, center.y, tile),
    };
  });
  lightOver(sheet, sunOf(SUN));
  return { canvas: softGround(sheet, 0.7, toneColor(LAWN, 0)), tile };
}

/** Paints drops of dew in the units of the tile: small, soft and pale, with a dark foot. */
function paintDew(sheet: Sheet, places: { at: Point; size: number }[]): void {
  const { context, tile } = sheet;
  for (const [color, grow, by] of [
    [hsl(180, 40, 5, 0.45), 1.15, 0.45],
    [hsl(190, 22, 46, 0.8), 1, 0],
    [toneColor(DEW, -6, 0.75), 0.55, 0.22],
    [toneColor(DEW, 8, 0.85), 0.28, -0.36],
  ] as const) {
    fill(context, color, () => {
      for (const { at, size } of places) {
        const middle = { x: at.x + by * size, y: at.y + by * size };
        for (const shift of wrapShifts(at.y, size * 2, tile)) {
          traceOval(context, middle, size * grow, size * grow * 0.9, 0.6, shift);
        }
      }
    });
  }
}

/** Paints the web of a spider that lies over the grass, around (0, 0): thin threads with the dew on them as beads. */
function paintDewWeb(context: Context, random: Random, radius: number): void {
  const spokes = 11;
  const ends = Array.from({ length: spokes }, (_, index) =>
    away(
      ORIGIN,
      ((index + between(random, -0.25, 0.25)) / spokes) * FULL,
      radius * between(random, 0.82, 1.12),
    ),
  );
  stroke(context, hsl(196, 18, 74, 0.34), 1.3, () => {
    for (const end of ends) {
      context.moveTo(0, 0);
      context.lineTo(end.x, end.y);
    }
  });
  const beads: Point[] = [];
  stroke(context, hsl(196, 18, 74, 0.3), 1, () => {
    for (let ring = 2; ring < 10; ring++) {
      const part = (ring / 9.6) * between(random, 0.96, 1.04);
      ends.forEach((end, index) => {
        const next = ends[(index + 1) % spokes] ?? end;
        // One piece of the web is torn.
        if (index === 3 && ring > 5) return;
        const from = { x: end.x * part, y: end.y * part };
        const to = { x: next.x * part, y: next.y * part };
        const middle = { x: ((from.x + to.x) / 2) * 0.92, y: ((from.y + to.y) / 2) * 0.92 };
        context.moveTo(from.x, from.y);
        context.quadraticCurveTo(middle.x, middle.y, to.x, to.y);
        beads.push(from);
        if (random() < 0.6) beads.push(middle);
      });
    }
  });
  fill(context, hsl(196, 24, 82, 0.6), () => {
    for (const { x, y } of beads) traceOval(context, { x, y }, 1.7, 1.7, 0, 0);
  });
}

/** Paints a long blade of wet grass that arches from (0, 0), with drops of dew along it. */
function paintLongBlade(context: Context, random: Random, length: number, tone: Tone): Point[] {
  const angle = random() * FULL;
  const bend = between(random, -0.5, 0.5);
  const middle = away(ORIGIN, angle, length * 0.55);
  const tip = away(middle, angle + bend, length * 0.5);
  const over = away(middle, angle + Math.PI / 2, 5);
  const under = away(middle, angle - Math.PI / 2, 5);
  for (const [color, by] of [
    [hsl(160, 40, 4, 0.35), 5],
    [toneColor(tone, between(random, -2, 6)), 0],
  ] as const) {
    fill(context, color, () => {
      context.moveTo(by, by);
      context.quadraticCurveTo(over.x + by, over.y + by, tip.x + by, tip.y + by);
      context.quadraticCurveTo(under.x + by, under.y + by, by, by);
    });
  }
  return [0.5, 0.75, 0.98].map((part) => ({ x: tip.x * part, y: tip.y * part }));
}

/** The middle layer: clover, tufts and webs in the grass, stones at the edge, young plants, and the first tall row. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { context, tile } = sheet;
  const inGrass = (own: Random): Point => ({ x: between(own, 20, 1090), y: own() * tile });
  // Clover in patches: more of it at the left, a few leaves in the middle.
  for (let patch = 0; patch < 17; patch++) {
    const left = patch % 4 !== 0;
    const middle = {
      x: left ? between(random, 40, 430) : between(random, 560, 1000),
      y: ((patch + random()) * tile) / 17,
    };
    const count = left ? Math.floor(between(random, 9, 16)) : 6;
    for (let leaf = 0; leaf < count; leaf++) {
      const at = away(middle, random() * FULL, 105 * Math.sqrt(random()));
      const size = between(random, 15, 27);
      const y = (at.y + tile) % tile;
      drawTurned(sheet, random, { x: at.x, y }, 0, size * 1.6, (own, dice) => {
        paintClover(own, dice, size, CLOVER);
      });
    }
  }
  scatter(sheet, random, {
    ...{ count: 62, apart: 70, where: inGrass, reach: 50, turned: false },
    paint: (own, dice) => {
      paintGrassTuft(own, dice, TUFT, 0.4);
    },
  });
  const dew: { at: Point; size: number }[] = [];
  // Long blades at the left side, and the webs that hang between them.
  for (let blade = 0; blade < 120; blade++) {
    const base = { x: 330 * random() ** 1.5, y: random() * tile };
    drawTurned(sheet, random, base, 0, 190, (own, dice) => {
      for (const { x, y } of paintLongBlade(own, dice, between(dice, 80, 170), TUFT)) {
        if (dice() < 0.5) dew.push({ at: { x: base.x + x, y: base.y + y }, size: 3.6 });
      }
    });
  }
  // Clocks of dandelions, heavy with dew.
  for (const { x, y, size } of [
    { x: 520, y: 760, size: 46 },
    { x: 890, y: 1240, size: 38 },
    { x: 430, y: 1640, size: 52 },
    { x: 850, y: 2470, size: 42 },
    { x: 560, y: 3060, size: 48 },
  ]) {
    drawTurned(sheet, random, { x, y }, 0, size * 1.6, (own, dice) => {
      own.globalAlpha = 0.72;
      paintDandelionClock(own, dice, size);
    });
  }
  const webs = [
    { x: 250, y: 330, radius: 128 },
    { x: 350, y: 1190, radius: 96 },
    { x: 210, y: 2060, radius: 140 },
    { x: 660, y: 2700, radius: 84 },
    { x: 330, y: 2890, radius: 110 },
  ];
  for (const { x, y, radius } of webs) {
    drawTurned(sheet, random, { x, y }, 0, radius * 1.3, (own, dice) => {
      paintDewWeb(own, dice, radius);
    });
  }
  for (let thread = 0; thread < 13; thread++) {
    const from = { x: between(random, 40, 560), y: random() * (tile - 260) + 60 };
    paintDewThread(
      context,
      random,
      from,
      away(from, between(random, -0.6, 0.9), between(random, 90, 210)),
      9,
    );
  }
  for (let drop = 0; drop < 230; drop++) {
    dew.push({ at: inGrass(random), size: between(random, 1.6, 4.2) });
  }
  paintDew(sheet, dew);

  // The stones that the farmer threw to the edge of the field.
  scatter(sheet, random, {
    ...{ count: 17, apart: 60, reach: 60, turned: false },
    where: (own) => {
      const y = own() * tile;
      return { x: footAt(y) + between(own, -26, 22), y };
    },
    free: ({ x, y }) => Math.hypot(x - 1085, y - 1330) > 90,
    paint: (own, dice) => {
      paintStone(own, dice, between(dice, 12, 34), {
        ...STONE,
        lightness: STONE.lightness + between(dice, -5, 4),
      });
    },
  });

  // The field: a row of young plants, and the first tall row with its leaves.
  for (const { center, radius } of straightRows(random, [1232], 168, tile, [58, 82])) {
    drawTurned(sheet, random, center, 0, radius * 1.3, (own, dice) => {
      paintYoung(own, dice, radius, pick(dice, [LEAF, { ...LEAF, hue: 112 }], LEAF));
    });
  }
  const look = headIn(BLOOM, 1, -1);
  for (const { center, radius } of straightRows(random, [1462], 292, tile, [92, 118])) {
    paintPlant(sheet, random, {
      ...{ center, radius, look },
      leaves: { tone: LEAF, count: 6, length: 138 },
    });
  }
  finishThings(sheet, sunOf(SUN), { by: 15, alpha: 0.5 });
  return { canvas: sheet.canvas, tile };
}

/** The near layer: dark wet leaves of the field at the edges, and thin threads of spiders between them. */
function paintNear(random: Random): Painting {
  return paintNearLeaves(
    random,
    {
      groups: 5,
      tones: [
        { hue: 150, saturation: 24, lightness: 10 },
        { hue: 138, saturation: 22, lightness: 13 },
      ],
      lengths: [150, 230],
    },
    ({ context, tile }) => {
      stroke(context, hsl(196, 20, 76, 0.22), 2.4, () => {
        for (let thread = 0; thread < 9; thread++) {
          const right = thread % 2 === 1;
          const y = between(random, 200, tile - 200);
          context.moveTo(right ? WIDTH + 10 : -10, y);
          const reach = between(random, 120, 260);
          context.quadraticCurveTo(
            right ? WIDTH - reach / 2 : reach / 2,
            y + 60,
            right ? WIDTH - reach : reach,
            y + between(random, -60, 120),
          );
        }
      });
    },
  );
}

/** The pale, cool light of the morning. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#eef6ff", strength: 1.95, from: [-0.6, 0.8, 1] }],
  around: { color: "#dcebea", strength: 0.98 },
};

/** The form "edge": the edge of the field in the morning dew. */
export const EDGE_ART: SceneArt = {
  ground: { paint: paintFloor, speed: FIELD_FORM_SPEED },
  plants: { paint: paintThings, speed: FIELD_FORM_SPEED },
  workers: () => fieldAnts([ANTS], 9131),
  fliers: null,
  near: paintNear,
  blur: (random) =>
    paintFieldAir(random, {
      shafts: { count: 4, hue: 80, saturation: 30, lightness: 80, strength: 0.02 },
      clouds: {
        count: 11,
        color: { hue: 180, saturation: 16, lightness: 82 },
        strength: 0.065,
        edge: 420,
      },
      leaves: null,
    }),
  haze: new Color(0.016, 0.036, 0.04),
  lights: LIGHTS,
  dust: 0.16,
};
