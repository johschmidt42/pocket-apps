import { Color } from "three";
import { root } from "./antnest-shapes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  CAVE_TILE,
  caveSpiders,
  caveWebs,
  DAYLIGHT,
  FERN,
  LEAF_TONES,
  lightAt,
  MOSS_TONES,
  MUSHROOM_TONES,
  OPENINGS,
  PREY,
  SHELL,
  SILK,
  STONE_TONES,
  footX,
  WATER,
  webThreads,
  WING_CASE,
  type Web,
} from "./cave-shapes.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawMoved,
  drawTurned,
  fill,
  fillStrokes,
  FULL,
  glow,
  shadeOf,
  soften,
  softGround,
  stroke,
  traceBlob,
  traceLeaf,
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
  leaf,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import type { SceneArt } from "./scene-art.ts";
import { placeWorkers, type Workers } from "./workers.ts";

/**
 * The painter of the cave: the camera looks down on the floor of a long cave under rocks and roots. Daylight falls
 * through gaps in the roof onto the floor in soft green pools: there, moss grows, dry leaves lie and a puddle shines.
 * Between the pools, the cave is dark. Rock walls close the cave at the two sides. Spiders live here: funnel webs at
 * the foot of the walls, sheet webs on the gravel, the remains of their prey, and small spiders that run alone over the
 * floor in dashes (see `workers.ts`). Near
 * the camera are the edges of the rock, roots and large webs out of focus, and in front of them shafts of daylight.
 * It paints each layer one time into a 2D canvas, with the brushes of `paint-canvas.ts`.
 * The floor is cool gray and dark but not black: the enemies stand out in the dark parts too. Nothing is pink (the
 * enemy shots), nothing is golden (the pollen), and the silk is faint and gray (the seeds of Seven are cream).
 */

/** The color of all shade: a very dark blue green. */
const SHADE = hsl(190, 30, 3);
/** The gravel of the floor, if the list of the stone colors has no entry. */
const GRAVEL: Tone = { hue: 172, saturation: 8, lightness: 18 };
const TILE = CAVE_TILE;
/** The phases of the waves of the left and of the right wall. */
const WALL_PHASE = { left: 0.6, right: 2.4 };

/** The tile of the near layer and of the nearest layer: other lengths than the floor, so that the layers do not repeat together. */
const NEAR_TILE = 3200;
const BLUR_TILE = 4000;
/** How far from the edge of the field the rock of a wall gets darker, in field units. */
const DARK_REACH = 330;
/** The seed of the ways of the small spiders: the same seed gives the same ways. */
const SPIDER_SEED = 6151;

/** The place of the foot of a wall of the floor at the height `y`, as x in the field. */
function wallX(y: number, right: boolean): number {
  return footX(y, right, TILE, WALL_PHASE);
}

/** The foot of a wall as a line from above the tile to below it, so that the tile has no gap at its seam. */
function footLine(right: boolean): Point[] {
  return Array.from({ length: Math.round(TILE / 16) + 5 }, (_, index) => {
    const y = index * 16 - 32;
    return { x: wallX(y, right), y };
  });
}

/** A color of the gravel between the dark tone and the lit tone, by the light (0 to 1). */
function gravelColor(light: number, alpha: number): string {
  return hsl(186 - 90 * light, 9 + 7 * light, 10 + 22 * light, alpha);
}

/**
 * Paints the face of a rock wall at one side, from the edge of the field to its foot: dark rock with lighter slabs and
 * cracks, darker to the edge, and a soft dark line where the wall meets the floor.
 */
function paintWallFace(sheet: Sheet, random: () => number, right: boolean): void {
  const { context, tile } = sheet;
  const foot = footLine(right);
  const outside = right ? WIDTH + 20 : -20;
  // The outline of the wall: from the edge of the field along the foot and back. `traceLine` starts a new part of the
  // path at its first point: the outline is one list of points.
  const wall = [{ x: outside, y: -32 }, ...foot, { x: outside, y: tile + 64 }];
  fill(context, hsl(186, 10, 9), () => {
    traceLine(context, wall, 0, true);
  });
  context.save();
  context.beginPath();
  traceLine(context, wall, 0, true);
  context.clip();
  // The slabs of the rock: lighter where daylight falls on them.
  for (let index = 0; index < 160; index++) {
    const y = random() * tile;
    const footInset = right ? WIDTH - wallX(y, right) : wallX(y, right);
    const inset = footInset * between(random, 0.15, 1);
    const center = { x: right ? WIDTH - inset : inset, y };
    const size = between(random, 30, 80);
    const light = lightAt(center, tile) * (inset / footInset);
    const tone = pick(random, STONE_TONES, GRAVEL);
    const shape = blob(random, center, size, 0.18, 5, between(random, 0.5, 0.9), random() * FULL);
    fill(context, toneColor(tone, -6 + 10 * light + 4 * (inset / footInset), 0.75), () => {
      for (const shift of wrapShifts(center.y, size, tile)) traceBlob(context, shape, shift);
    });
    stroke(context, hsl(190, 20, 4, 0.5), 2, () => {
      for (const shift of wrapShifts(center.y, size, tile)) traceBlob(context, shape, shift);
    });
  }
  // The rock gets darker to the edge of the field: there the cave goes on into the dark.
  const dark = context.createLinearGradient(
    right ? WIDTH : 0,
    0,
    right ? WIDTH - DARK_REACH : DARK_REACH,
    0,
  );
  dark.addColorStop(0, hsl(190, 30, 3, 0.85));
  dark.addColorStop(1, hsl(190, 30, 3, 0));
  context.fillStyle = dark;
  context.fillRect(right ? WIDTH - DARK_REACH : 0, -32, DARK_REACH, tile + 64);
  context.restore();
  // The dark line where the wall meets the floor, and a faint lit edge on the right wall, which faces the light.
  stroke(context, hsl(190, 30, 3, 0.55), 14, () => {
    traceLine(context, foot, 0);
  });
  if (right) {
    stroke(context, hsl(150, 10, 30, 0.35), 2.4, () => {
      traceLine(
        context,
        foot.map((point) => ({ x: point.x + 4, y: point.y })),
        0,
      );
    });
  }
}

/**
 * Paints a puddle in a pool of light. It is flat: it casts no shade. Around it, the gravel is dark and wet. The water
 * is dark, with the pale gap of the roof in it at one side, a thin light edge where the light meets the far shore, and
 * some rings of drops that fall from the roof.
 */
