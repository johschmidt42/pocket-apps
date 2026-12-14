import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  atSides,
  castShade,
  FORM_TILE,
  paintPools,
  paintShafts,
  thingsSheet,
} from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawMoved,
  drawTurned,
  FULL,
  shadeOf,
  soften,
  softGround,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import { between, hsl, type Spot } from "./paint-shapes.ts";
import { PICNIC_FORM_SPEED } from "./picnic-form-kit.ts";
import { paintFlake, paintHole, paintShell } from "./picnic-paper-things.ts";
import type { SceneArt } from "./scene-art.ts";
import { loneWalkers, WASP_LOOK, workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the form "paper" of the picnic: the nest of the wasps, seen from above. Its skin is made of round
 * shells of gray, beige and brown paper that lie over each other as the tiles of a roof. Holes are torn in it: deep in
 * them, in a dim light, show the cells of the combs. Wasps of the nest walk on the paper and mend it.
 */

/** The rows of shells in the tile, and the shells in a row. */
const ROWS = 16;
const COLUMNS = 5;

/** The holes at the sides: the middle of the field stays calm. `squash` makes a hole longer than it is high. */
const HOLES: (Spot & { squash: number; turn: number })[] = [
  { center: { x: 190, y: 2720 }, radius: 235, squash: 0.78, turn: 1.1 },
  { center: { x: 1440, y: 2350 }, radius: 215, squash: 0.86, turn: -0.7 },
  { center: { x: 1490, y: 3080 }, radius: 120, squash: 0.7, turn: 0.4 },
  { center: { x: 250, y: 2010 }, radius: 130, squash: 0.74, turn: -0.3 },
  { center: { x: 1400, y: 1600 }, radius: 270, squash: 0.8, turn: 1.3 },
  { center: { x: 160, y: 1230 }, radius: 220, squash: 0.82, turn: 0.5 },
  { center: { x: 1480, y: 880 }, radius: 140, squash: 0.72, turn: -0.9 },
  { center: { x: 230, y: 470 }, radius: 250, squash: 0.76, turn: 0.8 },
  { center: { x: 1410, y: 230 }, radius: 190, squash: 0.88, turn: 0.2 },
];

/** The far layer: the shells, one row over the other, and soft pools of light and shade on them. */
function paintSkin(random: () => number): Painting {
  const sheet = createSheet(1024, 2048, FORM_TILE);
  const high = FORM_TILE / ROWS;
  const wide = WIDTH / (COLUMNS - 1);
  const rows = Array.from({ length: ROWS }, (_, row) =>
    Array.from({ length: COLUMNS + 1 }, (__, column) => ({
      x: (column - (row % 2 === 0 ? 0 : 0.5)) * wide + between(random, -50, 50),
      y: row * high + between(random, -34, 34),
      turn: between(random, -0.34, 0.34),
      size: between(random, 265, 350),
      seed: Math.floor(random() * 2 ** 31),
    })),
  );
  // Each row hangs over the row above it. The first and the last rows show again at the other edge of the tile, in the
  // same order: the skin has no seam.
  for (let step = -2; step <= ROWS + 2; step++) {
    const row = rows[(step + ROWS) % ROWS] ?? [];
    const shift = Math.floor(step / ROWS) * FORM_TILE;
    for (const shell of row) {
      sheet.context.save();
      sheet.context.translate(shell.x, shell.y + shift - shell.size * 0.5);
      sheet.context.rotate(shell.turn);
      paintShell(sheet.context, cosmeticRandom(shell.seed), shell.size);
      sheet.context.restore();
    }
  }
  // The light of the nest is dim: it comes in spots through the paper.
  paintPools(sheet, random, {
    ...{ color: (alpha) => hsl(30, 24, 62, alpha), strength: 0.55, mode: "overlay" },
    pools: Array.from({ length: 9 }, (_, index) => ({
      center: { x: between(random, 150, 1450), y: ((index + random()) * FORM_TILE) / 9 },
      radius: between(random, 240, 430),
    })),
  });
  paintPools(sheet, random, {
    ...{ color: (alpha) => hsl(232, 30, 6, alpha), strength: 0.42, mode: "source-over" },
    pools: Array.from({ length: 12 }, (_, index) => ({
      center: { x: between(random, 0, WIDTH), y: ((index + random()) * FORM_TILE) / 12 },
      radius: between(random, 380, 620),
    })),
  });
  return { canvas: softGround(sheet, 0.5, hsl(24, 14, 20)), tile: FORM_TILE };
}

/** The middle layer: the torn holes with the combs, and flakes of paper that fell off. */
function paintTears(random: () => number): Painting {
  const sheet = thingsSheet();
  for (let flake = 0; flake < 34; flake++) {
    const size = between(random, 12, 40);
    drawTurned(sheet, random, atSides(random, 700), random() * FULL, size * 2, (context, own) => {
      paintFlake(context, own, size);
    });
  }
  castShade(sheet, hsl(230, 40, 4), { x: 5, y: 7 }, 0.5);
  for (const { center, radius, squash, turn } of HOLES) {
    drawTurned(sheet, random, center, turn, radius * 1.4, (context, own) => {
      paintHole(context, own, radius, squash);
    });
  }
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** The wasps of the nest, each alone on its way. They do not walk over the holes. */
function workersOf(): Workers {
  const trails = loneWalkers(
    cosmeticRandom(8641),
    { tile: FORM_TILE, count: 11, left: 260, right: 1340, keepFree: HOLES },
    WASP_LOOK,
  );
  return workersOn(FORM_TILE, trails, 8647);
}

/** The near layer: shells of the outer skin that hang in from the two sides, nearly black. */
function paintNear(random: () => number): Painting {
  const tile = 3400;
  const sheet = createSheet(512, 1024, tile);
  for (let shell = 0; shell < 7; shell++) {
    const right = shell % 2 === 0;
    const size = between(random, 170, 250);
    const place = {
      x: right ? WIDTH + size * between(random, 0.45, 0.62) : -size * between(random, 0.45, 0.62),
      y: ((shell + between(random, 0.2, 0.8)) * tile) / 7,
    };
    const turn = (right ? 1 : -1) * between(random, 1.1, 1.6);
    drawTurned(sheet, random, place, turn, size * 1.3, (context, own) => {
      paintShell(context, own, size);
    });
  }
  const { context } = sheet;
  context.globalCompositeOperation = "source-atop";
  context.fillStyle = hsl(230, 24, 4, 0.8);
  context.fillRect(0, 0, WIDTH, tile);
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, hsl(228, 40, 3), 256, 3), { x: 26, y: 34 }, 0.5);
  context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.4), tile };
}

/** A dim light: pale and warm through the paper, with a cold gray from the other side. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#ffe6cf", strength: 1.75, from: [-0.6, 0.8, 1] },
    { color: "#b9c6dc", strength: 0.75, from: [1, -0.3, -0.35] },
  ],
  around: { color: "#dcd6d0", strength: 0.8 },
};

/** The form "paper": the nest of the wasps. */
export const PAPER_ART: SceneArt = {
  ground: { paint: paintSkin, speed: PICNIC_FORM_SPEED },
  plants: { paint: paintTears, speed: PICNIC_FORM_SPEED },
  workers: workersOf,
  fliers: null,
  near: paintNear,
  blur: (random) => paintShafts(random, { count: 5, hue: 30, saturation: 16, strength: 0.07 }),
  haze: new Color(0.034, 0.031, 0.034),
  lights: LIGHTS,
  dust: 0.22,
};
