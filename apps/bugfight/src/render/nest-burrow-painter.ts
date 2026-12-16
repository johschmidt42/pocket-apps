import { Color } from "three";
import { root, type Root } from "./antnest-shapes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { butterflies, type Fliers } from "./fliers.ts";
import { waveAt, type Wave } from "./forest-form-shapes.ts";
import { castShade, onTile, paintWood, scatter, thingsSheet } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
  glow,
  paintBlurLeaves,
  paintNestHole,
  soften,
  softGround,
  stroke,
  traceBlade,
  traceBlob,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blade,
  blob,
  clearOf,
  hsl,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import { paintClover } from "./picnic-flowers.ts";
import { paintGrassTuft } from "./plant-brushes.ts";
import {
  type GrassEdge,
  grassFoot,
  inGrass,
  NEST_ANTS,
  NEST_CLOVER,
  NEST_FORM_SPEED,
  NEST_TILE,
  onGrass,
  paintCracks,
  paintCrumbRing,
  paintDryLeaf,
  paintGrassEdges,
  paintNearGrass,
  paintStone,
  paintTwig,
  sandSheet,
  SHADE,
  STONE_TONES,
} from "./nest-form-kit.ts";
import { DAY_DUST, type SceneArt } from "./scene-art.ts";
import { smoothPath, trailAlong, workersOn, type Trail, type Workers } from "./workers.ts";

/**
 * The painter of the form "burrow" of the ant nest: the place of the bullet ant on the painted map of chapter 1, at its
 * top right. Gravelly ground in front of a steep bank of earth at the right edge. The bank has grass on its top. Its face
 * shows layers of earth, roots hang out of it, and an old, large tunnel opens in it, with some smaller holes of the
 * ants. Rubble that rolled out of the tunnel lies in front of it. Gray pebbles and large stones lie on the gravel. The
 * middle stays calm and sandy: the bullet ant lurks in her own burrow there (`burrow-view.ts`).
 */

const TILE = NEST_TILE;

/** The gravel: a cooler, grayer sand than at the entrance. */
const GRAVEL: Tone = { hue: 31, saturation: 22, lightness: 36 };
const GRAVEL_TONES: Tone[] = [
  { hue: 30, saturation: 18, lightness: 29 },
  { hue: 34, saturation: 22, lightness: 37 },
  { hue: 26, saturation: 16, lightness: 26 },
  { hue: 40, saturation: 12, lightness: 37 },
  { hue: 32, saturation: 14, lightness: 33 },
];
const GRAVEL_GRAINS: Tone[] = [
  { hue: 26, saturation: 18, lightness: 21 },
  { hue: 30, saturation: 18, lightness: 28 },
  { hue: 34, saturation: 18, lightness: 35 },
  { hue: 36, saturation: 14, lightness: 41 },
  { hue: 205, saturation: 5, lightness: 45 },
];
/** The face of the bank: loam in layers, a little lighter than the gravel (it faces the light). */
const FACE: Tone = { hue: 30, saturation: 30, lightness: 40 };
/** The dug-out earth of the tunnel, and the crumbs at the holes. */
const SPOIL: Tone = { hue: 28, saturation: 26, lightness: 34 };
const ROOT: Tone = { hue: 26, saturation: 22, lightness: 24 };
const TUFT: Tone = { hue: 82, saturation: 26, lightness: 27 };

const PLAN_SEED = 8301;
const LIFE_SEED = 8321;

/** The waves of the bank at the right: it comes into the field and goes back. */
const BANK_WAVES: Wave[] = [
  { turns: 1, reach: 80, phase: 2.4 },
  { turns: 3, reach: 28, phase: 0.8 },
];

/** The grass on the top of the bank, at the right, and the grass at the left edge. */
const TOP: GrassEdge = { right: true, reach: 200, waves: BANK_WAVES };
const LEFT: GrassEdge = {
  right: false,
  reach: 150,
  waves: [
    { turns: 2, reach: 70, phase: 1.1 },
    { turns: 5, reach: 24, phase: 0.2 },
  ],
};
const EDGES: GrassEdge[] = [TOP, LEFT];

/** The width of the face of the bank at a height: the part between its foot on the gravel and the grass on its top. */
function faceWidth(y: number): number {
  return 150 + waveAt(y, TILE, [{ turns: 4, reach: 22, phase: 1.3 }]);
}

/** The x of the foot of the bank at a height: where the gravel ends and the face starts. */
function bankFoot(y: number): number {
  return grassFoot(TOP, y, TILE) - faceWidth(y);
}

