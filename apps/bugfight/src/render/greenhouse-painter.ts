import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { BUMBLEBEE_PLAN, flowerRoute, stopFliers, type Fliers } from "./fliers.ts";
import {
  chiliPod,
  EDGE,
  greenhouseTrails,
  GREENHOUSE_TILE,
  LANES,
  leaflet,
  dropTrack,
  laneJoints,
  tomatoPlants,
  PATH,
  LEAF_GREENS,
  paneDrops,
  RIPE_TONES,
  TERRACOTTA_TONES,
  tomatoLeaf,
  trayCells,
  type Box,
  type CompoundLeaf,
  type Drop,
} from "./greenhouse-shapes.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  createSheet,
  drawMoved,
  fill,
  fillStrokes,
  FULL,
  glow,
  shadeOf,
  soften,
  softGround,
  stroke,
  traceBlob,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
  type Stroke,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  lightAt,
  pick,
  type Point,
  type Tone,
  toneColor,
  wrapShifts,
} from "./paint-shapes.ts";
import { PLANTS_SPEED, type SceneArt } from "./scene-art.ts";
import { workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the greenhouse: the camera looks down through the glass roof on a path of dark wet boards between
 * two beds of gray gravel. Along the walls stand wooden benches with clay pots, chili plants, seedlings and seed trays,
 * and large pots with tomato plants. At the two edges are the wet panes of the roof with drops, and steam near the
 * camera. It paints each layer one time into a 2D canvas, with the brushes of `paint-canvas.ts`.
 * The floor is dark and calm: many enemies are red brown, as the clay pots are. Thus the pots stand at the walls, and
 * the middle is the gray path. Nothing is pink (the enemy shots), nothing is golden (the pollen), and the lights on
 * the glass are small and soft.
 */

/** The color of all shade: a very dark green. */
const SHADE = hsl(150, 40, 3);
/** The direction of the sun from the middle of a thing (the top left of the field), and of its shade. */
const SUN_SIDE = -0.75 * Math.PI;
const SHADE_SIDE = 0.25 * Math.PI;
/** The dark gaps between the boards, and the color under the gravel. */
const GAP = hsl(160, 14, 6);
/** The beds of soil at the two sides of the path: their outer and their inner edge, as distances from the wall. */
const BED = { outer: 300, inner: 500 };

/** The colors of the wet boards: an old gray wood with a little olive, dark and dull. */
const PLANK_TONES: Tone[] = [
  { hue: 48, saturation: 9, lightness: 22 },
  { hue: 56, saturation: 8, lightness: 20 },
  { hue: 40, saturation: 10, lightness: 23 },
  { hue: 64, saturation: 7, lightness: 21 },
];
/** The colors of the gravel: a cool gray, wet. */
const GRAVEL_TONES: Tone[] = [
  { hue: 200, saturation: 6, lightness: 22 },
  { hue: 190, saturation: 5, lightness: 23 },
  { hue: 210, saturation: 7, lightness: 21 },
  { hue: 30, saturation: 5, lightness: 22 },
  { hue: 180, saturation: 4, lightness: 24 },
  { hue: 205, saturation: 6, lightness: 20 },
];
/** The wood of the benches: older and a little lighter than the boards of the path. */
const BENCH_WOOD: Tone = { hue: 34, saturation: 16, lightness: 25 };

/** The terracotta of a pot, if the list of the clay colors has no entry. */
const CLAY: Tone = { hue: 18, saturation: 38, lightness: 33 };
/** The green of a leaf, if the list of the leaf colors has no entry. */
const GREEN: Tone = { hue: 128, saturation: 32, lightness: 20 };

// ---------------------------------------------------------------------------------------------------------------
// The floor
// ---------------------------------------------------------------------------------------------------------------

/**
 * Paints one wet board of the path, from `top` to `bottom` (which can be larger than the tile: the board goes over the
 * seam). The board is lighter at its left edge, darker and wetter at its two ends, with the grain of the wood along
 * it, some knots, and the heads of the nails at its ends. `tones` are the colors of the wood.
 */
export function paintPlank(
  sheet: Sheet,
  random: () => number,
  left: number,
  right: number,
  top: number,
  bottom: number,
  tones: Tone[] = PLANK_TONES,
): void {
  const { context, tile } = sheet;
  const tone = pick(random, tones, { hue: 48, saturation: 9, lightness: 19 });
  const lift = between(random, -1.5, 1.5);
  const width = right - left;
  const length = bottom - top;
  const grain = Array.from({ length: Math.floor(between(random, 5, 9)) }, () => ({
    x: left + between(random, 0.1, 0.9) * width,
    from: top + between(random, 0, 0.3) * length,
    to: top + between(random, 0.6, 1) * length,
    wave: between(random, -3, 3),
  }));
  const knots = Array.from({ length: random() < 0.6 ? 1 : 0 }, () => ({
    x: left + between(random, 0.25, 0.75) * width,
    y: top + between(random, 0.15, 0.85) * length,
    size: between(random, 5, 9),
  }));
  const sheen = { y: top + between(random, 0.2, 0.8) * length, reach: between(random, 80, 200) };
  const middle = (top + bottom) / 2;
  for (const shift of wrapShifts(middle, length / 2, tile)) {
    const across = context.createLinearGradient(left, 0, right, 0);
    across.addColorStop(0, toneColor(tone, lift + 2.5));
    across.addColorStop(0.5, toneColor(tone, lift));
    across.addColorStop(1, toneColor(tone, lift - 2.5));
    context.fillStyle = across;
    context.fillRect(left, top + shift, width, length);
    // The ends of a board take up more water: they are darker.
    const along = context.createLinearGradient(0, top + shift, 0, bottom + shift);
    along.addColorStop(0, hsl(60, 20, 4, 0.3));
    along.addColorStop(0.12, hsl(60, 20, 4, 0));
    along.addColorStop(0.88, hsl(60, 20, 4, 0));
    along.addColorStop(1, hsl(60, 20, 4, 0.3));
    context.fillStyle = along;
    context.fillRect(left, top + shift, width, length);
    // The wet wood shows the light of the glass roof as a soft, cool sheen.
    fill(
      context,
      glow(context, { x: (left + right) / 2, y: sheen.y }, shift, sheen.reach, [
        hsl(170, 12, 52, 0.1),
        hsl(170, 12, 52, 0),
      ]),
      () => {
        traceOval(context, { x: (left + right) / 2, y: sheen.y }, width / 2, sheen.reach, 0, shift);
      },
    );
    stroke(context, toneColor(tone, -8, 0.4), 1.3, () => {
      for (const line of grain) {
        context.moveTo(line.x, line.from + shift);
        context.quadraticCurveTo(
          line.x + line.wave,
          (line.from + line.to) / 2 + shift,
          line.x,
          line.to + shift,
        );
      }
    });
    for (const knot of knots) {
      stroke(context, toneColor(tone, -9, 0.55), 1.4, () => {
        traceOval(context, knot, knot.size * 0.5, knot.size, 0, shift);
        traceOval(context, knot, knot.size * 0.9, knot.size * 1.7, 0, shift);
      });
    }
    // The heads of the nails: two at each end, where the board lies on a beam.
    fill(context, hsl(40, 10, 9, 0.8), () => {
      for (const y of [top + 22, bottom - 22]) {
        for (const x of [left + width * 0.28, right - width * 0.28]) {
          traceOval(context, { x, y }, 2.4, 2.4, 0, shift);
        }
      }
    });
    // A light edge at the top left, and a dark edge at the bottom right: the boards are a little round.
    stroke(context, toneColor(tone, 6, 0.35), 2, () => {
      context.moveTo(left + 1.5, bottom - 2 + shift);
      context.lineTo(left + 1.5, top + 1.5 + shift);
      context.lineTo(right - 2, top + 1.5 + shift);
    });
    stroke(context, hsl(60, 20, 4, 0.5), 2.5, () => {
      context.moveTo(right - 1.5, top + 2 + shift);
      context.lineTo(right - 1.5, bottom - 1.5 + shift);
      context.lineTo(left + 2, bottom - 1.5 + shift);
    });
  }
}

/** Paints the path of boards: an edge board at each side, and the boards in lanes with their joints. */
function paintPath(sheet: Sheet, random: () => number): void {
  const { context, tile } = sheet;
  context.fillStyle = GAP;
  context.fillRect(PATH.left, 0, PATH.right - PATH.left, tile);
  const inner = { left: PATH.left + EDGE, right: PATH.right - EDGE };
  const lane = (inner.right - inner.left) / LANES;
  for (let index = 0; index < LANES; index++) {
    const left = inner.left + index * lane + 3;
    const right = left + lane - 6;
    const joints = laneJoints(random, tile, 420, 820);
    joints.forEach((joint, at) => {
      const next = joints[at + 1] ?? (joints[0] ?? 0) + tile;
      paintPlank(sheet, random, left, right, joint + 3, next - 3);
    });
  }
  // The edge boards: dark, narrow, with a light top edge.
  for (const left of [PATH.left, PATH.right - EDGE]) {
    context.fillStyle = hsl(40, 12, 11);
    context.fillRect(left, 0, EDGE, tile);
    context.fillStyle = hsl(40, 10, 20, 0.6);
    context.fillRect(left + 2, 0, 3, tile);
  }
}

/** Paints the gravel under the benches: many small stones, each with a shade and some with a light top. */
function paintGravel(sheet: Sheet, random: () => number): void {
  const { tile } = sheet;
  const stones: Stroke[][] = GRAVEL_TONES.map(() => []);
  const all: Stroke[] = [];
  for (let index = 0; index < 3500; index++) {
    const inside = between(random, -10, BED.outer + 10);
    const center = { x: random() < 0.5 ? inside : WIDTH - inside, y: random() * tile };
    const stone: Stroke = {
      center,
      length: between(random, 5, 10),
      width: between(random, 4, 7),
      angle: random() * FULL,
    };
    stones[Math.floor(random() * stones.length)]?.push(stone);
    all.push(stone);
  }
  fillStrokes(
    sheet,
    all.map((stone) => ({ ...stone, center: { x: stone.center.x + 1.6, y: stone.center.y + 2 } })),
    hsl(200, 20, 6, 0.35),
  );
  stones.forEach((list, index) => {
    const tone = GRAVEL_TONES[index] ?? { hue: 200, saturation: 6, lightness: 22 };
    fillStrokes(sheet, list, toneColor(tone, 0));
  });
  fillStrokes(
    sheet,
    all
      .filter((_, index) => index % 3 === 0)
      .map((stone) => ({
        ...stone,
        center: { x: stone.center.x - 1.2, y: stone.center.y - 1.4 },
        length: stone.length * 0.5,
        width: stone.width * 0.45,
      })),
    hsl(190, 8, 32, 0.2),
  );
}

/**
 * Paints the two beds of dark, wet soil between the gravel and the path, where the tomato plants grow: crumbs and
 * clods of soil, some old straw, and small weeds. A dark board edges each side of a bed.
 */
function paintBeds(sheet: Sheet, random: () => number): void {
  const { context, tile } = sheet;
  const width = BED.inner - BED.outer;
  for (const right of [false, true]) {
    context.fillStyle = hsl(24, 24, 10);
    context.fillRect(right ? WIDTH - BED.inner : BED.outer, 0, width, tile);
  }
  const place = (): Point => {
    const inside = between(random, BED.outer, BED.inner);
    return { x: random() < 0.5 ? inside : WIDTH - inside, y: random() * tile };
  };
  const tones = 5;
  const crumbs: Stroke[][] = Array.from({ length: tones }, () => []);
  for (let index = 0; index < 2400; index++) {
    crumbs[Math.floor(random() * tones)]?.push({
      center: place(),
      length: between(random, 4, 11),
      width: between(random, 3, 7),
      angle: random() * FULL,
    });
  }
  crumbs.forEach((list, tone) => {
    fillStrokes(sheet, list, hsl(22 + 2 * tone, 24, 6 + 2.4 * tone, 0.85));
  });
  // Old straw on the soil: thin, pale and dull, so that it does not look like gold.
  stroke(context, hsl(40, 16, 26, 0.55), 1.6, () => {
    for (let index = 0; index < 90; index++) {
      const from = place();
      const to = away(from, random() * FULL, between(random, 14, 30));
      for (const shift of wrapShifts(from.y, 30, tile)) {
        context.moveTo(from.x, from.y + shift);
        context.lineTo(to.x, to.y + shift);
      }
    }
  });
  // The outer edge board of each bed: dark, narrow, with a light top edge. The edge boards of the path are the inner
  // edges of the beds.
  for (const right of [false, true]) {
    const left = right ? WIDTH - BED.outer - EDGE / 2 : BED.outer - EDGE / 2;
    context.fillStyle = hsl(40, 12, 12);
    context.fillRect(left, 0, EDGE, tile);
    context.fillStyle = hsl(40, 10, 22, 0.6);
    context.fillRect(left + 2, 0, 3, tile);
    context.fillStyle = hsl(40, 20, 4, 0.7);
    context.fillRect(left + EDGE - 2, 0, 2, tile);
  }
}

/**
 * The far layer: the path of dark wet boards in the middle, the beds of soil at its sides, the gray gravel under the
 * benches with moss and spilt potting soil, and the soft shade of the bars of the glass roof. It is a little soft,
 * because it is far from the camera.
 */
function paintFloor(random: () => number): Painting {
  const tile = GREENHOUSE_TILE;
  const sheet = createSheet(1024, 1024, tile);
  const { context } = sheet;
  context.fillStyle = hsl(200, 7, 16);
  context.fillRect(0, 0, WIDTH, tile);
  paintGravel(sheet, random);

  // Moss and green algae on the wet gravel.
  const moss: Stroke[][] = [[], [], []];
  for (let index = 0; index < 16; index++) {
    const inside = between(random, 30, BED.outer - 20);
    const middle = { x: index % 2 === 1 ? WIDTH - inside : inside, y: random() * tile };
    const size = between(random, 30, 70);
    const list = moss[index % 3] ?? [];
    for (let piece = 0; piece < size; piece++) {
      list.push({
        center: away(middle, random() * FULL, size * 1.3 * Math.sqrt(random())),
        length: between(random, 5, 10),
        width: between(random, 3, 6),
        angle: random() * FULL,
      });
    }
  }
  moss.forEach((list, step) => {
    fillStrokes(sheet, list, hsl(100 + 10 * step, 26, 14 + 3 * step, 0.75));
  });

  // Spilt potting soil under the benches: dark and dull.
  const soil = createSheet(512, 512, tile);
  fill(soil.context, hsl(24, 30, 7, 0.6), () => {
    for (let index = 0; index < 14; index++) {
      const inside = between(random, 40, BED.outer - 30);
      const center = { x: index % 2 === 1 ? WIDTH - inside : inside, y: random() * tile };
      const radius = between(random, 30, 70);
      const shape = blob(
        random,
        center,
        radius,
        0.45,
        9,
        between(random, 0.5, 0.9),
        random() * FULL,
      );
      for (const shift of wrapShifts(center.y, radius * 1.5, tile))
        traceBlob(soil.context, shape, shift);
    }
  });
  context.drawImage(soften(soil, 0.8), 0, 0, WIDTH, tile);

  paintBeds(sheet, random);
  paintPath(sheet, random);

  // Wet dark patches on the boards: water stands where they sag.
  const wet = createSheet(256, 512, tile);
  fill(wet.context, hsl(160, 20, 4, 0.3), () => {
    for (let index = 0; index < 6; index++) {
      const center = { x: between(random, PATH.left + 60, PATH.right - 60), y: random() * tile };
      const radius = between(random, 40, 90);
      const shape = blob(random, center, radius, 0.3, 8, between(random, 0.4, 0.7), Math.PI / 2);
      for (const shift of wrapShifts(center.y, radius * 1.4, tile))
        traceBlob(wet.context, shape, shift);
    }
  });
  context.drawImage(soften(wet, 2), 0, 0, WIDTH, tile);

  // The light: soft areas of sun through the glass, and the soft shade of the bars of the roof. The bars go across
  // the greenhouse, every 400 units. Their shade is faint and wide: it must not hide a dark enemy.
  const light = createSheet(256, 512, tile);
  for (let index = 0; index < 12; index++) {
    const center = { x: between(random, 0, WIDTH), y: random() * tile };
    const lit = lightAt(center.x, center.y, tile);
    const radius = between(random, 160, 280);
    const shape = blob(random, center, radius, 0.3, 7, between(random, 0.5, 0.8), 0.4);
    fill(light.context, hsl(42, 40, 60, 0.05 + 0.07 * lit), () => {
      for (const shift of wrapShifts(center.y, radius * 1.3, tile))
        traceBlob(light.context, shape, shift);
    });
  }
  fill(light.context, hsl(160, 30, 3, 0.22), () => {
    for (let y = 120; y < tile; y += 400) {
      light.context.rect(-20, y, WIDTH + 40, 16);
    }
  });
  const lit = soften(light, 3);
  context.drawImage(lit, 0, 0, WIDTH, tile);
  return { canvas: paintFloorThings(softGround(sheet, 0.7, GAP), random, lit), tile };
}

// ---------------------------------------------------------------------------------------------------------------
// The benches, the pots and the plants
// ---------------------------------------------------------------------------------------------------------------

/** Paints a board along y: a box of wood with its grain, a light top left edge and a dark joint around it. */
export function paintSlat(
  context: CanvasRenderingContext2D,
  random: () => number,
  box: Box,
  wood: Tone,
): void {
  const { left, top, width, height } = box;
  context.fillStyle = toneColor(wood, between(random, -2, 2));
  context.fillRect(left, top, width, height);
  stroke(context, toneColor(wood, -7, 0.5), 1.1, () => {
    for (let line = 0; line < Math.max(Math.floor(width / 5), 1); line++) {
      const at = left + between(random, 0.15, 0.85) * width;
      const start = top + between(random, 0, 0.3) * height;
      context.moveTo(at, start);
      context.lineTo(at + between(random, -1, 1), start + between(random, 0.3, 0.7) * height);
    }
  });
  stroke(context, toneColor(wood, 7, 0.45), 1.4, () => {
    context.moveTo(left + 1, top + height - 1);
    context.lineTo(left + 1, top + 1);
    context.lineTo(left + width - 1, top + 1);
  });
  // The dark edge at the bottom right, where the slat meets the next slat: no dark line all around.
  stroke(context, hsl(30, 30, 5, 0.7), 1.4, () => {
    context.moveTo(left + width, top);
    context.lineTo(left + width, top + height);
    context.lineTo(left, top + height);
  });
}

/**
 * Paints a clay pot from above at (0, 0): its thick rim, lighter at the top left, the inner wall in shade, and the wet
 * dark soil in it. Some pots have a white crust of salt on the rim. `rim` is the width of the rim.
 */
export function paintPot(
  context: CanvasRenderingContext2D,
  random: () => number,
  radius: number,
): void {
  const clay = pick(random, TERRACOTTA_TONES, CLAY);
  const rim = Math.max(radius * 0.16, 4);
  const middle = { x: 0, y: 0 };
  fill(
    context,
    glow(context, { x: -radius * 0.45, y: -radius * 0.45 }, 0, radius * 2, [
      toneColor(clay, 4),
      toneColor(clay, 0),
      toneColor(clay, -10),
    ]),
    () => {
      traceOval(context, middle, radius, radius, 0, 0);
    },
  );
  // The inner wall: in shade at the top left (the rim hides the sun there), lit at the bottom right.
  fill(
    context,
    glow(context, { x: radius * 0.3, y: radius * 0.3 }, 0, radius * 1.1, [
      toneColor(clay, -6),
      toneColor(clay, -16),
    ]),
    () => {
      traceOval(context, middle, radius - rim, radius - rim, 0, 0);
    },
  );
  fill(
    context,
    glow(context, { x: radius * 0.15, y: radius * 0.15 }, 0, radius, [
      hsl(24, 30, 11),
      hsl(24, 30, 6),
    ]),
    () => {
      traceOval(context, middle, radius - rim * 1.7, radius - rim * 1.7, 0, 0);
    },
  );
  if (random() < 0.35) {
    // A white crust of salt on a part of the rim: old pots have it.
    const start = random() * FULL;
    stroke(context, hsl(40, 10, 62, 0.25), rim * 0.7, () => {
      context.moveTo(Math.cos(start) * (radius - rim / 2), Math.sin(start) * (radius - rim / 2));
      context.arc(0, 0, radius - rim / 2, start, start + between(random, 1, 2.2));
    });
  }
  // The outer side of the rim in shade at the bottom right: no dark line all around.
  stroke(context, hsl(14, 30, 8, 0.6), 1.6, () => {
    context.arc(0, 0, radius - 0.8, SHADE_SIDE - 1.3, SHADE_SIDE + 1.3);
  });
}

/** Paints a leaf of the list `LEAF_GREENS` with a light side, a vein and a dark edge. */
export function paintGreenLeaf(
  context: CanvasRenderingContext2D,
  outline: Point[],
  tone: Tone,
  lighter: number,
): void {
  fill(context, toneColor(tone, lighter), () => {
    traceLine(context, outline, 0, true);
  });
  stroke(context, hsl(tone.hue, tone.saturation, 6, 0.55), 1, () => {
    traceLine(context, outline, 0, true);
  });
}

/**
 * Paints the leaf of a tomato plant: the stalk, and the small toothed leaves, each with a light middle vein. Without
 * `withStalk`, it paints only the small leaves: a plant paints all its stalks first, so that the leaves hide them.
 */
export function paintTomatoLeaf(
  context: CanvasRenderingContext2D,
  shape: CompoundLeaf,
  tone: Tone,
  lighter: number,
  withStalk = true,
): void {
  if (withStalk) {
    stroke(context, toneColor(tone, lighter - 3), 2.6, () => {
      traceLine(context, shape.stalk, 0);
    });
  }
  // All small leaves of one leaf have one color: one path for their fill, one for their edges and one for their veins.
  fill(context, toneColor(tone, lighter), () => {
    for (const outline of shape.leaflets) traceLine(context, outline, 0, true);
  });
  stroke(context, hsl(tone.hue, tone.saturation, 6, 0.55), 1, () => {
    for (const outline of shape.leaflets) traceLine(context, outline, 0, true);
  });
  stroke(context, toneColor(tone, lighter + 7, 0.5), 0.9, () => {
    for (const outline of shape.leaflets) {
      const base = outline[0];
      const tip = outline[Math.floor(outline.length / 2)];
      if (base === undefined || tip === undefined) continue;
      context.moveTo(base.x, base.y);
      context.lineTo(tip.x, tip.y);
    }
  });
}

/** Paints a round fruit (a tomato): its color, a dark side at the bottom right, a soft gleam and the green calyx. */
export function paintFruit(
  context: CanvasRenderingContext2D,
  random: () => number,
  center: Point,
  radius: number,
  tone: Tone,
): void {
  fill(
    context,
    glow(context, { x: center.x - radius * 0.35, y: center.y - radius * 0.35 }, 0, radius * 1.7, [
      toneColor(tone, 6),
      toneColor(tone, 0),
      toneColor(tone, -14),
    ]),
    () => {
      traceOval(context, center, radius, radius * 0.94, random() * FULL, 0);
    },
  );
  // A small, soft gleam: matte, so that the fruit does not look like a thing to collect.
  fill(context, hsl(tone.hue + 10, 30, 62, 0.28), () => {
    traceOval(
      context,
      { x: center.x - radius * 0.38, y: center.y - radius * 0.4 },
      radius * 0.22,
      radius * 0.14,
      -0.7,
      0,
    );
  });
  // The green calyx at the stalk: five small pointed sepals.
  const turn = random() * FULL;
  fill(context, hsl(110, 30, 25), () => {
    for (let point = 0; point < 5; point++) {
      const angle = turn + (FULL * point) / 5;
      const sepal = leaflet(random, center, angle, radius * 0.42, radius * 0.2, 2, 0);
      traceLine(context, sepal, 0, true);
    }
  });
}

/**
 * Paints a tomato plant in the bed, from above: 7 to 9 large leaves that grow out from the stake in its middle, and one
 * or two trusses of tomatoes. Most tomatoes are green, some orange red, few ripe red. `inward` is the direction to the
 * middle of the field: the plant grows more leaves to the light there. `green` is the share of the green tomatoes, and
 * `trusses` the most trusses of a plant.
 */
export function paintTomatoPlant(
  sheet: Sheet,
  random: () => number,
  center: Point,
  inward: number,
  green = 0.72,
  trusses = 2,
): void {
  drawTurned(sheet, random, center, 0, 200, (context, own) => {
    const tone = pick(own, LEAF_GREENS, GREEN);
    const count = Math.floor(between(own, 7, 10));
    const start = own() * FULL;
    const leaves = Array.from({ length: count }, (_, index) => {
      const turn = start + (FULL * (index + between(own, -0.2, 0.2))) / count;
      const toward = Math.cos(turn - inward) > 0 ? 1.12 : 0.9;
      const length = between(own, 100, 150) * toward;
      // The leaves grow at different heights of the stem: from above, their stalks start at different places.
      const shape = tomatoLeaf(
        own,
        away({ x: 0, y: 0 }, turn + between(own, 1.5, 4.8), between(own, 4, 28)),
        turn,
        length,
        3,
        between(own, -25, 25),
      );
      return { shape, lighter: between(own, -3, 3) + 2 * Math.cos(turn + 2.36) };
    });
    leaves.sort((one, other) => one.lighter - other.lighter);
    // All stalks first: the small leaves hide most of them.
    stroke(context, toneColor(tone, -7), 2.2, () => {
      for (const one of leaves) traceLine(context, one.shape.stalk, 0);
    });
    for (const one of leaves) paintTomatoLeaf(context, one.shape, tone, one.lighter, false);
    // The stake in the middle, a spiral of metal: from above, only its top shows.
    fill(context, hsl(200, 8, 30), () => {
      traceOval(context, { x: 0, y: 0 }, 4.5, 4.5, 0, 0);
    });
    stroke(context, hsl(200, 10, 8, 0.8), 1.2, () => {
      traceOval(context, { x: 0, y: 0 }, 4.5, 4.5, 0, 0);
    });
    const held = own() < 0.5 ? 1 : trusses;
    for (let truss = 0; truss < held; truss++) {
      const place = away({ x: 0, y: 0 }, inward + between(own, -1.6, 1.6), between(own, 35, 70));
      const fruits = Math.floor(between(own, 3, 6));
      for (let fruit = 0; fruit < fruits; fruit++) {
        const ripe = own();
        const fruitTone =
          ripe < green
            ? { hue: between(own, 92, 104), saturation: 32, lightness: 25 }
            : ripe < green + ((1 - green) * 9) / 14
              ? pick(own, RIPE_TONES.slice(2), { hue: 14, saturation: 70, lightness: 36 })
              : pick(own, RIPE_TONES.slice(0, 2), { hue: 3, saturation: 70, lightness: 34 });
        paintFruit(
          context,
          own,
          away(place, (FULL * fruit) / fruits + own(), between(own, 8, 16)),
          between(own, 11, 15),
          fruitTone,
        );
      }
    }
  });
}

/**
 * Paints a chili plant in its pot: three to five short branches that grow from the middle, each with narrow pointed
 * leaves at its two sides, and some pods that hang at the ends of the branches. The rim of the pot stays free at most
 * places. Most pods are green, some red.
 */
export function paintChiliPlant(
  context: CanvasRenderingContext2D,
  random: () => number,
  radius: number,
): void {
  paintPot(context, random, radius);
  const tone = pick(random, LEAF_GREENS, GREEN);
  const branches = Math.floor(between(random, 3, 6));
  const start = random() * FULL;
  const ends: { place: Point; turn: number }[] = [];
  const leaves: { outline: Point[]; lighter: number }[] = [];
  for (let branch = 0; branch < branches; branch++) {
    const turn = start + (FULL * (branch + between(random, -0.25, 0.25))) / branches;
    const reach = radius * between(random, 0.55, 0.85);
    const end = away({ x: 0, y: 0 }, turn, reach);
    ends.push({ place: end, turn });
    const pairs = Math.floor(between(random, 2, 4));
    for (let pair = 0; pair < pairs; pair++) {
      const part = (pair + 1) / (pairs + 0.5);
      const base = away({ x: 0, y: 0 }, turn, reach * part);
      for (const sign of [-1, 1]) {
        const angle = turn + sign * between(random, 0.5, 1);
        const length = radius * between(random, 0.38, 0.6) * (1.1 - 0.3 * part);
        const sun = Math.cos(angle + 2.36);
        leaves.push({
          outline: leaflet(random, base, angle, length, length * 0.38, 3, 0),
          lighter: between(random, -3, 2) + 2 * sun + part,
        });
      }
    }
    // A leaf at the end of the branch.
    const length = radius * between(random, 0.4, 0.55);
    leaves.push({
      outline: leaflet(random, end, turn, length, length * 0.38, 3, 0),
      lighter: 3 + 2 * Math.cos(turn + 2.36),
    });
  }
  // The darker leaves first: the light leaves on top look nearer to the sun.
  leaves.sort((one, other) => one.lighter - other.lighter);
  stroke(context, toneColor(tone, -6), radius * 0.05, () => {
    for (const end of ends) {
      context.moveTo(0, 0);
      context.lineTo(end.place.x, end.place.y);
    }
  });
  for (const one of leaves) paintGreenLeaf(context, one.outline, tone, one.lighter);
  for (const end of ends) {
    if (random() < 0.45) continue;
    const red = random() < 0.4;
    const color = red
      ? toneColor(pick(random, RIPE_TONES, { hue: 3, saturation: 70, lightness: 34 }), 0)
      : hsl(between(random, 96, 110), 42, 28);
    const base = away(end.place, end.turn + Math.PI, radius * 0.15);
    const outline = chiliPod(
      base,
      end.turn + between(random, -0.6, 0.6),
      between(random, 0.45, 0.65) * radius,
      radius * 0.16,
      between(random, -0.5, 0.5),
      6,
    );
    fill(context, color, () => {
      traceLine(context, outline, 0, true);
    });
    stroke(context, hsl(10, 30, 7, 0.6), 0.9, () => {
      traceLine(context, outline, 0, true);
    });
    fill(context, hsl(110, 36, 16), () => {
      traceOval(context, base, radius * 0.07, radius * 0.07, 0, 0);
    });
  }
}

/** Paints a small pot with seedlings: two to four small plants, each with two round seed leaves. */
function paintSeedlingPot(
  context: CanvasRenderingContext2D,
  random: () => number,
  radius: number,
): void {
  paintPot(context, random, radius);
  const plants = Math.floor(between(random, 2, 5));
  for (let plant = 0; plant < plants; plant++) {
    const center = away({ x: 0, y: 0 }, random() * FULL, radius * 0.35 * Math.sqrt(random()));
    paintSeedling(context, random, center, between(random, 5, 7));
  }
}

/** Paints one seedling: two round seed leaves on opposite sides of its stem. */
export function paintSeedling(
  context: CanvasRenderingContext2D,
  random: () => number,
  center: Point,
  size: number,
): void {
  const turn = random() * FULL;
  fill(context, hsl(between(random, 100, 120), 34, between(random, 26, 32)), () => {
    for (const side of [0, Math.PI]) {
      traceOval(
        context,
        away(center, turn + side, size * 0.75),
        size * 0.75,
        size * 0.45,
        turn + side,
        0,
      );
    }
  });
  stroke(context, hsl(120, 30, 8, 0.5), 0.7, () => {
    for (const side of [0, Math.PI]) {
      traceOval(
        context,
        away(center, turn + side, size * 0.75),
        size * 0.75,
        size * 0.45,
        turn + side,
        0,
      );
    }
  });
}

/**
 * Paints a seed tray of dark plastic from above: a grid of `columns` x `rows` cells with soil, and a seedling in most
 * cells.
 */
export function paintTray(
  context: CanvasRenderingContext2D,
  random: () => number,
  width: number,
  height: number,
  columns = 4,
  rows = 6,
): void {
  const tray = { left: -width / 2, top: -height / 2, width, height };
  context.fillStyle = hsl(190, 8, 12);
  context.fillRect(tray.left, tray.top, width, height);
  stroke(context, hsl(190, 8, 24, 0.6), 1.4, () => {
    context.moveTo(tray.left + 1, tray.top + height - 1);
    context.lineTo(tray.left + 1, tray.top + 1);
    context.lineTo(tray.left + width - 1, tray.top + 1);
  });
  const cells = trayCells(tray, columns, rows, 4);
  for (const cell of cells) {
    context.fillStyle = hsl(24, 28, between(random, 8, 11));
    context.fillRect(cell.left, cell.top, cell.width, cell.height);
    context.fillStyle = hsl(190, 10, 5, 0.6);
    context.fillRect(cell.left, cell.top, cell.width, 3);
  }
  for (const cell of cells) {
    if (random() < 0.8) {
      paintSeedling(
        context,
        random,
        { x: cell.left + cell.width / 2, y: cell.top + cell.height / 2 },
        between(random, 6, 9),
      );
    }
  }
  stroke(context, hsl(190, 10, 4, 0.7), 1.6, () => {
    context.moveTo(tray.left + width, tray.top);
    context.lineTo(tray.left + width, tray.top + height);
    context.lineTo(tray.left, tray.top + height);
  });
}

/** Paints a stack of empty clay pots: each pot sits in the pot under it, thus the camera sees rings in rings. */
export function paintPotStack(
  context: CanvasRenderingContext2D,
  random: () => number,
  radius: number,
): void {
  const clay = pick(random, TERRACOTTA_TONES, CLAY);
  fill(context, toneColor(clay, -2), () => {
    traceOval(context, { x: 0, y: 0 }, radius, radius, 0, 0);
  });
  for (let ring = 1; ring <= 4; ring++) {
    const size = radius * (1 - ring * 0.12);
    const off = { x: ring * 1.5, y: ring * 1.5 };
    stroke(context, hsl(14, 30, 10, 0.55), 2, () => {
      traceOval(context, off, size, size, 0, 0);
    });
    stroke(context, toneColor(clay, 4, 0.5), 1.2, () => {
      context.moveTo(off.x + Math.cos(2.4) * (size - 2), off.y + Math.sin(2.4) * (size - 2));
      context.arc(off.x, off.y, size - 2, 2.4, 4.6);
    });
  }
  fill(context, hsl(20, 30, 6), () => {
    traceOval(context, { x: 8, y: 8 }, radius * 0.4, radius * 0.4, 0, 0);
  });
  stroke(context, hsl(14, 30, 8, 0.6), 1.6, () => {
    context.arc(0, 0, radius - 0.8, SHADE_SIDE - 1.3, SHADE_SIDE + 1.3);
  });
}

/**
 * Paints a watering can of zinc from above: its round body, the handle over it, the long spout and the rose at its
 * end. The zinc is a cool gray with soft gleams. `turn` is the turn of the can in the field: the light stays at the top
 * left of the field.
 */
export function paintCan(
  context: CanvasRenderingContext2D,
  random: () => number,
  turn: number,
): void {
  const body = { x: 0, y: 0 };
  const sun = SUN_SIDE - turn;
  // The spout: a long narrow tube to the rose.
  stroke(context, hsl(190, 8, 26), 9, () => {
    context.moveTo(30, 6);
    context.lineTo(118, 18);
  });
  stroke(context, hsl(190, 8, 36, 0.6), 2.5, () => {
    context.moveTo(32, 2.5);
    context.lineTo(118, 14);
  });
  fill(context, glow(context, { x: 120, y: 16 }, 0, 14, [hsl(190, 8, 34), hsl(190, 8, 20)]), () => {
    traceOval(context, { x: 122, y: 18 }, 9, 13, 0.15, 0);
  });
  fill(
    context,
    glow(context, away(body, sun, 20), 0, 70, [hsl(190, 8, 38), hsl(190, 8, 28), hsl(190, 10, 15)]),
    () => {
      traceOval(context, body, 44, 38, 0, 0);
    },
  );
  // The rings of the zinc, and the opening at the top.
  stroke(context, hsl(190, 10, 18, 0.6), 1.4, () => {
    traceOval(context, body, 36, 30, 0, 0);
  });
  fill(context, hsl(190, 12, 8), () => {
    traceOval(context, { x: -18, y: 0 }, 11, 10, 0, 0);
  });
  stroke(context, hsl(190, 8, 30), 6, () => {
    context.moveTo(-36, -10);
    context.quadraticCurveTo(0, -30 + between(random, -2, 2), 30, -8);
  });
  // The side of the body in shade: no dark line all around.
  stroke(context, hsl(190, 10, 8, 0.6), 1.6, () => {
    context.ellipse(0, 0, 43.2, 37.2, 0, sun + Math.PI - 1.3, sun + Math.PI + 1.3);
  });
}

/**
 * Paints drops on glass: a dark edge at the bottom right, a lighter body, and in a larger drop a very small, soft light
 * of the sky at the top left. The lights are small and faint: they must not look like pollen or like a shot.
 */
export function paintDrops(
  context: CanvasRenderingContext2D,
  drops: Drop[],
  gleamFrom: number,
): void {
  fill(context, hsl(160, 30, 6, 0.35), () => {
    for (const drop of drops) {
      const under = { x: drop.center.x + drop.radius * 0.25, y: drop.center.y + drop.radius * 0.3 };
      traceOval(context, under, drop.radius, drop.radius, 0, 0);
    }
  });
  fill(context, hsl(160, 16, 70, 0.3), () => {
    for (const drop of drops) {
      traceOval(context, drop.center, drop.radius * 0.8, drop.radius * 0.8, 0, 0);
    }
  });
  fill(context, hsl(170, 30, 92, 0.55), () => {
    for (const drop of drops) {
      if (drop.radius < gleamFrom) continue;
      const gleam = {
        x: drop.center.x - drop.radius * 0.35,
        y: drop.center.y - drop.radius * 0.35,
      };
      traceOval(context, gleam, drop.radius * 0.25, drop.radius * 0.25, 0, 0);
    }
  });
}

/** Paints one soft band of the light of the sky across a pane, from its top left to its bottom right. */
export function paintSkyBand(context: CanvasRenderingContext2D, pane: Box, alpha: number): void {
  const { left, top, width, height } = pane;
  const band = context.createLinearGradient(left, top, left + width, top + height);
  band.addColorStop(0.25, hsl(170, 30, 90, 0));
  band.addColorStop(0.35, hsl(170, 30, 90, alpha));
  band.addColorStop(0.45, hsl(170, 30, 90, 0));
  context.fillStyle = band;
  context.fillRect(left, top, width, height);
}

/**
 * Paints the glass of a pane over a box: a milky mist of the warm, wet air, the drops on it, some clear tracks where
 * drops ran down, and a soft band of the light of the sky.
 */
function paintWetGlass(context: CanvasRenderingContext2D, random: () => number, pane: Box): void {
  const { left, top, width, height } = pane;
  context.save();
  context.beginPath();
  context.rect(left, top, width, height);
  context.clip();
  context.fillStyle = hsl(160, 18, 74, 0.2);
  context.fillRect(left, top, width, height);
  // The tracks of the drops that ran down: the mist is thinner there, and the glass is darker.
  for (let track = 0; track < 3; track++) {
    const start = {
      x: left + between(random, 0.1, 0.9) * width,
      y: top + between(random, 0, 0.4) * height,
    };
    const line = dropTrack(random, start, Math.PI / 2, between(random, 0.4, 0.8) * height, 5);
    stroke(context, hsl(160, 20, 8, 0.22), between(random, 3, 5), () => {
      traceLine(context, line, 0);
    });
  }
  paintDrops(context, paneDrops(random, pane, Math.round((width * height) / 260), 1.5, 4.5), 3);
  paintSkyBand(context, pane, 0.12);
  context.restore();
}

/**
 * Paints a cold frame from above at (0, 0): a low box of wood on the gravel with young lettuce in rows, and a lid of two
 * wet panes of glass in a frame. x goes across the box, y along it.
 */
function paintColdFrame(
  context: CanvasRenderingContext2D,
  random: () => number,
  width: number,
  height: number,
): void {
  const box = { left: -width / 2, top: -height / 2, width, height };
  const wood = { ...BENCH_WOOD, lightness: BENCH_WOOD.lightness - 3 };
  paintSlat(context, random, box, wood);
  const edge = 12;
  const inside = {
    left: box.left + edge,
    top: box.top + edge,
    width: width - 2 * edge,
    height: height - 2 * edge,
  };
  context.fillStyle = hsl(24, 26, 10);
  context.fillRect(inside.left, inside.top, inside.width, inside.height);
  // Young lettuce in rows: small round heads of light leaves.
  for (let row = 0; row < 3; row++) {
    for (let plant = 0; plant < 5; plant++) {
      const center = {
        x: inside.left + ((plant + 0.5) * inside.width) / 5 + between(random, -4, 4),
        y: inside.top + ((row + 0.5) * inside.height) / 3 + between(random, -4, 4),
      };
      const tone = pick(random, LEAF_GREENS, GREEN);
      const start = random() * FULL;
      for (let leafIndex = 0; leafIndex < 6; leafIndex++) {
        const turn = start + (FULL * leafIndex) / 6;
        paintGreenLeaf(
          context,
          leaflet(random, center, turn, between(random, 11, 15), 10, 3, 0.1),
          tone,
          3 + 2 * Math.cos(turn + 2.36),
        );
      }
    }
  }
  // The shade of the walls of the box on the soil, most at the top left.
  fill(context, hsl(150, 30, 3, 0.45), () => {
    context.rect(inside.left, inside.top, inside.width, 10);
    context.rect(inside.left, inside.top + 10, 10, inside.height - 10);
  });
  // The lid: two panes in a frame of thin bars.
  const half = inside.width / 2;
  paintWetGlass(context, random, { ...inside, width: half - 2 });
  paintWetGlass(context, random, { ...inside, left: inside.left + half + 2, width: half - 2 });
  context.fillStyle = hsl(34, 14, 18);
  context.fillRect(inside.left + half - 3, inside.top - 2, 6, inside.height + 4);
  stroke(context, hsl(34, 12, 34, 0.5), 1.2, () => {
    context.moveTo(inside.left + half - 2.5, inside.top);
    context.lineTo(inside.left + half - 2.5, inside.top + inside.height);
  });
}

/** The kinds of rows of things that stand on a bench, across it. */
type BenchRow = "chilis" | "seedlings" | "tray" | "stack";
const BENCH_ROWS: BenchRow[] = [
  "chilis",
  "seedlings",
  "chilis",
  "tray",
  "chilis",
  "stack",
  "chilis",
];

/** The width of a bench, from the wall to its front edge. */
const BENCH_DEPTH = 290;
/** The two places across a bench where the pots stand, as distances from the wall. */
const BENCH_COLUMNS = [82, 208];

/** A place on a bench or on the floor: `inside` is the distance from the wall. */
function fromWall(right: boolean, inside: number, y: number): Point {
  return { x: right ? WIDTH - inside : inside, y };
}

/**
 * Paints a bench at a wall, from `top` to `bottom`: slats of wood along it with dark gaps, and a thicker board at its
 * front edge. Then the rows of things on it: chili plants in pots, small pots with seedlings, seed trays and stacks of
 * empty pots.
 */
function paintBench(
  low: Sheet,
  high: Sheet,
  random: () => number,
  right: boolean,
  top: number,
  bottom: number,
): void {
  const length = bottom - top;
  const left = right ? WIDTH - BENCH_DEPTH : -20;
  const width = BENCH_DEPTH + 20;
  drawTurned(low, random, { x: 0, y: top + length / 2 }, 0, length / 2 + 4, (context, own) => {
    const y = -length / 2;
    context.fillStyle = hsl(150, 20, 4, 0.85);
    context.fillRect(left, y, width, length);
    const slats = 6;
    const front = 30;
    const slat = (width - front) / slats;
    for (let index = 0; index < slats; index++) {
      const x = (right ? left + front : left) + index * slat;
      paintSlat(
        context,
        own,
        { left: x + 2, top: y + 2, width: slat - 4, height: length - 4 },
        BENCH_WOOD,
      );
    }
    // The front board, thick and a little lighter: it gets the light.
    paintSlat(
      context,
      own,
      { left: right ? left : left + width - front, top: y, width: front, height: length },
      { ...BENCH_WOOD, lightness: BENCH_WOOD.lightness + 3 },
    );
  });
  const [near = 82, far = 208] = BENCH_COLUMNS;
  let y = top + 20;
  let index = Math.floor(random() * BENCH_ROWS.length);
  while (y < bottom - 120) {
    const kind = BENCH_ROWS[index % BENCH_ROWS.length] ?? "chilis";
    index += 1;
    switch (kind) {
      case "chilis": {
        for (const inside of [near, far]) {
          const radius = between(random, 36, 46);
          const center = fromWall(
            right,
            inside + between(random, -6, 6),
            y + 52 + between(random, -8, 8),
          );
          drawTurned(high, random, center, 0, radius * 2.2, (context, own) => {
            paintChiliPlant(context, own, radius);
          });
        }
        y += 115;
        break;
      }
      case "seedlings": {
        for (let row = 0; row < 2; row++) {
          for (let column = 0; column < 4; column++) {
            const center = fromWall(right, 52 + column * 56, y + 30 + row * 54);
            drawTurned(high, random, center, 0, 30, (context, own) => {
              paintSeedlingPot(context, own, between(own, 21, 25));
            });
          }
        }
        y += 120;
        break;
      }
      case "tray":
        drawTurned(
          high,
          random,
          fromWall(right, (near + far) / 2, y + 80),
          Math.PI / 2 + between(random, -0.05, 0.05),
          130,
          (context, own) => {
            paintTray(context, own, 150, 220);
          },
        );
        y += 170;
        break;
      case "stack":
        drawTurned(high, random, fromWall(right, near, y + 50), 0, 50, (context, own) => {
          paintPotStack(context, own, between(own, 38, 44));
        });
        drawTurned(high, random, fromWall(right, far, y + 50), 0, 90, (context, own) => {
          paintChiliPlant(context, own, between(own, 36, 42));
        });
        y += 115;
        break;
    }
    y += between(random, 6, 24);
  }
}

/** The things that stand on the gravel under the benches, one after the other. */
type FloorThing = "frame" | "can" | "stack" | "chili";
const FLOOR_THINGS: FloorThing[] = ["frame", "can", "frame", "stack", "frame", "chili"];

/** Paints one thing on the gravel at the wall, at the height `y`. */
function paintFloorThing(
  low: Sheet,
  high: Sheet,
  random: () => number,
  thing: FloorThing,
  right: boolean,
  y: number,
): void {
  const inward = right ? Math.PI : 0;
  switch (thing) {
    case "frame":
      drawTurned(low, random, fromWall(right, 150, y), 0, 90, (context, own) => {
        paintColdFrame(context, own, 240, 150);
      });
      break;
    case "can":
      {
        const turn = inward + between(random, -0.6, 0.6);
        drawTurned(low, random, fromWall(right, 150, y), turn, 140, (context, own) => {
          paintCan(context, own, turn);
        });
      }
      break;
    case "stack":
      drawTurned(low, random, fromWall(right, 120, y), 0, 50, (context, own) => {
        paintPotStack(context, own, between(own, 40, 46));
      });
      break;
    case "chili": {
      const radius = between(random, 50, 56);
      drawTurned(high, random, fromWall(right, 140, y), 0, radius * 2.4, (context, own) => {
        paintChiliPlant(context, own, radius);
      });
      break;
    }
  }
}

/**
 * Paints the things that stand on the gravel at the walls (cold frames, watering cans, stacks of pots, large chili
 * plants) over the soft floor, sharp, into a larger canvas. They stand on the floor: they move with it, and the benches
 * pass over them. Else they slide over the gravel and seem to float. Each thing casts a soft shade to the bottom right.
 * `light` is the sun and the shade of the roof bars of the floor: it falls on the things too.
 */
function paintFloorThings(
  floor: HTMLCanvasElement,
  random: () => number,
  light: HTMLCanvasElement,
): HTMLCanvasElement {
  const tile = GREENHOUSE_TILE;
  const low = createSheet(2048, 2048, tile);
  const high = createSheet(2048, 2048, tile);
  for (const right of [false, true]) {
    const count = 6;
    let index = Math.floor(random() * FLOOR_THINGS.length);
    for (let place = 0; place < count; place++) {
      const y = ((place + 0.5 + between(random, -0.2, 0.2)) * tile) / count;
      paintFloorThing(
        low,
        high,
        random,
        FLOOR_THINGS[index % FLOOR_THINGS.length] ?? "frame",
        right,
        y,
      );
      index += 1;
    }
  }
  low.context.globalCompositeOperation = "destination-over";
  drawMoved(low, shadeOf(low, SHADE, 512, 1.5), { x: 6, y: 8 }, 0.55);
  low.context.globalCompositeOperation = "source-over";
  drawMoved(low, shadeOf(high, SHADE, 512, 2.5), { x: 12, y: 15 }, 0.6);
  drawMoved(low, high.canvas, { x: 0, y: 0 }, 1);
  // The sun and the shade of the bars of the roof fall on the things too: the same as on the floor.
  low.context.globalCompositeOperation = "source-atop";
  drawMoved(low, light, { x: 0, y: 0 }, 1);
  low.context.globalCompositeOperation = "source-over";
  const sheet = createSheet(2048, 2048, tile);
  sheet.context.drawImage(floor, 0, 0, WIDTH, tile);
  sheet.context.drawImage(low.canvas, 0, 0, WIDTH, tile);
  return sheet.canvas;
}

/**
 * The middle layer: the benches at the two walls with pots, chili plants, seedlings and seed trays on them, and the row
 * of tomato plants in each bed. It is the sharp layer. The tops of the benches and of the plants are nearer to the
 * camera than the floor: they move faster. The things on the gravel are in the layer of the floor. The middle of the
 * field stays calm for the fight. Each thing casts a soft shade to the bottom right.
 */
function paintBenches(random: () => number): Painting {
  const tile = GREENHOUSE_TILE;
  const low = createSheet(2048, 2048, tile);
  const high = createSheet(2048, 2048, tile);
  for (const right of [false, true]) {
    const joints = laneJoints(random, tile, 560, 820);
    joints.forEach((joint, at) => {
      const next = joints[at + 1] ?? (joints[0] ?? 0) + tile;
      const gap = between(random, 170, 210);
      paintBench(low, high, random, right, joint + gap / 2, next - gap / 2);
    });
  }
  // The tomato plants in the beds, in a row along each wall.
  for (const center of plantsOf()) {
    paintTomatoPlant(high, random, center, center.x > WIDTH / 2 ? Math.PI : 0);
  }
  low.context.globalCompositeOperation = "destination-over";
  drawMoved(low, shadeOf(low, SHADE, 512, 1.5), { x: 6, y: 8 }, 0.55);
  low.context.globalCompositeOperation = "source-over";
  drawMoved(low, shadeOf(high, SHADE, 512, 2.5), { x: 12, y: 15 }, 0.6);
  drawMoved(low, high.canvas, { x: 0, y: 0 }, 1);
  return { canvas: low.canvas, tile };
}

// ---------------------------------------------------------------------------------------------------------------
// The glass roof and the steam
// ---------------------------------------------------------------------------------------------------------------

/** The width of the band of roof panes at each edge of the field. */
const PANES = 170;
/** The distance between two bars of the roof. */
const PANE_HEIGHT = 400;

/**
 * The near layer: the wet glass of the roof at the two edges, with the tops of the tomato plants under it. The glass
 * is misted, drops sit on it, and some drops ran down and left clear tracks. The bars of the roof are dark, with a
 * small soft light on their edges. All is a little out of focus, because it is near to the camera.
 */
function paintRoof(random: () => number): Painting {
  const tile = 3200;
  const sheet = createSheet(768, 1536, tile);
  const { context } = sheet;

  // The tops of the tomato plants under the glass: dark leaves at the edges.
  for (let index = 0; index < 14; index++) {
    const right = index % 2 === 1;
    const base = { x: right ? WIDTH + 30 : -30, y: random() * tile };
    const angle = (right ? Math.PI : 0) + between(random, -0.7, 0.7);
    const length = between(random, 170, 240);
    const shape = tomatoLeaf(random, base, angle, length, 3, between(random, -30, 30));
    for (const shift of wrapShifts(base.y, length, tile)) {
      context.save();
      context.translate(0, shift);
      paintTomatoLeaf(
        context,
        shape,
        { hue: 134, saturation: 30, lightness: 11 },
        between(random, -2, 2),
      );
      context.restore();
    }
  }

  // The mist on the panes: a milky veil. The tracks of the drops that ran down to the edge are clear glass.
  const mist = createSheet(768, 1536, tile);
  const panes: Box[] = [];
  for (const right of [false, true]) {
    for (let y = 0; y < tile; y += PANE_HEIGHT) {
      panes.push({ left: right ? WIDTH - PANES : 0, top: y, width: PANES, height: PANE_HEIGHT });
    }
  }
  for (const pane of panes) {
    const right = pane.left > 0;
    const veil = mist.context.createLinearGradient(
      right ? pane.left : pane.left + pane.width,
      0,
      right ? pane.left + pane.width : pane.left,
      0,
    );
    veil.addColorStop(0, hsl(160, 20, 78, 0));
    veil.addColorStop(0.4, hsl(160, 20, 78, 0.05));
    veil.addColorStop(1, hsl(160, 20, 78, 0.1));
    mist.context.fillStyle = veil;
    mist.context.fillRect(pane.left, pane.top, pane.width, pane.height);
  }
  mist.context.globalCompositeOperation = "destination-out";
  for (const pane of panes) {
    const right = pane.left > 0;
    const tracks = Math.floor(between(random, 1, 4));
    for (let track = 0; track < tracks; track++) {
      const start = {
        x: right
          ? pane.left + between(random, 10, 80)
          : pane.left + pane.width - between(random, 10, 80),
        y: pane.top + between(random, 20, pane.height - 20),
      };
      const line = dropTrack(random, start, right ? 0 : Math.PI, between(random, 90, 180), 6);
      stroke(mist.context, "rgba(0, 0, 0, 0.8)", between(random, 5, 8), () => {
        traceLine(mist.context, line, 0);
      });
    }
  }
  mist.context.globalCompositeOperation = "source-over";
  context.drawImage(mist.canvas, 0, 0, WIDTH, tile);

  // The drops: larger than on the cold frames, because the roof is near to the camera. And the light of the sky.
  for (const pane of panes) {
    const inside = { ...pane, left: pane.left + 8, width: pane.width - 16 };
    paintDrops(context, paneDrops(random, inside, 26, 4, 12), 6);
    paintSkyBand(context, pane, 0.08);
  }

  // The bars of the roof: the gutter at the wall, a bar along the inner edge of the panes, and the bars across.
  for (const right of [false, true]) {
    const inner = right ? WIDTH - PANES - 7 : PANES - 7;
    context.fillStyle = hsl(150, 12, 9);
    context.fillRect(right ? WIDTH - 26 : -10, 0, 36, tile);
    context.fillRect(inner, 0, 14, tile);
    for (let y = 0; y < tile; y += PANE_HEIGHT) {
      context.fillRect(right ? inner : -10, y - 6, PANES + 17, 12);
    }
    // A small soft light on the edge of each bar that faces the sun.
    context.fillStyle = hsl(160, 14, 46, 0.35);
    context.fillRect(inner + 1, 0, 2.5, tile);
    for (let y = 0; y < tile; y += PANE_HEIGHT) {
      context.fillRect(right ? inner : -10, y - 5, PANES + 17, 2);
    }
  }
  return { canvas: soften(sheet, 0.9), tile };
}

/**
 * The nearest layer, far out of focus: steam that rises from the wet plants and drifts in front of the camera, most
 * at the edges, and some large dark leaves of the tomato plants. The steam is a faint, cool white: it must not hide
 * the fight.
 */
function paintSteam(random: () => number): Painting {
  const tile = 4000;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  for (let index = 0; index < 4; index++) {
    const right = index % 2 === 1;
    const base = {
      x: right ? WIDTH + 120 : -120,
      y: ((index + between(random, 0.2, 0.8)) * tile) / 4,
    };
    const length = between(random, 380, 520);
    const shape = tomatoLeaf(
      random,
      base,
      (right ? Math.PI : 0) + between(random, -0.5, 0.5),
      length,
      3,
      between(random, -60, 60),
    );
    for (const shift of wrapShifts(base.y, length, tile)) {
      context.save();
      context.translate(0, shift);
      paintTomatoLeaf(context, shape, { hue: 140, saturation: 30, lightness: 6 }, 0);
      context.restore();
    }
  }
  for (let index = 0; index < 9; index++) {
    const right = random() < 0.5;
    const center = {
      x: right ? WIDTH - between(random, 0, 260) : between(random, 0, 260),
      y: random() * tile,
    };
    const radius = between(random, 200, 380);
    for (const shift of wrapShifts(center.y, radius, tile)) {
      fill(
        context,
        glow(context, center, shift, radius, [hsl(150, 18, 84, 0.07), hsl(150, 18, 84, 0)]),
        () => {
          traceOval(context, center, radius, radius * 0.7, between(random, -0.4, 0.4), shift);
        },
      );
    }
  }
  return { canvas: soften(sheet, 3), tile };
}

/**
 * The lights of the greenhouse: the sun through the glass, softer than outside, and more light from all sides, a
 * little warm and green from the leaves. No surface gets more light than by day: no figure glows.
 */
export const GREENHOUSE_LIGHTS: SceneLights = {
  beams: [{ color: "#fff8ee", strength: 1.9, from: [-0.6, 0.8, 1] }],
  around: { color: "#f0f6ea", strength: 1.1 },
};

const TRAIL_SEED = 3301;
const PLANT_SEED = 3307;
const BEE_SEED = 3313;

/** The tomato plants in the beds: the painter and the bumblebees need the same plants. */
function plantsOf(): Point[] {
  return tomatoPlants(cosmeticRandom(PLANT_SEED), GREENHOUSE_TILE);
}

/**
 * Two bumblebees that pollinate the tomatoes, as bumblebees do in a real greenhouse: each one flies a round over the
 * tomato plants of one bed, and lands on the flowers for a moment. The tops of the plants are in the layer of the
 * benches and the plants: the shadows of the bumblebees fall on them.
 */
function fliersOf(): Fliers {
  const random = cosmeticRandom(BEE_SEED);
  const plants = plantsOf().map((center) => ({ center, radius: 150 }));
  return {
    speed: PLANTS_SPEED,
    tile: GREENHOUSE_TILE,
    light: { kind: "sun" },
    lift: 0.12,
    fliers: stopFliers(random, "bumblebee", BUMBLEBEE_PLAN, [
      flowerRoute(random, plants, { x: 400, y: 500 }, 450, GREENHOUSE_TILE),
      flowerRoute(random, plants, { x: WIDTH - 400, y: 1300 }, 450, GREENHOUSE_TILE),
    ]),
  };
}

/** The ants that walk on the path of boards. */
function workersOf(): Workers {
  return workersOn(GREENHOUSE_TILE, greenhouseTrails(cosmeticRandom(TRAIL_SEED)), TRAIL_SEED + 1);
}

/**
 * The greenhouse: the floor of boards and gravel with the things that stand on it, the ants on the path, the benches
 * with the pots and the plants, the wet panes of the roof and the steam. The floor is far below the tops of the plants:
 * it moves slower than the lawn of the garden. The benches pass over the things on the gravel.
 */
export const GREENHOUSE_ART: SceneArt = {
  ground: { paint: paintFloor, speed: 26 },
  plants: { paint: paintBenches, speed: PLANTS_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: paintRoof,
  blur: paintSteam,
  haze: new Color(0.016, 0.03, 0.022),
  lights: GREENHOUSE_LIGHTS,
  dust: 0.12,
};