function paintPuddle(sheet: Sheet, random: () => number, center: Point, size: number): void {
  const { context } = sheet;
  const shape = blob(random, center, size, 0.25, 10, 0.65, between(random, -0.4, 0.4));
  // The wet gravel around the water.
  fill(context, hsl(190, 20, 6, 0.35), () => {
    traceBlob(
      context,
      shape.map((point) => ({
        x: center.x + (point.x - center.x) * 1.22,
        y: center.y + (point.y - center.y) * 1.22,
      })),
      0,
    );
  });
  fill(context, toneColor(WATER, -2), () => {
    traceBlob(context, shape, 0);
  });
  // The pale gap of the roof in the water.
  fill(
    context,
    glow(context, { x: center.x - size * 0.25, y: center.y - size * 0.1 }, 0, size * 0.6, [
      toneColor(DAYLIGHT, -8, 0.32),
      toneColor(DAYLIGHT, -8, 0),
    ]),
    () => {
      traceBlob(context, shape, 0);
    },
  );
  context.save();
  context.beginPath();
  traceBlob(context, shape, 0);
  context.clip();
  stroke(context, hsl(84, 20, 70, 0.14), 3, () => {
    traceBlob(
      context,
      shape.map((point) => ({ x: point.x - 2, y: point.y - 2 })),
      0,
    );
  });
  context.restore();
  stroke(context, hsl(84, 20, 70, 0.16), 1.1, () => {
    for (let ring = 0; ring < 3; ring++) {
      const at = {
        x: center.x + between(random, -0.4, 0.4) * size,
        y: center.y + between(random, -0.2, 0.2) * size,
      };
      const radius = between(random, 5, 14);
      traceOval(context, at, radius, radius * 0.65, 0, 0);
    }
  });
}

/**
 * The far layer: the floor of gravel and small stones, the pools of daylight with moss and puddles, and the rock
 * walls at the two sides.
 */
function paintFloor(random: () => number): Painting {
  const tile = TILE;
  // First the large areas of color, small and blurred: dry gravel, damp gravel, and the cool gray of the rock.
  const under = createSheet(256, 512, tile);
  under.context.fillStyle = toneColor(GRAVEL, 0);
  under.context.fillRect(0, 0, WIDTH, tile);
  for (let index = 0; index < 90; index++) {
    const center = { x: between(random, -100, WIDTH + 100), y: random() * tile };
    const radius = between(random, 90, 240);
    const tone = pick(random, STONE_TONES, GRAVEL);
    const shape = blob(random, center, radius, 0.3, 7, between(random, 0.6, 1), random() * FULL);
    fill(under.context, toneColor(tone, between(random, -3, 1), 0.5), () => {
      for (const shift of wrapShifts(center.y, radius * 1.3, tile)) {
        traceBlob(under.context, shape, shift);
      }
    });
  }
  const sheet = createSheet(1024, 2048, tile);
  const { context } = sheet;
  context.drawImage(soften(under, 3), 0, 0, WIDTH, tile);

  // The gravel: short round strokes. They are lighter and greener where the daylight falls. Dark tones come first.
  const tones = 7;
  const strokes: Stroke[][] = Array.from({ length: tones }, () => []);
  for (let index = 0; index < 9000; index++) {
    const center = { x: random() * WIDTH, y: random() * tile };
    const light = lightAt(center, tile);
    const tone = Math.min(Math.floor((0.55 * random() + 0.45 * light) * tones), tones - 1);
    strokes[tone]?.push({
      center,
      length: between(random, 4, 11),
      width: between(random, 3, 7),
      angle: random() * FULL,
    });
  }
  strokes.forEach((list, tone) => {
    fillStrokes(sheet, list, gravelColor(tone / (tones - 1), 0.5));
  });
  // Small pebbles with a light top.
  for (let index = 0; index < 700; index++) {
    const center = { x: random() * WIDTH, y: random() * tile };
    const light = lightAt(center, tile);
    const size = between(random, 2, 5.5);
    fill(context, gravelColor(Math.min(light + 0.25, 1), 0.8), () => {
      for (const shift of wrapShifts(center.y, size, tile)) {
        traceOval(context, center, size, size * 0.8, random(), shift);
      }
    });
    fill(context, hsl(150, 10, 20 + 30 * light, 0.5), () => {
      for (const shift of wrapShifts(center.y, size, tile)) {
        traceOval(
          context,
          { x: center.x - size * 0.3, y: center.y - size * 0.3 },
          size * 0.4,
          size * 0.3,
          0,
          shift,
        );
      }
    });
  }
  // Moss in the pools of daylight: low cushions of fine dots, most of them in the middle of the light. A cushion has
  // no hard edge: it is a dense cloud of small dots on a faint dark ground.
  for (const { center, radius } of OPENINGS) {
    for (let index = 0; index < 16; index++) {
      const at = away(center, random() * FULL, radius * 0.8 * Math.sqrt(random()));
      const size = between(random, 14, 36);
      const tone = pick(random, MOSS_TONES, GRAVEL);
      const shape = blob(random, at, size, 0.4, 9, between(random, 0.6, 1), random() * FULL);
      fill(context, toneColor(tone, -8, 0.35), () => {
        for (const shift of wrapShifts(at.y, size * 1.4, tile)) traceBlob(context, shape, shift);
      });
      for (const [lift, count] of [
        [-2, 60],
        [5, 34],
      ] as const) {
        const dots: Stroke[] = Array.from({ length: count }, () => ({
          center: away(at, random() * FULL, size * 1.15 * Math.sqrt(random())),
          length: between(random, 1.6, 3.4),
          width: between(random, 1.4, 2.8),
          angle: random() * FULL,
        }));
        fillStrokes(sheet, dots, toneColor(tone, lift, 0.55));
      }
    }
  }
  for (const opening of OPENINGS.filter((one) => one.puddle)) {
    paintPuddle(sheet, random, away(opening.center, 0.9, opening.radius * 0.35), 70);
  }
  // Cracks in the floor.
  stroke(context, hsl(190, 24, 5, 0.5), 2.2, () => {
    for (let index = 0; index < 26; index++) {
      let at = { x: between(random, 300, WIDTH - 300), y: random() * tile };
      let heading = random() * FULL;
      context.moveTo(at.x, at.y);
      for (let step = 0; step < 6; step++) {
        heading += between(random, -0.6, 0.6);
        at = away(at, heading, between(random, 12, 26));
        context.lineTo(at.x, at.y);
      }
    }
  });
  for (const right of [false, true]) paintWallFace(sheet, random, right);

  // The daylight on the floor: soft green pools, long along the light from the top left.
  const light = createSheet(256, 512, tile);
  for (const { center, radius } of OPENINGS) {
    for (const shift of wrapShifts(center.y, radius * 1.4, tile)) {
      light.context.save();
      light.context.translate(center.x, center.y + shift);
      light.context.rotate(Math.PI / 4);
      light.context.scale(1.25, 1);
      fill(
        light.context,
        glow(light.context, { x: 0, y: 0 }, 0, radius, [
          toneColor(DAYLIGHT, 0, 0.34),
          toneColor(DAYLIGHT, 0, 0.15),
          toneColor(DAYLIGHT, 0, 0),
        ]),
        () => {
          traceOval(light.context, { x: 0, y: 0 }, radius, radius, 0, 0);
        },
      );
      light.context.restore();
    }
  }
  context.drawImage(soften(light, 4), 0, 0, WIDTH, tile);
  return { canvas: softGround(sheet, 0.7, toneColor(GRAVEL, 0)), tile };
}