/** The large old tunnel in the face, and the small holes of the ants in it. */
type Hole = { center: Point; wide: number; high: number };

/** The large tunnel: one in the tile, low in the face. */
const MOUTH_Y = 1250;
function mouthOf(): Hole {
  return { center: { x: bankFoot(MOUTH_Y) + 72, y: MOUTH_Y }, wide: 118, high: 98 };
}

/** The small holes of the ants in the face of the bank. */
function holesOf(): Hole[] {
  return [380, 2050, 2700, 3020].map((y, index) => ({
    center: { x: bankFoot(y) + faceWidth(y) * (index % 2 === 0 ? 0.35 : 0.55), y },
    wide: 16 + (index % 3) * 4,
    high: 13 + (index % 3) * 3,
  }));
}

/** The calm middle: the bullet ant lurks there. Few things lie in it. */
function inMiddle(place: Point): boolean {
  return place.x > 520 && place.x < 1060;
}

/** A place on the gravel between the grass at the left and the foot of the bank. */
function onGravel(random: () => number, inset = 30): Point {
  for (let tries = 0; tries < 30; tries++) {
    const y = random() * TILE;
    const place = { x: between(random, inset, bankFoot(y) - inset), y };
    if (!inGrass([LEFT], place, TILE, 20)) return place;
  }
  return { x: WIDTH / 2, y: random() * TILE };
}

/** A place on the gravel, most often near the bank or at the left: not in the calm middle. */
function nearSides(random: () => number, inset = 30): Point {
  for (let tries = 0; tries < 12; tries++) {
    const place = onGravel(random, inset);
    if (!inMiddle(place)) return place;
  }
  return onGravel(random, inset);
}

/** Traces the face of the bank: from its foot to the grass on its top, along the whole tile and a little past it. */
function traceFace(context: CanvasRenderingContext2D, grow: number): void {
  const step = 20;
  context.moveTo(bankFoot(-40) - grow, -40);
  for (let y = -40; y <= TILE + 40; y += step) context.lineTo(bankFoot(y) - grow, y);
  for (let y = TILE + 40; y >= -40; y -= step) context.lineTo(grassFoot(TOP, y, TILE) + 10, y);
  context.closePath();
}

/** The far layer: the gravel, the face of the bank with its layers and its tunnel, and the grass. */
function paintFloor(random: () => number): Painting {
  const mouth = mouthOf();
  const sheet = sandSheet(
    random,
    GRAVEL,
    [
      { tones: GRAVEL_TONES, count: 120, sizes: [70, 210], alpha: 0.45 },
      // The spread of the dug-out earth in front of the tunnel.
      {
        tones: [SPOIL],
        count: 14,
        sizes: [60, 140],
        alpha: 0.5,
        where: (own) => ({
          x: mouth.center.x - between(own, 120, 360),
          y: mouth.center.y + between(own, -200, 200),
        }),
      },
    ],
    { tones: GRAVEL_GRAINS, count: 15000, alpha: 0.34 },
    (under) => {
      // The face of the bank, under the blur: no hard edge to the gravel.
      fill(under.context, toneColor(FACE, 0), () => {
        traceFace(under.context, 14);
      });
    },
  );
  const { context } = sheet;
  paintGravel(sheet, random);
  paintFaceLayers(sheet, random);
  paintCracks(sheet, random, 30, (own) => onGravel(own), hsl(26, 20, 14, 0.45));
  paintGrassEdges(sheet, random, EDGES);
  // The lip of the grass throws a narrow shade down the top of the face.
  const lip = createSheet(256, 512, TILE);
  stroke(lip.context, hsl(26, 40, 5, 0.55), 26, () => {
    traceLine(
      lip.context,
      Array.from({ length: 82 }, (_, step) => {
        const y = -80 + ((TILE + 160) * step) / 81;
        return { x: grassFoot(TOP, y, TILE) - 8, y };
      }),
      0,
    );
  });
  context.drawImage(soften(lip, 3), 0, 0, WIDTH, TILE);
  for (const hole of [mouth, ...holesOf()]) paintTunnel(context, hole);
  return { canvas: softGround(sheet, 0.6, toneColor(GRAVEL, 0)), tile: TILE };
}

