import { Color } from "three";
import { CELLAR_SPEED, fillEach, paintAir, putOn, shade, type Random } from "./cellar-form-kit.ts";
import {
  coalAt,
  paintCoal,
  paintPlank,
  paintShovel,
  paintSieve,
  paintWheelbarrow,
  type Coal,
} from "./cellar-coal-things.ts";
import { FORM_TILE, thingsSheet } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  fill,
  FULL,
  soften,
  softGround,
  stroke,
  traceBlob,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import { between, blob, hsl, wrapShifts, type Point } from "./paint-shapes.ts";
import { paintNearby } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { patternOf, type Pattern } from "./water-patterns.ts";

/**
 * The painter of the form "coal" of the cellar: the black store of the coal, seen from above. The coal lies in heaps at both
 * sides, each piece with its sharp faces. Between them goes a trodden path of dark earth with old planks and the rut of the
 * wheelbarrow. It is the coldest and the darkest floor. Its faces glitter as the light moves.
 */

const TURN = FULL / FORM_TILE;

/** The middle of the path at this place down the tile, and half its width. Both repeat with the tile. */
const pathAt = (y: number) =>
  WIDTH / 2 + 120 * Math.sin(y * TURN) + 46 * Math.sin(2 * y * TURN + 1.3);
const halfAt = (y: number) =>
  455 + 46 * Math.sin(3 * y * TURN + 0.6) + 24 * Math.sin(7 * y * TURN + 2);

/** How far a place is in the heap: 0 at its foot, positive in it (field units), negative on the path. */
const heapAt = ({ x, y }: Point) => Math.abs(x - pathAt(y)) - halfAt(y);

/** The far layer: the trodden earth, light in the middle and black with dust at the heaps, with its rut and its steps. */
function paintFloor(random: Random): Painting {
  const sheet = createSheet(1024, 2048, FORM_TILE);
  const { context, tile } = sheet;
  context.fillStyle = hsl(220, 11, 25);
  context.fillRect(0, 0, WIDTH, tile);
  const soft = createSheet(128, 256, tile);
  for (let patch = 0; patch < 190; patch++) {
    const y = random() * tile;
    const off = between(random, -1, 1);
    const place = { x: pathAt(y) + off * halfAt(y) * 1.15, y };
    const middle = 1 - Math.abs(off);
    const size = between(random, 60, 190);
    const color = middle > 0.4 ? hsl(210, 13, 58, 0.2) : hsl(226, 26, 8, 0.17);
    const shape = blob(random, place, size, 0.3, 9, between(random, 0.5, 0.9), random() * 3);
    fill(soft.context, color, () => {
      for (const shift of wrapShifts(y, size * 1.4, tile)) traceBlob(soft.context, shape, shift);
    });
  }
  context.drawImage(soften(soft, 2.6), 0, 0, WIDTH, tile);
  paintClods(sheet, random);
  paintGrit(sheet, random);
  context.drawImage(soften(paintRut(random, tile), 0.9), 0, 0, WIDTH, tile);
  return { canvas: softGround(sheet, 0.5, hsl(222, 14, 22)), tile };
}

/** The grit of the path: small stones, crumbs of coal and pits, and pieces of the earth that dried and broke. */
function paintGrit(sheet: Sheet, random: Random): void {
  const { context, tile } = sheet;
  const grit = (count: number, sizes: [number, number]) =>
    Array.from({ length: count }, () => {
      const size = sizes[0] + (sizes[1] - sizes[0]) * random() ** 2.5;
      const center = { x: random() * WIDTH, y: random() * tile };
      return { center, shape: blob(random, center, size, 0.3, 6, between(random, 0.6, 1)) };
    });
  for (const [color, light, count, sizes] of [
    [hsl(218, 13, 30), hsl(212, 14, 48, 0.8), 520, [3, 13]],
    [hsl(212, 10, 38), hsl(208, 14, 58, 0.7), 300, [2.5, 9]],
    [hsl(228, 24, 7), hsl(212, 20, 34, 0.8), 900, [2.5, 11]],
  ] as const) {
    const stones = grit(count, [sizes[0], sizes[1]]);
    for (const [paint, by, part] of [
      [shade(0.5), 2.4, 1.05],
      [color, 0, 1],
      [light, -1.4, 0.42],
    ] as const) {
      fillEach(context, paint, stones, ({ center, shape }) => {
        for (const shift of wrapShifts(center.y, 20, tile)) {
          traceBlob(
            context,
            shape.map(({ x, y }) => ({
              x: center.x + (x - center.x) * part + by,
              y: center.y + (y - center.y) * part + by,
            })),
            shift,
          );
        }
      });
    }
  }
}