/**
 * Paints a lump with volume, in the units of a thing: the light comes from the top left. Around its foot, a soft dark
 * shade lies on the ground (the lump lies on it, and the light does not reach under its edge). On the lump: its base
 * color, a broad soft light at the top left, a shade at the bottom right, and a thin light rim at its top edge. It
 * has no dark outline: an outline makes a shape look cut out and put on top.
 */
function paintLump(
  context: CanvasRenderingContext2D,
  shape: Point[],
  size: number,
  tone: Tone,
  light: number,
): void {
  for (const [grow, alpha] of [
    [1.22, 0.12],
    [1.1, 0.18],
  ] as const) {
    fill(context, hsl(190, 30, 3, alpha), () => {
      traceBlob(
        context,
        shape.map((point) => ({
          x: point.x * grow + size * 0.12,
          y: point.y * grow + size * 0.16,
        })),
        0,
      );
    });
  }
  fill(context, toneColor(tone, -2 + 4 * light), () => {
    traceBlob(context, shape, 0);
  });
  context.save();
  context.beginPath();
  traceBlob(context, shape, 0);
  context.clip();
  fill(
    context,
    glow(context, { x: -size * 0.45, y: -size * 0.5 }, 0, size * 1.3, [
      toneColor(tone, 10 + 12 * light, 0.75),
      toneColor(tone, 4 + 6 * light, 0.35),
      toneColor(tone, 0, 0),
    ]),
    () => {
      traceBlob(context, shape, 0);
    },
  );
  fill(
    context,
    glow(context, { x: size * 0.6, y: size * 0.7 }, 0, size * 1.25, [
      hsl(190, 30, 3, 0.55),
      hsl(190, 30, 3, 0.2),
      hsl(190, 30, 3, 0),
    ]),
    () => {
      traceBlob(context, shape, 0);
    },
  );
  stroke(context, toneColor(tone, 18 + 12 * light, 0.35), Math.max(size * 0.08, 1.2), () => {
    traceBlob(
      context,
      shape.map((point) => ({ x: point.x + size * 0.05, y: point.y + size * 0.06 })),
      0,
    );
  });
  context.restore();
}

/**
 * Paints a stone that lies in the gravel, in its own units: a lump with volume, small specks and a vein in the rock,
 * moss on its top in the light, and grains of gravel that lie over its foot: the stone sits in the floor.
 */
function paintStone(
  context: CanvasRenderingContext2D,
  random: () => number,
  size: number,
  light: number,
): void {
  const tone = pick(random, STONE_TONES, GRAVEL);
  const shape = blob(
    random,
    { x: 0, y: 0 },
    size,
    0.28,
    9,
    between(random, 0.6, 0.9),
    random() * FULL,
  );
  paintLump(context, shape, size, tone, light);
  context.save();
  context.beginPath();
  traceBlob(context, shape, 0);
  context.clip();
  for (const lift of [-7, 7]) {
    fill(context, toneColor(tone, lift, 0.35), () => {
      for (let speck = 0; speck < size * 0.8; speck++) {
        const at = { x: between(random, -size, size), y: between(random, -size, size) };
        traceOval(context, at, between(random, 0.6, 1.6), between(random, 0.5, 1.2), random(), 0);
      }
    });
  }
  if (random() < 0.4) {
    stroke(context, toneColor(tone, 12, 0.3), 1.2, () => {
      const angle = random() * FULL;
      const from = away({ x: 0, y: 0 }, angle, size);
      const to = away({ x: 0, y: 0 }, angle + Math.PI + between(random, -0.5, 0.5), size);
      context.moveTo(from.x, from.y);
      context.quadraticCurveTo(
        between(random, -size, size) * 0.3,
        between(random, -size, size) * 0.3,
        to.x,
        to.y,
      );
    });
  }
  if (light > 0.15) {
    const moss = pick(random, MOSS_TONES, GRAVEL);
    const cap = blob(
      random,
      { x: -size * 0.25, y: -size * 0.3 },
      size * 0.5,
      0.4,
      9,
      0.8,
      random() * FULL,
    );
    fill(context, toneColor(moss, 2, 0.7), () => {
      traceBlob(context, cap, 0);
    });
    fill(context, toneColor(moss, 10, 0.5), () => {
      for (let dot = 0; dot < 24; dot++) {
        const at = away(
          { x: -size * 0.25, y: -size * 0.3 },
          random() * FULL,
          size * 0.45 * Math.sqrt(random()),
        );
        traceOval(context, at, 1.2, 1, 0, 0);
      }
    });
  }
  context.restore();
  // Grains of gravel over the foot of the stone, most of them at its lower edge.
  for (let grain = 0; grain < size * 0.9; grain++) {
    const angle = between(random, -0.6, 2.4);
    const at = away({ x: 0, y: 0 }, angle, size * between(random, 0.72, 1.08));
    const grainSize = between(random, 1.4, 3.4);
    fill(context, gravelColor(Math.min(light + random() * 0.3, 1), 0.95), () => {
      traceOval(context, at, grainSize, grainSize * 0.8, random(), 0);
    });
  }
}

/** Paints a dry leaf that the wind blew in: a curled brown leaf with its midrib, and its shade on the gravel. */
function paintLeaf(context: CanvasRenderingContext2D, random: () => number): void {
  const tone = pick(random, LEAF_TONES, { hue: 30, saturation: 30, lightness: 26 });
  const length = between(random, 30, 46);
  const shape = leaf({ x: -length / 2, y: 0 }, 0, length, length * 0.32, between(random, -6, 6));
  fill(context, toneColor(tone, 0), () => {
    traceLeaf(context, shape, 0);
  });
  stroke(context, toneColor(tone, -8, 0.8), 1.2, () => {
    context.moveTo(-length / 2, 0);
    context.quadraticCurveTo(0, shape.tip.y * 0.3, shape.tip.x, shape.tip.y);
  });
  stroke(context, toneColor(tone, 10, 0.5), 1.4, () => {
    traceLeaf(context, shape, 0);
  });
}