/** Fine gravel: many small grains of stone on the sand, denser near the bank and at the left. */
function paintGravel(sheet: Sheet, random: () => number): void {
  const { context, tile } = sheet;
  const tones = STONE_TONES.map((tone) => ({ ...tone, lightness: tone.lightness - 6 }));
  const grains = tones.map((): { at: Point; size: number }[] => []);
  for (let index = 0; index < 9000; index++) {
    const place = onGravel(random, 5);
    if (inMiddle(place) && random() < 0.6) continue;
    grains[Math.floor(random() * tones.length)]?.push({
      at: place,
      size: between(random, 1.4, 3.6),
    });
  }
  grains.forEach((list, index) => {
    const tone = tones[index] ?? GRAVEL;
    for (let from = 0; from < list.length; from += 300) {
      const part = list.slice(from, from + 300);
      fill(context, hsl(26, 30, 6, 0.4), () => {
        for (const { at, size } of part) {
          for (const shift of wrapShifts(at.y, 6, tile))
            traceOval(
              context,
              { x: at.x + size * 0.4, y: at.y + size * 0.5 },
              size,
              size * 0.8,
              0,
              shift,
            );
        }
      });
      fill(context, toneColor(tone, 0, 0.9), () => {
        for (const { at, size } of part) {
          for (const shift of wrapShifts(at.y, 6, tile))
            traceOval(context, at, size, size * 0.8, 0, shift);
        }
      });
    }
  });
}

/** The layers of earth in the face of the bank: soft bands along it, light and dark, and small lumps. */
function paintFaceLayers(sheet: Sheet, random: () => number): void {
  const { context, tile } = sheet;
  for (let band = 0; band < 7; band++) {
    const part = (band + 0.5) / 7;
    const phase = random() * FULL;
    const line = Array.from({ length: 82 }, (_, step) => {
      const y = -80 + ((TILE + 160) * step) / 81;
      return { x: bankFoot(y) + faceWidth(y) * part + 6 * Math.sin(y / 70 + phase), y };
    });
    stroke(context, toneColor(FACE, band % 2 === 0 ? -10 : 9, 0.35), between(random, 5, 11), () => {
      traceLine(context, line, 0);
    });
  }
  // The runnels of the rain down the face, from its top to its foot: they show the slope.
  for (let y = 0; y < tile; y += between(random, 16, 40)) {
    const top = grassFoot(TOP, y, TILE);
    const foot = bankFoot(y);
    const bend = between(random, -14, 14);
    const points = Array.from({ length: 7 }, (_, step) => {
      const part = step / 6;
      return { x: top + (foot - top) * part, y: y + bend * Math.sin(part * Math.PI) + part * 10 };
    });
    for (const [lift, by, wide] of [
      [-16, 1.5, between(random, 2.5, 5)],
      [12, -1.5, 1.4],
    ] as const) {
      stroke(context, toneColor(FACE, lift, 0.32), wide, () => {
        for (const shift of wrapShifts(y, 60, tile))
          traceLine(
            context,
            points.map((point) => ({ x: point.x, y: point.y + by })),
            shift,
          );
      });
    }
  }
  // The foot of the face: a soft dark band where the bank meets the gravel.
  stroke(context, hsl(26, 34, 10, 0.3), 9, () => {
    traceLine(
      context,
      Array.from({ length: 82 }, (_, step) => {
        const y = -80 + ((TILE + 160) * step) / 81;
        return { x: bankFoot(y) + 3, y };
      }),
      0,
    );
  });
  for (const [lift, by] of [
    [-12, 1.2],
    [9, -0.8],
  ] as const) {
    const lumps = Array.from({ length: 900 }, () => {
      const y = random() * tile;
      return {
        at: { x: bankFoot(y) + faceWidth(y) * random(), y },
        size: between(random, 1.6, 4),
      };
    });
    for (let from = 0; from < lumps.length; from += 300) {
      fill(context, toneColor(FACE, lift, 0.55), () => {
        for (const { at, size } of lumps.slice(from, from + 300)) {
          for (const shift of wrapShifts(at.y, 6, tile))
            traceOval(context, { x: at.x + by, y: at.y + by }, size, size * 0.7, 0.3, shift);
        }
      });
    }
  }
}

/**
 * Paints a hole in the face of the bank: a dark mouth that goes into the earth to the right. Its inner wall at the top
 * left is in the shade, the wall at the bottom right gets a little light, and the deep end is black.
 */