/** The earth of the path: flat clods that dried and broke, each with a light edge and a dark gap around it. */
function paintClods({ context, tile }: Sheet, random: Random): void {
  const clods = Array.from({ length: 1500 }, () => {
    const center = { x: random() * WIDTH, y: random() * tile };
    const size = between(random, 12, 40);
    return {
      center,
      shape: blob(random, center, size, 0.32, 7, between(random, 0.55, 0.95), random() * 3),
    };
  });
  for (const [color, by, from] of [
    [hsl(226, 28, 5, 0.34), 3, 0],
    [hsl(214, 12, 35, 0.5), 0, 0],
    [hsl(210, 12, 47, 0.34), -2.4, 0.55],
    [hsl(224, 16, 18, 0.3), 2, 0.75],
  ] as const) {
    const some = clods.slice(Math.floor(clods.length * from));
    fillEach(context, color, some, ({ center, shape }) => {
      for (const shift of wrapShifts(center.y, 50, tile)) {
        traceBlob(
          context,
          shape.map(({ x, y }) => ({ x: x + by, y: y + by })),
          shift,
        );
      }
    });
  }
}

/** The rut of the wheelbarrow down the path, pressed in here and faint there, and the prints of two boots next to it. */
function paintRut(random: Random, tile: number): Sheet {
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  // The rut is many short dents across the way of the wheel.
  const dents = Array.from({ length: 330 }, (_, step) => {
    const y = ((step + between(random, -0.2, 0.2)) * tile) / 330;
    const turn = 2 * y * TURN;
    const deep = 0.5 + 0.3 * Math.sin(5 * y * TURN + 1) + 0.25 * Math.sin(11 * y * TURN);
    const x = pathAt(y) + 86 * Math.sin(turn + 0.4) + between(random, -2, 2);
    return { x, y, deep, wide: between(random, 13, 19) };
  });
  for (const { x, y, deep, wide } of dents) {
    if (deep < 0.12) continue;
    for (const shift of wrapShifts(y, 20, tile)) {
      fill(context, hsl(210, 14, 60, 0.2 * deep), () => {
        traceOval(context, { x: x - 2, y: y - 4 }, wide + 4, 5, 0, shift);
      });
      fill(context, hsl(226, 28, 4, 0.62 * deep), () => {
        traceOval(context, { x, y }, wide, 5.4, 0, shift);
      });
    }
  }
  for (let step = 0; step < 34; step++) {
    const y = ((step + between(random, -0.1, 0.1)) * tile) / 34;
    const side = step % 2 === 0 ? -1 : 1;
    const x = pathAt(y) - 150 + 40 * Math.sin(3 * y * TURN) + side * 34;
    paintBootPrint(context, { x, y }, side, between(random, 0.24, 0.5), tile);
  }
  return sheet;
}

/** The print of a boot that walks down the path: the broad sole with its ribs, and the heel. */
function paintBootPrint(
  context: CanvasRenderingContext2D,
  { x, y }: Point,
  side: number,
  alpha: number,
  tile: number,
): void {
  for (const shift of wrapShifts(y, 60, tile)) {
    fill(context, hsl(226, 28, 4, alpha), () => {
      traceOval(context, { x: x + side * 3, y: y + 20 }, 18, 27, -side * 0.12, shift);
      traceOval(context, { x, y: y - 26 }, 14, 14, 0, shift);
    });
    stroke(context, hsl(212, 13, 48, alpha * 0.8), 3, () => {
      for (let rib = 0; rib < 4; rib++) {
        context.moveTo(x - 11 + side * 3, y + 6 + rib * 10 + shift);
        context.lineTo(x + 11 + side * 3, y + 6 + rib * 10 + shift);
      }
    });
  }
}

/** The middle layer: the heaps of coal from their feet to the walls, and the tools. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { context, tile } = sheet;
  // Under the pieces, the heap is nearly black, with a soft foot.
  for (const [grow, alpha] of [
    ...Array.from({ length: 12 }, (_, step) => [60 - step * 5.5, 0.07] as const),
    [-12, 0.9] as const,
  ]) {
    for (const side of [-1, 1]) {
      const foot = Array.from({ length: 101 }, (_, step) => {
        const y = (step / 100) * tile;
        return { x: pathAt(y) + side * (halfAt(y) - grow), y };
      });
      const wall = side < 0 ? -10 : WIDTH + 10;
      fill(context, hsl(228, 34, 3, alpha), () => {
        traceLine(context, [...foot, { x: wall, y: tile }, { x: wall, y: 0 }], 0, true);
      });
    }
  }
  // Four coats of coal. The last ones are larger, and they lie only high in the heap.
  for (const [cell, least, size] of [
    [34, -10, 24],
    [40, 4, 32],
    [56, 34, 44],
    [84, 78, 66],
  ] as const) {
    const pieces = heapOf(random, cell, least, size);
    for (const shift of [0, tile, -tile]) {
      const near = pieces.filter(({ top }) => top.y + shift > -90 && top.y + shift < tile + 90);
      paintCoal(context, near, shift);
    }
  }
  // Single pieces that rolled on the path.
  const loose = Array.from({ length: 74 }, () => {
    const y = random() * tile;
    const side = random() < 0.5 ? -1 : 1;
    const x = pathAt(y) + side * (halfAt(y) - 20 - 330 * random() ** 2.4);
    return coalAt(random, { x, y }, 7 + 20 * random() ** 2);
  });
  for (const shift of [0, tile, -tile]) paintCoal(context, loose, shift);
  paintTools(sheet, random);
  return { canvas: sheet.canvas, tile };
}

/** The pieces of one coat: one in each cell of a grid, if the cell is at least `least` in the heap. */
function heapOf(random: Random, cell: number, least: number, size: number): Coal[] {
  const rows = Math.round(FORM_TILE / cell);
  const pieces: Coal[] = [];
  for (let row = 0; row < rows; row++) {
    for (let x = -cell / 2; x < WIDTH + cell; x += cell) {
      const center = {
        x: x + between(random, -0.4, 0.4) * cell,
        y: (row + between(random, 0.1, 0.9)) * (FORM_TILE / rows),
      };
      const deep = heapAt(center) - between(random, 0, 34);
      if (deep < least) continue;
      pieces.push(coalAt(random, center, size * between(random, 0.62, 1.12)));
    }
  }
  return pieces;
}