/**
 * Paints a web: the faint sheet of silk, its threads, and the dark mouth of the tube of a funnel web. A sheet web
 * floats a little over the gravel: it has a faint shade below it, a fine weave, light edges where it is tied up, small
 * stones as its anchors, and grains of dust on it that catch the light.
 */
function paintWeb(sheet: Sheet, random: () => number, web: Web): void {
  const { context, tile } = sheet;
  const { lines, outline, anchors } = webThreads(random, web);
  const sheetWeb = web.kind === "sheet";
  for (const shift of wrapShifts(web.hub.y, web.radius * 1.3, tile)) {
    context.save();
    context.translate(0, shift);
    if (sheetWeb) {
      // A small stone at each anchor. `paintLump` paints in the units of the stone: its middle at (0, 0).
      // Only some anchors are stones: the other threads hold on to grains of the gravel.
      for (const anchor of anchors.filter(() => random() < 0.35)) {
        const size = between(random, 3, 6);
        context.save();
        context.translate(anchor.x, anchor.y);
        paintLump(
          context,
          blob(random, { x: 0, y: 0 }, size, 0.2, 7, 0.85),
          size,
          pick(random, STONE_TONES, GRAVEL),
          lightAt(anchor, tile),
        );
        context.restore();
      }
      fill(context, hsl(190, 30, 3, 0.18), () => {
        traceBlob(
          context,
          outline.map((point) => ({ x: point.x + 5, y: point.y + 6 })),
          0,
        );
      });
    }
    fill(
      context,
      sheetWeb
        ? glow(context, web.hub, 0, web.radius * 0.85, [
            toneColor(SILK, 0, 0.05),
            toneColor(SILK, 0, 0.1),
            toneColor(SILK, 6, 0.22),
          ])
        : toneColor(SILK, 0, 0.1),
      () => {
        traceBlob(context, outline, 0);
      },
    );
    if (sheetWeb) {
      // The weave: two kinds of fine, slightly wavy threads that cross.
      context.save();
      context.beginPath();
      traceBlob(context, outline, 0);
      context.clip();
      for (const turn of [
        web.angle,
        web.angle + between(random, 0.7, 1.4),
        web.angle + between(random, 1.8, 2.6),
      ]) {
        stroke(context, toneColor(SILK, 0, 0.06), 0.5, () => {
          for (
            let across = -web.radius;
            across <= web.radius;
            across += between(random, 2.5, 5.5)
          ) {
            const from = away(away(web.hub, turn + Math.PI / 2, across), turn, -web.radius);
            const to = away(away(web.hub, turn + Math.PI / 2, across), turn, web.radius);
            const bend = away(
              { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 },
              turn + Math.PI / 2,
              between(random, -6, 6),
            );
            context.moveTo(from.x, from.y);
            context.quadraticCurveTo(bend.x, bend.y, to.x, to.y);
          }
        });
      }
      context.restore();
    }
    stroke(context, toneColor(SILK, 0, sheetWeb ? 0.3 : 0.3), sheetWeb ? 0.7 : 0.9, () => {
      for (const line of lines) {
        const [from, middle, to] = line;
        if (from !== undefined && middle !== undefined && to !== undefined && line.length === 3) {
          context.moveTo(from.x, from.y);
          context.quadraticCurveTo(middle.x, middle.y, to.x, to.y);
        } else {
          traceLine(context, line, 0);
        }
      }
    });
    if (sheetWeb) {
      fill(context, toneColor(SILK, 10, 0.4), () => {
        for (let speck = 0; speck < 18; speck++) {
          const at = away(web.hub, random() * FULL, web.radius * 0.7 * Math.sqrt(random()));
          traceOval(context, at, 0.9, 0.9, 0, 0);
        }
      });
    }
    if (web.kind === "funnel") {
      fill(context, hsl(190, 30, 3, 0.9), () => {
        traceOval(context, web.hub, 9, 7, web.angle, 0);
      });
      stroke(context, toneColor(SILK, 0, 0.45), 2, () => {
        traceOval(context, web.hub, 10, 8, web.angle, 0);
      });
    }
    context.restore();
  }
}
/** Paints prey that a spider wrapped in silk: a gray spindle with threads around it. */
function paintPrey(context: CanvasRenderingContext2D, random: () => number): void {
  const length = between(random, 12, 18);
  fill(
    context,
    glow(context, { x: -length * 0.3, y: -3 }, 0, length * 1.4, [
      toneColor(PREY, 10),
      toneColor(PREY, 0),
      toneColor(PREY, -12),
    ]),
    () => {
      traceOval(context, { x: 0, y: 0 }, length, length * 0.42, 0, 0);
    },
  );
  stroke(context, toneColor(SILK, -10, 0.55), 0.8, () => {
    for (let turn = 0; turn < 6; turn++) {
      const x = -length * 0.8 + (turn / 5) * length * 1.6;
      context.moveTo(x - 3, -length * 0.4);
      context.lineTo(x + 3, length * 0.4);
    }
  });
}

/**
 * Paints a small group of mushrooms that grow in the damp dark at a wall: round caps with volume and a pale rim, each
 * on its short stem (the stems show only as the shade under the caps), the small ones around the large ones.
 */
function paintMushrooms(context: CanvasRenderingContext2D, random: () => number): void {
  const tone = pick(random, MUSHROOM_TONES, { hue: 28, saturation: 26, lightness: 30 });
  const count = 3 + Math.floor(random() * 4);
  const caps = Array.from({ length: count }, (_, index) => ({
    at:
      index === 0 ? { x: 0, y: 0 } : away({ x: 0, y: 0 }, random() * FULL, between(random, 10, 22)),
    size: index === 0 ? between(random, 9, 13) : between(random, 4, 8),
  })).toSorted((one, two) => one.at.y - two.at.y);
  for (const { at, size } of caps) {
    const shape = blob(random, at, size, 0.06, 10, 0.95);
    context.save();
    context.translate(at.x, at.y);
    paintLump(
      context,
      shape.map((point) => ({ x: point.x - at.x, y: point.y - at.y })),
      size,
      tone,
      0.2,
    );
    stroke(context, toneColor(tone, 14, 0.45), 1, () => {
      traceOval(context, { x: 0, y: 0 }, size * 0.86, size * 0.82, 0, 0);
    });
    fill(context, toneColor(tone, -10, 0.6), () => {
      traceOval(context, { x: -size * 0.05, y: -size * 0.05 }, size * 0.22, size * 0.2, 0, 0);
    });
    context.restore();
  }
}