function paintTunnel(context: CanvasRenderingContext2D, hole: Hole): void {
  const { center, wide, high } = hole;
  const random = cosmeticRandom(Math.round(center.y * 7 + wide));
  const outline = blob(random, center, wide, 0.08, 14, high / wide, 0.15);
  for (const shift of wrapShifts(center.y, high * 1.5, TILE)) {
    const trace = (points: Point[]) => () => {
      traceBlob(context, points, shift);
    };
    // A dark ring around the mouth: the earth is damp there.
    fill(
      context,
      toneColor(FACE, -14, 0.45),
      trace(
        outline.map((point) =>
          away(
            center,
            Math.atan2(point.y - center.y, point.x - center.x),
            Math.hypot(point.x - center.x, point.y - center.y) * 1.18,
          ),
        ),
      ),
    );
    fill(
      context,
      glow(context, { x: center.x + wide * 0.35, y: center.y + high * 0.1 }, shift, wide * 1.1, [
        hsl(24, 30, 3),
        hsl(24, 30, 6),
        hsl(26, 28, 15),
        hsl(28, 26, 24),
      ]),
      trace(outline),
    );
    // The lit wall at the bottom right of the mouth.
    stroke(context, toneColor(FACE, -2, 0.5), Math.max(wide * 0.08, 2), () => {
      context.arc(center.x, center.y + shift, wide * 0.9, 0.2, 1.4);
    });
  }
}

/** The roots that grow out of the top of the bank, down over its face and out over the gravel. */
function rootsOf(): Root[] {
  const random = cosmeticRandom(PLAN_SEED + 3);
  return [180, 820, 1150, 1360, 1900, 2380, 2900].map((y, index) => {
    const start = { x: grassFoot(TOP, y, TILE) + 10, y };
    const big = index === 2 || index === 3 || index === 5;
    return root(
      random,
      start,
      Math.PI + between(random, -0.5, 0.5),
      big ? between(random, 300, 420) : between(random, 150, 260),
      big ? between(random, 12, 16) : between(random, 5, 9),
      12,
    );
  });
}

/** Thin roots that hang out of the face of the bank and end in the air over its foot. */
function hairRootsOf(): Root[] {
  const random = cosmeticRandom(PLAN_SEED + 4);
  const mouth = mouthOf();
  const over = [-70, -40, -10, 25, 55].map((by) => mouth.center.y + by);
  const ys = [...over, ...Array.from({ length: 16 }, () => random() * TILE)];
  return ys.map((y) => {
    const start = { x: bankFoot(y) + faceWidth(y) * between(random, 0.55, 0.95), y };
    return root(
      random,
      start,
      Math.PI + between(random, -0.35, 0.35),
      between(random, 60, 130),
      between(random, 2.5, 4.5),
      8,
    );
  });
}

/** The fallen earth at the foot of the bank: crumbs and small lumps that lie in a soft band on the gravel. */
function paintTalus(sheet: Sheet, random: () => number): void {
  const { context, tile } = sheet;
  const crumbs = Array.from({ length: 2600 }, () => {
    const y = random() * tile;
    const out = 70 * random() ** 1.8;
    return {
      at: { x: bankFoot(y) - out + 10, y },
      size: between(random, 1.2, 4) * (1 - out / 120),
      lift: between(random, -8, 8),
    };
  });
  for (let from = 0; from < crumbs.length; from += 300) {
    const part = crumbs.slice(from, from + 300);
    fill(context, hsl(26, 30, 5, 0.4), () => {
      for (const { at, size } of part) {
        for (const shift of wrapShifts(at.y, 6, tile))
          traceOval(
            context,
            { x: at.x + size * 0.5, y: at.y + size * 0.6 },
            size,
            size * 0.8,
            0,
            shift,
          );
      }
    });
    for (const lift of [-7, 1, 9]) {
      fill(context, toneColor(FACE, lift - 2), () => {
        for (const crumb of part) {
          if (Math.abs(crumb.lift - lift) > 4) continue;
          for (const shift of wrapShifts(crumb.at.y, 6, tile))
            traceOval(context, crumb.at, crumb.size, crumb.size * 0.8, 0, shift);
        }
      });
    }
  }
}

