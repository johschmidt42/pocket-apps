import { Color } from "three";
import { root } from "./antnest-shapes.ts";
import {
  CAVE_TILE,
  caveWebs,
  DAYLIGHT,
  LEAF_TONES,
  lightAt,
  MOSS_TONES,
  OPENINGS,
  PREY,
  SILK,
  SKIN,
  STONE_TONES,
  footX,
  WATER,
  webThreads,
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

/**
 * The painter of the cave: the camera looks down on the floor of a long cave under rocks and roots. Daylight falls
 * through gaps in the roof onto the floor in soft green pools: there, moss grows, dry leaves lie and a puddle shines.
 * Between the pools, the cave is dark. Rock walls close the cave at the two sides. Spiders live here: funnel webs at
 * the foot of the walls, sheet webs on the gravel, prey wrapped in silk and the pale skins that the spiders shed. Near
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
  stroke(context, hsl(84, 20, 70, 0.3), 2.4, () => {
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

/** Paints a flat stone on the floor: a shape with soft corners, lit from the top left, and moss on it in the light. */
function paintStone(sheet: Sheet, random: () => number, center: Point, size: number): void {
  const { context, tile } = sheet;
  const light = lightAt(center, tile);
  const tone = pick(random, STONE_TONES, GRAVEL);
  const shape = blob(random, center, size, 0.2, 7, between(random, 0.65, 0.95), random() * FULL);
  for (const shift of wrapShifts(center.y, size * 1.3, tile)) {
    fill(
      context,
      glow(context, { x: center.x - size * 0.4, y: center.y - size * 0.4 }, shift, size * 1.8, [
        toneColor(tone, 6 + 14 * light),
        toneColor(tone, 2 + 6 * light),
        toneColor(tone, -6),
      ]),
      () => {
        traceBlob(context, shape, shift);
      },
    );
    stroke(context, hsl(190, 24, 5, 0.5), 1.6, () => {
      traceBlob(context, shape, shift);
    });
  }
  if (light > 0.3) {
    const moss = pick(random, MOSS_TONES, GRAVEL);
    const cap = blob(
      random,
      { x: center.x - size * 0.25, y: center.y - size * 0.25 },
      size * 0.55,
      0.35,
      8,
      0.8,
      random() * FULL,
    );
    fill(context, toneColor(moss, 4, 0.8), () => {
      for (const shift of wrapShifts(center.y, size * 1.3, tile)) traceBlob(context, cap, shift);
    });
  }
}

/** Paints a dry leaf that the wind blew in: a curled brown leaf with its midrib. */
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

/** Paints a web: the faint sheet of silk, the spokes and the rings, and the dark mouth of the tube of a funnel web. */
function paintWeb(sheet: Sheet, random: () => number, web: Web): void {
  const { context, tile } = sheet;
  const { lines, outline } = webThreads(random, web);
  for (const shift of wrapShifts(web.hub.y, web.radius, tile)) {
    context.save();
    context.translate(0, shift);
    // The sheet of silk: the many fine threads that the eye does not see one by one.
    fill(context, toneColor(SILK, 0, web.kind === "sheet" ? 0.13 : 0.1), () => {
      traceBlob(context, outline, 0);
    });
    stroke(context, toneColor(SILK, 0, web.kind === "sheet" ? 0.22 : 0.3), 0.9, () => {
      for (const line of lines) traceLine(context, line, 0);
    });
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

/** Paints the skin that a spider shed: a pale, empty spider, with its eight thin legs bent out. */
function paintSkin(context: CanvasRenderingContext2D, random: () => number): void {
  const size = between(random, 10, 15);
  stroke(context, toneColor(SKIN, 0, 0.6), 1.3, () => {
    for (const side of [-1, 1]) {
      for (let leg = 0; leg < 4; leg++) {
        const angle = side * (0.5 + leg * 0.55);
        const knee = away({ x: 0, y: 0 }, angle - Math.PI / 2, size * 1.3);
        const tip = away(knee, angle - Math.PI / 2 + side * 0.8, size * 1.1);
        context.moveTo(0, 0);
        context.lineTo(knee.x, knee.y);
        context.lineTo(tip.x, tip.y);
      }
    }
  });
  fill(context, toneColor(SKIN, 0, 0.6), () => {
    traceOval(context, { x: 0, y: -size * 0.15 }, size * 0.45, size * 0.55, 0, 0);
    traceOval(context, { x: 0, y: size * 0.75 }, size * 0.55, size * 0.7, 0, 0);
  });
  stroke(context, toneColor(SKIN, 14, 0.4), 1, () => {
    traceOval(context, { x: 0, y: size * 0.75 }, size * 0.55, size * 0.7, 0, 0);
  });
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
  for (let index = 0; index < 70; index++) {
    paintStone(sheet, random, nearWall(260), between(random, 14, 46));
  }
  for (let index = 0; index < 14; index++) {
    const center = { x: between(random, 420, WIDTH - 420), y: random() * TILE };
    paintStone(sheet, random, center, between(random, 7, 13));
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
    if (index % 3 !== 0) return;
    const at = away(web.hub, web.angle + between(random, -0.4, 0.4), web.radius * 0.45);
    drawTurned(sheet, random, at, random() * FULL, 24, (inner, own) => {
      paintPrey(inner, own);
    });
  });
  for (let index = 0; index < 8; index++) {
    drawTurned(sheet, random, nearWall(200), random() * FULL, 40, (inner, own) => {
      paintSkin(inner, own);
    });
  }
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

/**
 * The near layer: the edges of the rock at the two sides, dark and broken, roots that hang from the roof, and large
 * webs across the corners of the rock. They are dark and a little out of focus, because they are nearer to the
 * camera. The webs stay at the edges.
 */
function paintNear(random: () => number): Painting {
  const tile = NEAR_TILE;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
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

/**
 * The nearest layer, far out of focus: shafts of green daylight that fall through the gaps in the roof, with some dust
 * in them, and dark shapes of rock at the edges. The light is soft and has no bright spot: a bright spot looks like
 * pollen or like a shot.
 */
function paintBlur(random: () => number): Painting {
  const tile = BLUR_TILE;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  const shafts = 4;
  for (let index = 0; index < shafts; index++) {
    const start = {
      x: between(random, -120, 300),
      y: ((index + between(random, 0.2, 0.8)) * tile) / shafts,
    };
    const end = away(start, between(random, 0.55, 0.8), between(random, 760, 1000));
    const width = between(random, 90, 150);
    const side = { x: -Math.sin(0.65) * width, y: Math.cos(0.65) * width };
    const gradient = context.createLinearGradient(start.x, start.y, end.x, end.y);
    gradient.addColorStop(0, toneColor(DAYLIGHT, 12, 0.035));
    gradient.addColorStop(1, toneColor(DAYLIGHT, 12, 0));
    for (const part of [1.3, 0.85, 0.45]) {
      for (const shift of wrapShifts(start.y, 1100, tile)) {
        fill(context, gradient, () => {
          context.moveTo(start.x - side.x * part, start.y - side.y * part + shift);
          context.lineTo(start.x + side.x * part, start.y + side.y * part + shift);
          context.lineTo(end.x + side.x * 1.6 * part, end.y + side.y * 1.6 * part + shift);
          context.lineTo(end.x - side.x * 1.6 * part, end.y - side.y * 1.6 * part + shift);
          context.closePath();
        });
      }
    }
    fill(context, toneColor(DAYLIGHT, 6, 0.14), () => {
      for (let grain = 0; grain < 14; grain++) {
        const along = random();
        const place = {
          x: start.x + (end.x - start.x) * along + side.x * between(random, -1, 1),
          y: start.y + (end.y - start.y) * along + side.y * between(random, -1, 1),
        };
        const size = between(random, 3, 6);
        for (const shift of wrapShifts(place.y, size, tile)) {
          traceOval(context, place, size, size, 0, shift);
        }
      }
    });
  }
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
  workers: null,
  near: paintNear,
  blur: paintBlur,
  haze: new Color(0.015, 0.022, 0.022),
  lights: CAVE_LIGHTS,
  dust: 0.12,
};