/**
 * Paints a young fern that grows toward the light, from above: three to five fronds of different lengths that arch
 * out from one middle and bend to their tips. Each frond has many small leaflets in pairs, a little apart along it,
 * that get smaller to its tip; the leaflets of the far side are a little darker. One young frond is still rolled up.
 * Its middle is at (0, 0).
 */
function paintFern(context: CanvasRenderingContext2D, random: () => number, light: number): void {
  const fronds = 3 + Math.floor(random() * 3);
  const start = random() * FULL;
  for (let index = 0; index < fronds; index++) {
    const angle = start + (index / fronds) * FULL + between(random, -0.5, 0.5);
    const length = between(random, 26, 60);
    const bend = between(random, 0.4, 0.9) * (random() < 0.5 ? -1 : 1);
    const steps = 14;
    let place = { x: 0, y: 0 };
    let heading = angle;
    const tone = {
      ...FERN,
      lightness: FERN.lightness + 5 * light + between(random, -2, 2),
      saturation: FERN.saturation + between(random, -4, 2),
    };
    const points = [place];
    for (let step = 1; step <= steps; step++) {
      heading += bend / steps;
      place = away(place, heading, length / steps);
      points.push(place);
    }
    points.slice(2).forEach((point, index) => {
      const part = (index + 2) / steps;
      const before = points[index + 1] ?? point;
      const along = Math.atan2(point.y - before.y, point.x - before.x);
      const size = (1 - part) * 8 + 1.6;
      for (const side of [-1, 1]) {
        const shape = leaf(point, along + side * 0.95, size, size * 0.4, side * 1.2);
        fill(context, toneColor(tone, side * bend > 0 ? -4 : 2, 0.95), () => {
          traceLeaf(context, shape, 0);
        });
      }
    });
    stroke(context, toneColor(tone, -6), 1.3, () => {
      traceLine(context, points, 0);
    });
  }
  // A rolled-up young frond near the middle.
  stroke(context, toneColor(FERN, -2 + 5 * light), 2.2, () => {
    context.arc(3, 2, 4, 0, 1.6 * Math.PI);
  });
}

/** Paints a root that runs over the floor from a wall: dark wood with a light top, half in the gravel. */
function paintFloorRoot(sheet: Sheet, random: () => number, start: Point, angle: number): void {
  const { context, tile } = sheet;
  const length = between(random, 140, 260);
  const main = root(random, start, angle, length, between(random, 13, 20), 9);
  for (const shift of wrapShifts(start.y, length, tile)) {
    main.points.slice(1).forEach((point, index) => {
      const from = main.points[index] ?? point;
      const width = main.widths[index] ?? 1;
      stroke(context, hsl(190, 30, 3, 0.4), width + 3, () => {
        context.moveTo(from.x + 2, from.y + 3 + shift);
        context.lineTo(point.x + 2, point.y + 3 + shift);
      });
      stroke(context, hsl(28, 18, 17), width, () => {
        context.moveTo(from.x, from.y + shift);
        context.lineTo(point.x, point.y + shift);
      });
      stroke(context, hsl(32, 16, 32, 0.55), Math.max(width * 0.35, 0.8), () => {
        context.moveTo(from.x - width * 0.22, from.y - width * 0.22 + shift);
        context.lineTo(point.x - width * 0.22, point.y - width * 0.22 + shift);
      });
    });
    // Gravel over some parts of the root: it is half in the floor.
    for (const point of main.points.filter((_, index) => index % 3 === 2)) {
      const light = lightAt(point, tile);
      for (let grain = 0; grain < 7; grain++) {
        const at = { x: point.x + between(random, -6, 6), y: point.y + between(random, -6, 6) };
        fill(context, gravelColor(light, 0.95), () => {
          traceOval(
            context,
            at,
            between(random, 1.5, 3),
            between(random, 1.2, 2.4),
            random(),
            shift,
          );
        });
      }
    }
  }
}

/**
 * Paints what is left of the prey of a spider: two dark wing cases of a beetle with a dull shine, and some thin legs
 * in pieces.
 */
function paintWingCases(context: CanvasRenderingContext2D, random: () => number): void {
  for (const side of [-1, 1]) {
    context.save();
    context.translate(side * between(random, 4, 10), between(random, -4, 4));
    context.rotate(side * between(random, 0.1, 0.6));
    const shape = Array.from({ length: 10 }, (_, index) => {
      const angle = (index / 10) * FULL;
      return { x: Math.cos(angle) * 5, y: Math.sin(angle) * 12 };
    });
    paintLump(context, shape, 8, WING_CASE, 0.2);
    stroke(context, hsl(200, 20, 50, 0.35), 1, () => {
      context.moveTo(-2, -8);
      context.lineTo(-2.5, 6);
    });
    context.restore();
  }
  stroke(context, toneColor(WING_CASE, 6, 0.8), 1, () => {
    for (let leg = 0; leg < 4; leg++) {
      const from = { x: between(random, -22, 22), y: between(random, -20, 20) };
      const knee = away(from, random() * FULL, between(random, 5, 8));
      const to = away(knee, random() * FULL, between(random, 4, 7));
      context.moveTo(from.x, from.y);
      context.lineTo(knee.x, knee.y);
      context.lineTo(to.x, to.y);
    }
  });
}

/** Paints the empty shell of a snail: a round shell with volume and the spiral of its turns. */
function paintSnailShell(context: CanvasRenderingContext2D, random: () => number): void {
  const size = between(random, 9, 13);
  const shape = blob(random, { x: 0, y: 0 }, size, 0.04, 10, 0.92);
  paintLump(context, shape, size, SHELL, 0.2);
  stroke(context, toneColor(SHELL, -10, 0.7), 1.2, () => {
    for (let step = 0; step <= 40; step++) {
      const turn = (step / 40) * 2.6 * FULL;
      const reach = size * 0.9 * (step / 40);
      const point = { x: Math.cos(turn) * reach * 0.9, y: Math.sin(turn) * reach * 0.85 };
      if (step === 0) context.moveTo(point.x, point.y);
      else context.lineTo(point.x, point.y);
    }
  });
  fill(context, hsl(190, 30, 4, 0.85), () => {
    traceOval(context, { x: size * 0.55, y: size * 0.35 }, size * 0.32, size * 0.24, 0.6, 0);
  });
}