/** The lip of the grass on the top of the bank: blades that lean out over the top of the face. */
function paintLip(sheet: Sheet, random: () => number): void {
  const { context, tile } = sheet;
  const tones: Tone[] = [
    { hue: 96, saturation: 34, lightness: 17 },
    { hue: 88, saturation: 36, lightness: 23 },
    { hue: 78, saturation: 34, lightness: 30 },
  ];
  const blades = tones.map((): ReturnType<typeof blade>[] => []);
  for (let index = 0; index < 1400; index++) {
    const y = random() * tile;
    const base = { x: grassFoot(TOP, y, TILE) + between(random, -6, 22), y };
    const one = blade(
      base,
      Math.PI + between(random, -0.9, 0.9),
      between(random, 18, 52),
      between(random, 3, 5),
      3,
      between(random, -6, 6),
    );
    blades[Math.floor(random() * tones.length)]?.push(one);
  }
  blades.forEach((list, index) => {
    const tone = tones[index] ?? FACE;
    for (let from = 0; from < list.length; from += 300) {
      fill(context, toneColor(tone, 0, 0.95), () => {
        for (const one of list.slice(from, from + 300)) {
          for (const shift of wrapShifts(one.left.y, 60, tile)) traceBlade(context, one, shift);
        }
      });
    }
  });
}

/** The large stones: at the left and near the bank, none in the calm middle. */
function stonesOf(): Spot[] {
  const random = cosmeticRandom(PLAN_SEED + 5);
  const stones: Spot[] = [];
  for (let tries = 0; tries < 400 && stones.length < 11; tries++) {
    const center = nearSides(random, 60);
    const radius = between(random, 26, 62);
    const mouth = mouthOf();
    const free =
      clearOf(center, radius + 120, stones, TILE) &&
      Math.hypot(center.x - mouth.center.x, center.y - mouth.center.y) > 220 &&
      center.x < bankFoot(center.y) - radius * 0.6;
    if (free) stones.push({ center, radius });
  }
  return stones;
}

/** The middle layer: the roots, the stones, the rubble, the crumbs at the holes and the small plants. */
function paintThings(random: () => number): Painting {
  const sheet = thingsSheet();
  const mouth = mouthOf();
  const stones = stonesOf();
  const keep: Spot[] = [...stones, { center: mouth.center, radius: mouth.wide * 1.3 }];
  const onFree = (reach: number) => (place: Point) =>
    clearOf(place, reach, keep, TILE) && place.x < bankFoot(place.y) - reach * 0.5;
  // The dug-out crumbs at the rims of the holes.
  for (const hole of [mouth, ...holesOf()]) {
    drawTurned(sheet, random, hole.center, 0, hole.wide * 1.8, (context, own) => {
      paintCrumbRing(
        context,
        own,
        blob(own, { x: 0, y: 0 }, hole.wide * 1.02, 0.08, 18, hole.high / hole.wide, 0.15),
        hole.wide * 0.35,
        SPOIL,
      );
    });
  }
  paintTalus(sheet, random);
  for (const one of [...rootsOf(), ...hairRootsOf()]) {
    onTile(sheet, one.points, 30, () => {
      paintWood(
        sheet.context,
        random,
        one,
        ROOT,
        one.widths[0] !== undefined && one.widths[0] > 6 ? 3 : 1,
      );
    });
  }
  paintLip(sheet, random);
  // The rubble that rolled out of the tunnel: a fan of pebbles and lumps of earth on the gravel.
  for (let index = 0; index < 60; index++) {
    const place = away(
      { x: mouth.center.x - 40, y: mouth.center.y },
      Math.PI + between(random, -1, 1),
      between(random, 60, 320) * random() ** 0.6,
    );
    if (place.x > bankFoot(place.y) - 6) continue;
    drawTurned(sheet, random, place, 0, 26, (context, own) => {
      paintStone(
        context,
        own,
        between(own, 4, 14),
        own() < 0.45 ? { ...SPOIL, lightness: SPOIL.lightness + between(own, -4, 6) } : undefined,
      );
    });
  }
  for (const { center, radius } of stones) {
    drawTurned(sheet, random, center, 0, radius * 1.4, (context, own) => {
      paintStone(context, own, radius);
    });
  }
  scatter(sheet, random, {
    ...{ count: 36, apart: 110, reach: 34, turned: false },
    where: (own) => nearSides(own, 30),
    free: onFree(24),
    paint: (context, own) => {
      paintStone(context, own, between(own, 10, 22));
    },
  });
  scatter(sheet, random, {
    ...{ count: 140, apart: 34, reach: 14, turned: false },
    where: (own) => onGravel(own, 10),
    free: onFree(8),
    paint: (context, own) => {
      paintStone(context, own, between(own, 4, 8), pick(own, STONE_TONES, GRAVEL));
    },
  });
  scatter(sheet, random, {
    ...{ count: 22, apart: 150, reach: 46, turned: false },
    where: (own) => nearSides(own, 40),
    free: onFree(30),
    paint: (context, own) => {
      paintGrassTuft(context, own, TUFT, between(own, 0.2, 0.9));
    },
  });
  scatter(sheet, random, {
    ...{ count: 8, apart: 340, reach: 90, turned: true },
    where: (own) => nearSides(own, 80),
    free: onFree(50),
    paint: (context, own) => {
      paintTwig(context, own, between(own, 70, 140), between(own, 4, 6));
    },
  });
  scatter(sheet, random, {
    ...{ count: 10, apart: 260, reach: 50, turned: true },
    where: (own) => onGravel(own, 50),
    free: onFree(30),
    paint: (context, own) => {
      paintDryLeaf(context, own, between(own, 40, 62));
    },
  });
  for (let patch = 0; patch < 7; patch++) {
    const middle = onGrass(random, [LEFT]);
    for (let leaf = 0; leaf < 10; leaf++) {
      const place = {
        x: middle.x + between(random, -60, 60),
        y: (middle.y + between(random, -50, 50) + TILE) % TILE,
      };
      drawTurned(sheet, random, place, 0, 40, (context, own) => {
        paintClover(context, own, between(own, 14, 21), NEST_CLOVER);
      });
    }
  }
  // The small holes of the ants on the gravel at the left.
  for (const center of smallHolesOf()) {
    drawTurned(sheet, random, center, 0, 40, (context, own) => {
      paintNestHole(context, own, 22, SPOIL);
    });
  }
  castShade(sheet, SHADE, { x: 4, y: 5 }, 0.55, 1.2);
  return { canvas: sheet.canvas, tile: TILE };
}