function paintTools(sheet: Sheet, random: Random): void {
  const put = putOn(sheet, random);
  for (const [y, off, turn, long] of [
    [330, 40, 0.1, 420],
    [424, 10, -0.06, 440],
    [520, 44, 0.04, 400],
    [1730, -60, -0.12, 430],
    [1828, -30, 0.07, 450],
    [2700, 210, 1.35, 400],
  ] as const) {
    put({ x: pathAt(y) + off, y }, turn, 250, (context, own) => {
      paintPlank(context, own, long, between(own, 66, 80));
    });
  }
  put({ x: pathAt(1120) + 330, y: 1120 }, 2.25, 320, (context, own) => {
    paintWheelbarrow(context, own);
  });
  for (const [y, side, turn] of [
    [820, -350, 2.5],
    [2330, 350, 0.75],
  ] as const) {
    put({ x: pathAt(y) + side, y }, turn, 320, (context, own) => {
      paintShovel(context, own);
    });
  }
  put({ x: pathAt(2080) - 330, y: 2080 }, 0.3, 190, (context, own) => {
    paintSieve(context, own, 124);
  });
}

/** The near layer: the large lumps at the walls and the black timber that holds the vault, out of focus. */
function paintNear(random: Random): Painting {
  return paintNearby(3200, { shade: shade(1), by: { x: 28, y: 44 }, alpha: 0.5 }, (sheet) => {
    for (const [right, y] of [
      [false, 520],
      [true, 1320],
      [false, 2080],
      [true, 2900],
    ] as const) {
      const x = right ? WIDTH + 6 : -6;
      const pieces = Array.from({ length: 9 }, () =>
        coalAt(
          random,
          { x: x + between(random, -62, 62), y: y + between(random, -190, 190) },
          between(random, 52, 92),
        ),
      );
      for (const shift of wrapShifts(y, 300, sheet.tile)) paintCoal(sheet.context, pieces, shift);
    }
  });
}

/** Many fine points of different strength: the faces of the coal that just look to the light. */
function glitterPattern(random: Random): Pattern {
  const size = 256;
  const points = new Map(
    Array.from({ length: 1500 }, () => [
      Math.floor(random() * size) * size + Math.floor(random() * size),
      between(random, 0.35, 1),
    ]),
  );
  const at = (column: number, row: number) =>
    points.get(((row + size) % size) * size + ((column + size) % size)) ?? 0;
  return patternOf(size, size, (u, v) => {
    const [column, row] = [Math.round(u * size), Math.round(v * size)];
    const around =
      at(column - 1, row) + at(column + 1, row) + at(column, row - 1) + at(column, row + 1);
    return at(column, row) + 0.55 * around;
  });
}

/** The coldest light of the cellar: pale blue from above, with hardly any light from the sides. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#dce8ff", strength: 2.15, from: [-0.6, 0.8, 1] },
    { color: "#7f9ccc", strength: 0.5, from: [0.6, -0.5, 0.6] },
  ],
  around: { color: "#c9d4e6", strength: 0.75 },
};

/** The form "coal": the black heaps and the path between them. */
export const COAL_ART: SceneArt = {
  ground: { paint: paintFloor, speed: CELLAR_SPEED },
  plants: { paint: paintThings, speed: CELLAR_SPEED },
  workers: null,
  fliers: null,
  near: paintNear,
  blur: (random) =>
    paintAir(
      random,
      { count: 3, hue: 212, saturation: 26, strength: 0.045, lightness: 60 },
      { count: 2, reach: [170, 240], alpha: 0.08, hue: 214 },
    ),
  haze: new Color(0.014, 0.02, 0.034),
  lights: LIGHTS,
  // Coal dust.
  dust: 0.2,
  water: {
    films: [
      {
        ...{ pattern: glitterPattern, join: "both", size: { x: 1060, y: 1060 } },
        ...{
          drifts: [
            { x: 0, y: 0 },
            { x: 1.6, y: 2.2 },
          ],
          flow: 1,
        },
        ...{ color: "#cfe2ff", strength: 0.6, from: 0.22, to: 0.85 },
        ...{ mode: "light", over: "plants" },
      },
    ],
  },
};