/**
 * Paints a cushion of moss, in its own units: a low lump with volume, made of many fine dots, and some thin stalks
 * with a small capsule at their tips. Moss grows where light and damp meet: at the foot of the walls in the light, and
 * at the edges of the puddles.
 */
function paintMossCushion(
  context: CanvasRenderingContext2D,
  random: () => number,
  size: number,
  light: number,
): void {
  const tone = pick(random, MOSS_TONES, GRAVEL);
  const shape = blob(
    random,
    { x: 0, y: 0 },
    size,
    0.35,
    11,
    between(random, 0.6, 0.95),
    random() * FULL,
  );
  paintLump(context, shape, size, tone, light);
  context.save();
  context.beginPath();
  traceBlob(context, shape, 0);
  context.clip();
  for (const [lift, count] of [
    [-6, 2.2],
    [6 + 6 * light, 1.6],
  ] as const) {
    fill(context, toneColor(tone, lift, 0.6), () => {
      for (let dot = 0; dot < size * count * 2; dot++) {
        const at = away({ x: 0, y: 0 }, random() * FULL, size * Math.sqrt(random()));
        traceOval(context, at, between(random, 0.8, 1.6), between(random, 0.7, 1.3), random(), 0);
      }
    });
  }
  context.restore();
  stroke(context, toneColor(tone, 14, 0.55), 0.6, () => {
    for (let stalk = 0; stalk < size * 0.25; stalk++) {
      const from = away({ x: 0, y: 0 }, random() * FULL, size * 0.6 * Math.sqrt(random()));
      const to = away(from, between(random, -2.6, -2.2), between(random, 4, 8));
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    }
  });
}

/** The small spiders that run alone over the floor, in dashes. */
function spidersOf(): Workers {
  const trails = caveSpiders(cosmeticRandom(SPIDER_SEED), TILE, WALL_PHASE);
  return { tile: TILE, trails, workers: placeWorkers(cosmeticRandom(SPIDER_SEED + 1), trails) };
}

/**
 * The middle layer: the stones, the dry leaves under the gaps, the webs with their prey, and the skins of the
 * spiders. It is the sharp layer. Most things are near the walls: the middle of the floor stays calm for the fight.
 * Each thing casts a short shade that touches it: the things lie on the floor.
 */
function paintThings(random: () => number): Painting {
  const sheet = createSheet(2048, 4096, TILE);
  const { context } = sheet;
  // A place on the floor near a wall: from the foot of the wall up to `reach` into the cave.
  const nearWall = (reach: number): Point => {
    const y = random() * TILE;
    const right = random() < 0.5;
    const foot = wallX(y, right);
    const inset = between(random, 0, reach) * random();
    return { x: right ? foot - inset : foot + inset, y };
  };
  // The roots run over the floor first: the stones lie on them.
  for (let index = 0; index < 8; index++) {
    const right = index % 2 === 1;
    const y = ((index + random()) * TILE) / 8;
    const start = { x: wallX(y, right) + (right ? 10 : -10), y };
    paintFloorRoot(sheet, random, start, (right ? Math.PI : 0) + between(random, -0.7, 0.7));
  }
  const stone = (center: Point, size: number) => {
    const light = lightAt(center, TILE);
    drawTurned(sheet, random, center, 0, size * 1.4, (inner, own) => {
      paintStone(inner, own, size, light);
    });
  };
  for (let index = 0; index < 70; index++) stone(nearWall(260), between(random, 14, 46));
  for (let index = 0; index < 14; index++) {
    stone({ x: between(random, 420, WIDTH - 420), y: random() * TILE }, between(random, 7, 13));
  }
  // Moss where light and damp meet: at the foot of the walls in the light, and at the edges of the puddles.
  for (let found = 0, tries = 0; found < 26 && tries < 400; tries++) {
    const at = nearWall(60);
    const light = lightAt(at, TILE);
    if (light < 0.06) continue;
    found += 1;
    const size = between(random, 12, 28);
    drawTurned(sheet, random, at, 0, size * 1.5, (inner, own) => {
      paintMossCushion(inner, own, size, light);
    });
  }
  for (const opening of OPENINGS.filter((one) => one.puddle)) {
    const puddle = away(opening.center, 0.9, opening.radius * 0.35);
    for (let index = 0; index < 6; index++) {
      const at = away(puddle, random() * FULL, between(random, 70, 95));
      const light = lightAt(at, TILE);
      const size = between(random, 9, 18);
      drawTurned(sheet, random, at, 0, size * 1.5, (inner, own) => {
        paintMossCushion(inner, own, size, light);
      });
    }
  }
  // Mushrooms in the dark at the walls, ferns in the light.
  for (let found = 0, tries = 0; found < 12 && tries < 200; tries++) {
    const at = nearWall(80);
    if (lightAt(at, TILE) > 0.15) continue;
    found += 1;
    drawTurned(sheet, random, at, 0, 40, (inner, own) => {
      paintMushrooms(inner, own);
    });
  }
  for (const { center, radius } of OPENINGS) {
    for (let index = 0; index < 3; index++) {
      // The ferns grow at the side of the pool that has no puddle (see `paintFloor`: the puddle is at the angle 0.9).
      const at = away(
        center,
        0.9 + Math.PI + between(random, -1.3, 1.3),
        radius * between(random, 0.35, 0.75),
      );
      const light = lightAt(at, TILE);
      drawTurned(sheet, random, at, random() * FULL, 70, (inner, own) => {
        paintFern(inner, own, light);
      });
    }
  }
  for (const { center, radius } of OPENINGS) {
    for (let index = 0; index < 8; index++) {
      const at = away(center, random() * FULL, radius * 0.8 * Math.sqrt(random()));
      drawTurned(sheet, random, at, random() * FULL, 30, (inner, own) => {
        paintLeaf(inner, own);
      });
    }
  }
  const webs = caveWebs(random, TILE, WALL_PHASE);
  for (const web of webs) paintWeb(sheet, random, web);
  webs.forEach((web, index) => {
    const at = away(web.hub, web.angle + between(random, -0.4, 0.4), web.radius * 0.45);
    // The remains of the prey take turns: a wrapped prey, wing cases of a beetle, the shell of a snail.
    switch (index % 4) {
      case 0:
        drawTurned(sheet, random, at, random() * FULL, 24, (inner, own) => {
          paintPrey(inner, own);
        });
        return;
      case 1:
        drawTurned(sheet, random, at, random() * FULL, 34, (inner, own) => {
          paintWingCases(inner, own);
        });
        return;
      case 2:
        drawTurned(sheet, random, away(at, web.angle, web.radius * 0.7), 0, 20, (inner, own) => {
          paintSnailShell(inner, own);
        });
        return;
      default:
        return;
    }
  });
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, SHADE, 512, 1.5), { x: 4, y: 5 }, 0.6);
  context.globalCompositeOperation = "source-over";
  return { canvas: sheet.canvas, tile: TILE };
}