/** Two small craters of the ants on the gravel, at the left. */
function smallHolesOf(): Point[] {
  return [
    { x: 330, y: 700 },
    { x: 360, y: 2350 },
  ];
}

/** The ants: out of the holes in the bank, over the gravel and back, and between the craters at the left. */
function workersOf(): Workers {
  const random = cosmeticRandom(LIFE_SEED);
  const trails: Trail[] = holesOf().map(({ center }) => {
    const end = { x: between(random, 260, 460), y: center.y + between(random, -260, 260) };
    const bend = {
      x: (center.x + end.x) / 2,
      y: (center.y + end.y) / 2 + between(random, -120, 120),
    };
    return trailAlong(smoothPath([center, bend, end], 18), {
      ...NEST_ANTS,
      speed: between(random, 13, 17),
    });
  });
  const mouth = mouthOf();
  for (const by of [-150, 160]) {
    const start = { x: mouth.center.x - 20, y: mouth.center.y + by * 0.1 };
    const end = { x: between(random, 280, 420), y: mouth.center.y + by * 2.4 };
    trails.push(
      trailAlong(
        smoothPath([start, { x: (start.x + end.x) / 2, y: mouth.center.y + by }, end], 18),
        { ...NEST_ANTS, spacing: { least: 9, most: 22 } },
      ),
    );
  }
  const [first, second] = smallHolesOf();
  if (first !== undefined && second !== undefined) {
    trails.push(
      trailAlong(smoothPath([first, { x: 250, y: 1500 }, second], 18), {
        ...NEST_ANTS,
        ends: "holes",
        spacing: { least: 12, most: 30 },
      }),
    );
  }
  return workersOn(TILE, trails, LIFE_SEED + 1);
}

/** Speckled woods over the gravel: they like the half shade at the bank. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(LIFE_SEED + 2);
  return {
    ...{ speed: NEST_FORM_SPEED, tile: TILE, light: { kind: "sun" }, lift: 0.14 },
    fliers: butterflies(random, "speckled-wood", [
      { center: { x: 1150, y: 900 }, reach: 180, pair: true },
      { center: { x: 300, y: 2400 }, reach: 200, pair: false },
    ]),
  };
}

/** The light of the late morning: a little warm. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fff6e6", strength: 2.1, from: [-0.6, 0.8, 1] }],
  around: { color: "#f4f2ee", strength: 0.88 },
};

/** The form "burrow": the bank with the old tunnel, where the bullet ant lives. */
export const BURROW_ART: SceneArt = {
  ground: { paint: paintFloor, speed: NEST_FORM_SPEED },
  plants: { paint: paintThings, speed: NEST_FORM_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: (random) => paintNearGrass(random, { groups: 9, hue: [80, 100], lengths: [200, 380] }),
  blur: (random) => paintBlurLeaves(random, hsl(70, 26, 8, 0.5)),
  haze: new Color(0.04, 0.036, 0.03),
  lights: LIGHTS,
  dust: DAY_DUST,
};