/** Paints a root that hangs from the roof: a line that gets thinner to its tip, with a faint light on its top. */
function paintHangingRoot(sheet: Sheet, random: () => number, start: Point, angle: number): void {
  const { context, tile } = sheet;
  const length = between(random, 160, 320);
  const main = root(random, start, angle, length, between(random, 9, 15), 8);
  for (const shift of wrapShifts(start.y, length, tile)) {
    main.points.slice(1).forEach((point, index) => {
      const from = main.points[index] ?? point;
      const width = main.widths[index] ?? 1;
      stroke(context, hsl(28, 20, 10), width, () => {
        context.moveTo(from.x, from.y + shift);
        context.lineTo(point.x, point.y + shift);
      });
      stroke(context, hsl(32, 18, 24, 0.5), Math.max(width * 0.3, 0.8), () => {
        context.moveTo(from.x - width * 0.25, from.y - width * 0.25 + shift);
        context.lineTo(point.x - width * 0.25, point.y - width * 0.25 + shift);
      });
    });
  }
}

/** A gap in the rock at the left edge, where daylight comes in: its place, its size and how strong its light is. */
type Gap = { at: Point; size: number; strength: number };

/**
 * The gaps of the near layer: few, at irregular distances, and each of its own size. The light comes from the top
 * left (as the light of the figures): thus the gaps are in the rock at the left edge, and their shafts fall to the
 * bottom right.
 */
function gapsOf(random: () => number, tile: number): Gap[] {
  return [
    {
      at: { x: between(random, 95, 120), y: between(random, 0.05, 0.25) * tile },
      size: between(random, 36, 46),
      strength: 1,
    },
    {
      at: { x: between(random, 85, 105), y: between(random, 0.55, 0.8) * tile },
      size: between(random, 16, 24),
      strength: 0.55,
    },
  ];
}

/**
 * Paints the shafts of daylight that fall in through the gaps: each one starts at its gap as wide as the gap, gets
 * wider to the bottom right, and fades out softly. A small gap gives a short, faint shaft. The shafts are painted on
 * their own small sheet and blurred a lot: they have no edge.
 */
function paintShafts(sheet: Sheet, random: () => number, gaps: Gap[]): void {
  const { tile } = sheet;
  const light = createSheet(256, 512, tile);
  const { context } = light;
  for (const { at, size, strength } of gaps) {
    const angle = between(random, 0.55, 0.7);
    const length = size * between(random, 17, 21);
    const end = away(at, angle, length);
    const across = angle + Math.PI / 2;
    const gradient = context.createLinearGradient(at.x, at.y, end.x, end.y);
    gradient.addColorStop(0, toneColor(DAYLIGHT, 14, 0.32 * strength));
    gradient.addColorStop(0.35, toneColor(DAYLIGHT, 12, 0.15 * strength));
    gradient.addColorStop(1, toneColor(DAYLIGHT, 12, 0));
    for (const shift of wrapShifts(at.y, length, tile)) {
      fill(context, gradient, () => {
        const near = size * 0.6;
        const far = size * 2.2;
        context.moveTo(at.x + Math.cos(across) * near, at.y + Math.sin(across) * near + shift);
        context.lineTo(end.x + Math.cos(across) * far, end.y + Math.sin(across) * far + shift);
        context.lineTo(end.x - Math.cos(across) * far, end.y - Math.sin(across) * far + shift);
        context.lineTo(at.x - Math.cos(across) * near, at.y - Math.sin(across) * near + shift);
        context.closePath();
      });
      // Dust in the light: few grains, faint, so that a grain does not look like a thing to collect.
      fill(context, toneColor(DAYLIGHT, 8, 0.16 * strength), () => {
        for (let grain = 0; grain < Math.round(size * 0.4); grain++) {
          const along = random() * 0.8;
          const place = away(
            away(at, angle, length * along),
            across,
            size * (0.5 + 1.5 * along) * between(random, -1, 1),
          );
          traceOval(context, place, 2.5, 2.5, 0, shift);
        }
      });
    }
  }
  sheet.context.drawImage(soften(light, 5), 0, 0, WIDTH, tile);
}

/**
 * Paints a gap in the rock: the daylight of the outside, pale green and brightest in its middle, a few dark blades and
 * roots across it, and the lit lips of the rock around it.
 */
function paintGap(sheet: Sheet, random: () => number, gap: Gap): void {
  const { context, tile } = sheet;
  const { at, size, strength } = gap;
  const shape = blob(random, at, size, 0.3, 9, 0.6, between(random, 1.2, 1.9));
  for (const shift of wrapShifts(at.y, size * 1.6, tile)) {
    fill(context, hsl(120, 20, 30, 0.5 * strength), () => {
      traceBlob(
        context,
        shape.map((point) => ({
          x: at.x + (point.x - at.x) * 1.35,
          y: at.y + (point.y - at.y) * 1.35,
        })),
        shift,
      );
    });
    fill(
      context,
      glow(context, at, shift, size, [
        toneColor(DAYLIGHT, 18, 0.95 * strength),
        toneColor(DAYLIGHT, 6, 0.8 * strength),
        toneColor(DAYLIGHT, -16, 0.6 * strength),
      ]),
      () => {
        traceBlob(context, shape, shift);
      },
    );
    // Blades of grass and thin roots of the outside, dark against the light.
    stroke(context, hsl(110, 30, 8, 0.85), 1.6, () => {
      for (let blade = 0; blade < 4; blade++) {
        const from = away(at, between(random, 2.6, 3.8), size * 0.9);
        const to = away(from, between(random, -0.6, 0.4), size * between(random, 0.8, 1.6));
        context.moveTo(from.x, from.y + shift);
        context.quadraticCurveTo(
          (from.x + to.x) / 2 + between(random, -6, 6),
          (from.y + to.y) / 2 + shift,
          to.x,
          to.y + shift,
        );
      }
    });
    stroke(context, hsl(90, 16, 34, 0.6), 2.4, () => {
      traceBlob(context, shape, shift);
    });
  }
}

/**
 * The near layer: the edges of the rock at the two sides, dark and broken, two gaps in the left rock with the shafts of
 * daylight that fall in through them, roots that hang from the roof, and large
 * webs across the corners of the rock. They are dark and a little out of focus, because they are nearer to the
 * camera. The webs stay at the edges.
 */
function paintNear(random: () => number): Painting {
  const tile = NEAR_TILE;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  const gaps = gapsOf(random, tile);
  paintShafts(sheet, random, gaps);
  for (const right of [false, true]) {
    const steps = 80;
    const phase = random() * FULL;
    const edge = Array.from({ length: steps + 1 }, (_, step) => {
      const y = (tile * step) / steps;
      const turn = (FULL * y) / tile;
      const inset = 60 + 26 * Math.sin(3 * turn + phase) + 14 * Math.sin(8 * turn + 2 * phase);
      return { x: right ? WIDTH - inset : inset, y };
    });
    const first = edge[0];
    if (first !== undefined) edge[steps] = { x: first.x, y: tile };
    const outside = right ? WIDTH + 30 : -30;
    fill(context, hsl(190, 12, 7), () => {
      traceLine(context, [{ x: outside, y: 0 }, ...edge, { x: outside, y: tile }], 0, true);
    });
    // Broken pieces of rock along the edge.
    for (let index = 0; index < 46; index++) {
      const at = edge[Math.floor(random() * steps)] ?? { x: 0, y: 0 };
      const center = { x: at.x + (right ? 1 : -1) * between(random, -6, 20), y: at.y };
      const size = between(random, 18, 44);
      const shape = blob(random, center, size, 0.15, 5, between(random, 0.5, 0.9), random() * FULL);
      fill(context, hsl(186, 10, between(random, 7, 13)), () => {
        for (const shift of wrapShifts(center.y, size, tile)) traceBlob(context, shape, shift);
      });
    }
    stroke(context, hsl(150, 10, right ? 26 : 17, 0.5), 3, () => {
      traceLine(context, edge, 0);
    });
    if (!right) for (const gap of gaps) paintGap(sheet, random, gap);
    for (let index = 0; index < 5; index++) {
      const start = { x: right ? WIDTH + 10 : -10, y: random() * tile };
      paintHangingRoot(sheet, random, start, (right ? Math.PI : 0) + between(random, -0.5, 0.5));
    }
    // Threads of silk that hang from the roof down to the floor. Seen from above, a thread that hangs down points to
    // the middle of the picture, and it gets fainter to the far floor. Some end in a small tuft of silk.
    for (let index = 0; index < 7; index++) {
      const start = {
        x: right ? WIDTH - between(random, 40, 110) : between(random, 40, 110),
        y: random() * tile,
      };
      const end = away(
        start,
        (right ? Math.PI : 0) + between(random, -0.35, 0.35),
        between(random, 110, 230),
      );
      const fade = context.createLinearGradient(start.x, start.y, end.x, end.y);
      fade.addColorStop(0, toneColor(SILK, -4, 0.34));
      fade.addColorStop(1, toneColor(SILK, -4, 0.06));
      for (const shift of wrapShifts(start.y, 240, tile)) {
        context.strokeStyle = fade;
        context.lineWidth = 1.3;
        context.beginPath();
        context.moveTo(start.x, start.y + shift);
        context.lineTo(end.x, end.y + shift);
        context.stroke();
        if (index % 2 === 0) {
          fill(context, toneColor(SILK, -10, 0.16), () => {
            traceOval(context, end, 4, 3, 0, shift);
          });
        }
      }
    }
    // Large webs across the corners of the rock.
    for (let index = 0; index < 3; index++) {
      const y = ((index + between(random, 0.2, 0.8)) * tile) / 3;
      const web: Web = {
        hub: { x: right ? WIDTH - between(random, 20, 60) : between(random, 20, 60), y },
        radius: between(random, 120, 170),
        angle: random() * FULL,
        kind: "orb",
      };
      const { lines } = webThreads(random, web);
      stroke(context, toneColor(SILK, -6, 0.22), 1.4, () => {
        for (const shift of wrapShifts(y, web.radius, tile)) {
          for (const line of lines) traceLine(context, line, shift);
        }
      });
    }
  }
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, SHADE, 256, 3), { x: 22, y: 30 }, 0.5);
  context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.2), tile };
}

/** The nearest layer, far out of focus: dark shapes of rock at the edges. */
function paintBlur(random: () => number): Painting {
  const tile = BLUR_TILE;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  fill(context, hsl(190, 24, 4, 0.6), () => {
    for (let index = 0; index < 8; index++) {
      const right = index % 2 === 1;
      const center = {
        x: right ? WIDTH + between(random, -40, 40) : between(random, -40, 40),
        y: ((index + random()) * tile) / 8,
      };
      const size = between(random, 60, 120);
      const shape = blob(random, center, size, 0.25, 6, between(random, 0.6, 0.9), random() * FULL);
      for (const shift of wrapShifts(center.y, size * 1.3, tile)) traceBlob(context, shape, shift);
    }
  });
  return { canvas: soften(sheet, 3), tile };
}

/**
 * The lights of the cave: the cool daylight that falls through the gaps, from the top left as the sun, a little
 * weaker than the sun, and a cool light from all sides. No surface gets more light than by day: no figure glows.
 */
export const CAVE_LIGHTS: SceneLights = {
  beams: [{ color: "#eef6ea", strength: 2, from: [-0.6, 0.8, 1] }],
  around: { color: "#e2eae8", strength: 0.88 },
};

/** The speed of the floor and of the things on it, in field units per second: deep below the roof of the cave. */
const FLOOR_SPEED = 24;

/**
 * The cave: the floor with the pools of daylight, the stones, leaves, webs and skins on it, the edges of the rock and
 * the roots near the camera, and the shafts of daylight. The floor is deep below the roof: it moves slower than the
 * lawn of the garden. The stones and the webs lie on the floor: they move with it, at the same speed.
 */
export const CAVE_ART: SceneArt = {
  ground: { paint: paintFloor, speed: FLOOR_SPEED },
  plants: { paint: paintThings, speed: FLOOR_SPEED },
  workers: spidersOf,
  near: paintNear,
  blur: paintBlur,
  haze: new Color(0.015, 0.022, 0.022),
  lights: CAVE_LIGHTS,
  dust: 0.12,
};
