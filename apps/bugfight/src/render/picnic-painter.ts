import { Color } from "three";
import { DAY_LIGHTS } from "./lights.ts";
import {
  createSheet,
  drawMoved,
  drawTurned,
  fill,
  fillStrokes,
  FULL,
  glow,
  paintBlurLeaves,
  shadeOf,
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
  type Stroke,
} from "./paint-canvas.ts";
import {
  between,
  blade,
  blob,
  hsl,
  pick,
  toneColor,
  wrapShifts,
  type Point,
} from "./paint-shapes.ts";
import {
  BLANKET_TONES,
  blanketEdge,
  CHECK,
  CHECK_PERIOD,
  checkStripes,
  crumbsAround,
  FOOD_TONES,
  foldLight,
  grapeBunch,
  LAWN_TONES,
  type Dot,
} from "./picnic-shapes.ts";
import { DAY_DUST, type SceneArt } from "./scene-art.ts";

/**
 * The painter of the picnic: the camera looks down on a long picnic blanket on a lawn. The blanket has blue and cream
 * checks, soft folds, a dark hem and a fringe. On it, at its two long edges, are the things of a picnic: plates with
 * bread, cake and grapes, a knocked-over cup with its puddle, napkins, apples, a fork and a knife, and crumbs. Near the
 * camera are the basket, bottles and blades of grass. It paints each layer one time into a 2D canvas, with the
 * brushes of `paint-canvas.ts`.
 * The blanket is calm and darker than the figures in the middle. Nothing is pink (the enemy shots) and nothing is
 * golden (the pollen).
 */

/** The color of all shade: a very dark green. */
const SHADE = hsl(130, 30, 4);
/** The ground and the things on it repeat after this length. */
const TILE = 1600;
/** The speed of the blanket and of the things on it, in field units per second. */
const FLOOR_SPEED = 30;
/** The phases of the waves of the left and of the right edge of the blanket. */
const EDGE_PHASE = { left: 0.4, right: 2.2 };
/** The width of the dark hem along each edge of the blanket. */
const HEM = 24;

/** The two edges of the blanket as lines from above the tile to below it, so that the tile has no gap at its seam. */
function blanketEdges(): { left: Point[]; right: Point[] } {
  const ys = Array.from({ length: Math.round(TILE / 16) + 5 }, (_, index) => index * 16 - 32);
  return {
    left: ys.map((y) => ({ x: blanketEdge(y, false, TILE, EDGE_PHASE.left), y })),
    right: ys.map((y) => ({ x: blanketEdge(y, true, TILE, EDGE_PHASE.right), y })),
  };
}

/** Adds the outline of the blanket to the path: down along the left edge, up along the right edge. */
function traceBlanket(context: CanvasRenderingContext2D): void {
  const { left, right } = blanketEdges();
  traceLine(context, [...left, ...right.toReversed()], 0, true);
}

/** Short strokes of grass in a band at the left and at the right edge of the field, outside of the blanket. */
function grassStrokes(random: () => number, count: number): Stroke[] {
  return Array.from({ length: count }, () => {
    const right = random() < 0.5;
    const out = between(random, -20, 260);
    return {
      center: { x: right ? WIDTH - out : out, y: random() * TILE },
      length: between(random, 10, 22),
      width: between(random, 2, 3.5),
      angle: -Math.PI / 2 + between(random, -0.6, 0.6),
    };
  });
}

/**
 * The far layer: the lawn at the two sides and the blanket over it. The blanket has blue stripes across and along it
 * on a dull cream, so that the stripes cross in dark squares, a fine weave, long soft folds, a dark hem with a light
 * seam, and a short fringe that lies on the grass.
 */
function paintGround(random: () => number): Painting {
  const sheet = createSheet(1024, 1024, TILE);
  const { context } = sheet;
  const lawn = pick(random, LAWN_TONES, { hue: 104, saturation: 34, lightness: 20 });
  context.fillStyle = toneColor(lawn, 0);
  context.fillRect(0, 0, WIDTH, TILE);
  LAWN_TONES.forEach((tone, index) => {
    fillStrokes(sheet, grassStrokes(random, 700), toneColor(tone, index * 2 - 2, 0.9));
  });

  // The blanket. The clip keeps the checks, the weave and the folds on the cloth.
  const { cream, blue, hem } = BLANKET_TONES;
  context.save();
  context.beginPath();
  traceBlanket(context);
  context.clip();
  context.fillStyle = toneColor(cream, 0);
  context.fillRect(0, 0, WIDTH, TILE);
  context.fillStyle = toneColor(blue, 0, 0.45);
  // The stripes along the blanket, from its middle out.
  for (let x = WIDTH / 2 - CHECK / 2; x > -CHECK; x -= CHECK_PERIOD) {
    context.fillRect(x, 0, CHECK, TILE);
    context.fillRect(WIDTH - x - CHECK, 0, CHECK, TILE);
  }
  // The stripes across it. Where two stripes cross, the blue is darker.
  for (const top of checkStripes(TILE)) context.fillRect(0, top, WIDTH, CHECK);
  // The weave: fine light and dark threads.
  const threads = (size: number): Stroke[] =>
    Array.from({ length: 2600 }, () => ({
      center: { x: between(random, 150, WIDTH - 150), y: random() * TILE },
      length: between(random, size, size * 2),
      width: between(random, 1, 1.8),
      angle: random() < 0.5 ? 0 : Math.PI / 2,
    }));
  fillStrokes(sheet, threads(5), hsl(40, 20, 70, 0.08));
  fillStrokes(sheet, threads(4), hsl(220, 40, 6, 0.12));
  // The folds: soft bands of light and shade across the blanket.
  const step = 8;
  for (let y = 0; y < TILE; y += step) {
    const light = foldLight(y + step / 2, TILE, 1.3);
    context.fillStyle = light > 0 ? hsl(44, 40, 82, 0.07 * light) : hsl(222, 40, 5, -0.16 * light);
    context.fillRect(0, y, WIDTH, step);
  }
  context.restore();

  // The hem and its light seam, along each edge.
  const { left, right } = blanketEdges();
  for (const { edge, side } of [
    { edge: left, side: 1 },
    { edge: right, side: -1 },
  ]) {
    stroke(context, toneColor(hem, 0), HEM, () => {
      traceLine(
        context,
        edge.map((point) => ({ x: point.x + (side * HEM) / 2, y: point.y })),
        0,
      );
    });
    stroke(context, toneColor(cream, 6, 0.45), 1.6, () => {
      traceLine(
        context,
        edge.map((point) => ({ x: point.x + side * (HEM - 6), y: point.y })),
        0,
      );
    });
    // The fringe: short threads that lie out on the grass, and a thin shade of the cloth on the lawn.
    stroke(context, hsl(130, 30, 5, 0.45), 4, () => {
      traceLine(
        context,
        edge.map((point) => ({ x: point.x - side * 3, y: point.y + 3 })),
        0,
      );
    });
    stroke(context, toneColor(cream, -4, 0.75), 1.4, () => {
      for (const point of edge) {
        for (let thread = 0; thread < 3; thread++) {
          const y = point.y + thread * 5;
          const length = between(random, 7, 13);
          context.moveTo(point.x, y);
          context.lineTo(point.x - side * length, y + between(random, -2, 2));
        }
      }
    });
  }
  return { canvas: softGround(sheet, 0.6, toneColor(lawn, 0)), tile: TILE };
}

/** Paints a round plate from above: white gray, lighter at its top left, with a rim and a flat middle. */
function paintPlate(context: CanvasRenderingContext2D, radius: number): void {
  const { plate } = FOOD_TONES;
  fill(
    context,
    glow(context, { x: -radius * 0.35, y: -radius * 0.35 }, 0, radius * 1.7, [
      toneColor(plate, 6),
      toneColor(plate, 0),
      toneColor(plate, -10),
    ]),
    () => {
      traceOval(context, { x: 0, y: 0 }, radius, radius, 0, 0);
    },
  );
  stroke(context, toneColor(plate, -16, 0.5), 2, () => {
    traceOval(context, { x: 0, y: 0 }, radius * 0.72, radius * 0.72, 0, 0);
  });
  stroke(context, toneColor(plate, -30, 0.7), 1.6, () => {
    traceOval(context, { x: 0, y: 0 }, radius, radius, 0, 0);
  });
}

/** Paints a sandwich from above: a triangle of bread with its crust, and lettuce and cheese at its long edge. */
function paintSandwich(
  context: CanvasRenderingContext2D,
  random: () => number,
  size: number,
): void {
  const { bread, crust, lettuce, cheese } = FOOD_TONES;
  const corners = [
    { x: -size, y: size * 0.7 },
    { x: size, y: size * 0.7 },
    { x: between(random, -0.2, 0.2) * size, y: -size * 0.9 },
  ];
  // The lettuce and the cheese show at the long edge, under the bread.
  fill(context, toneColor(lettuce, 0), () => {
    traceBlob(context, blob(random, { x: 0, y: size * 0.72 }, size * 1.05, 0.25, 14, 0.18), 0);
  });
  fill(context, toneColor(cheese, 0), () => {
    traceLine(
      context,
      [
        { x: size * 0.25, y: size * 0.62 },
        { x: size * 0.95, y: size * 0.62 },
        { x: size * 0.7, y: size * 0.88 },
      ],
      0,
      true,
    );
  });
  fill(context, toneColor(crust, 0), () => {
    traceLine(context, corners, 0, true);
  });
  fill(context, toneColor(bread, 0), () => {
    traceLine(
      context,
      corners.map((corner) => ({ x: corner.x * 0.82, y: corner.y * 0.82 + size * 0.05 })),
      0,
      true,
    );
  });
  // The holes of the bread.
  fill(context, toneColor(bread, -9, 0.6), () => {
    for (let hole = 0; hole < 9; hole++) {
      const place = { x: between(random, -0.5, 0.5) * size, y: between(random, -0.2, 0.5) * size };
      traceOval(context, place, between(random, 1, 2.2), between(random, 0.8, 1.6), random(), 0);
    }
  });
}

/** Paints a slice of chocolate cake from above: a dark wedge with a pale layer of cream along its round end. */
function paintCake(context: CanvasRenderingContext2D, size: number): void {
  const { chocolate, cream } = FOOD_TONES;
  // The tip of the slice points to the left, its round end is at the right.
  const tip = -size;
  const wedge = (scale: number) => {
    context.moveTo(tip * scale, 0);
    context.arc(tip * scale, 0, size * 1.9 * scale, -0.45, 0.45);
    context.closePath();
  };
  fill(context, toneColor(chocolate, 6), () => {
    wedge(1);
  });
  fill(context, toneColor(cream, 0), () => {
    context.moveTo(tip + size * 1.6 * Math.cos(-0.43), size * 1.6 * Math.sin(-0.43));
    context.arc(tip, 0, size * 1.9, -0.43, 0.43);
    context.arc(tip, 0, size * 1.6, 0.43, -0.43, true);
    context.closePath();
  });
  fill(context, toneColor(chocolate, 0), () => {
    wedge(0.82);
  });
  // Crumbs of the cake.
  fill(context, toneColor(chocolate, 4), () => {
    traceOval(context, { x: size * 1.1, y: size * 0.5 }, 2.5, 2, 0, 0);
    traceOval(context, { x: size * 0.9, y: -size * 0.6 }, 2, 1.6, 0, 0);
  });
}

/** Paints a bunch of grapes from above: dull dark violet grapes with a soft bloom, and a thin stem. */
function paintGrapes(context: CanvasRenderingContext2D, random: () => number, count: number): void {
  const { grape, crust } = FOOD_TONES;
  stroke(context, toneColor(crust, -6), 2.4, () => {
    // The stem is at the wide end of the bunch.
    context.moveTo(40, 0);
    context.quadraticCurveTo(48, -6, 56, -2);
  });
  for (const one of grapeBunch(random, { x: 0, y: 0 }, Math.PI, count)) {
    fill(
      context,
      glow(
        context,
        { x: one.center.x - one.radius * 0.35, y: one.center.y - one.radius * 0.35 },
        0,
        one.radius * 1.6,
        [toneColor(grape, 14), toneColor(grape, 0), toneColor(grape, -10)],
      ),
      () => {
        traceOval(context, one.center, one.radius, one.radius, 0, 0);
      },
    );
  }
}

/** Paints a paper cup that lies on its side, and the puddle of juice that ran out of it in front of its opening. */
function paintCup(context: CanvasRenderingContext2D, random: () => number): void {
  const { cup, juice } = FOOD_TONES;
  // The puddle: flat, thin and dull, with a light edge where the sun shines on it.
  const puddle = blob(random, { x: 66, y: 4 }, 46, 0.3, 11, 0.7, between(random, -0.3, 0.3));
  fill(context, toneColor(juice, 0, 0.55), () => {
    traceBlob(context, puddle, 0);
  });
  stroke(context, toneColor(juice, 18, 0.3), 2, () => {
    traceBlob(context, puddle, 0);
  });
  // The cup from the side: wider at its opening than at its bottom.
  fill(
    context,
    glow(context, { x: 0, y: -10 }, 0, 50, [toneColor(cup, 8), toneColor(cup, -4)]),
    () => {
      traceLine(
        context,
        [
          { x: -34, y: -13 },
          { x: 24, y: -20 },
          { x: 24, y: 20 },
          { x: -34, y: 13 },
        ],
        0,
        true,
      );
    },
  );
  fill(context, toneColor(cup, -22), () => {
    traceOval(context, { x: 24, y: 0 }, 7, 20, 0, 0);
  });
  stroke(context, toneColor(cup, 14), 2.2, () => {
    traceOval(context, { x: 24, y: 0 }, 7, 20, 0, 0);
  });
  stroke(context, hsl(210, 30, 40, 0.5), 3, () => {
    context.moveTo(-22, -12);
    context.lineTo(12, -16);
  });
}

/** Paints a folded napkin: a soft square, its fold lines, and a crumpled corner. */
function paintNapkin(context: CanvasRenderingContext2D, random: () => number): void {
  const { napkin } = FOOD_TONES;
  const size = between(random, 34, 42);
  const outline = blob(random, { x: 0, y: 0 }, size * 1.3, 0.08, 4, 1, Math.PI / 4);
  fill(context, toneColor(napkin, 0), () => {
    traceBlob(context, outline, 0);
  });
  stroke(context, toneColor(napkin, -14, 0.6), 1.4, () => {
    context.moveTo(-size * 0.9, 0);
    context.lineTo(size * 0.9, 0);
    context.moveTo(0, -size * 0.9);
    context.lineTo(0, size * 0.9);
  });
  fill(context, toneColor(napkin, -10, 0.5), () => {
    traceLine(
      context,
      [
        { x: size * 0.35, y: size * 0.35 },
        { x: size * 0.85, y: size * 0.4 },
        { x: size * 0.4, y: size * 0.85 },
      ],
      0,
      true,
    );
  });
}

/** Paints a green apple from above, with its stem and a leaf, and an eaten core beside it. */
function paintApples(context: CanvasRenderingContext2D, random: () => number): void {
  const { apple, crust, cheese, lettuce } = FOOD_TONES;
  const radius = between(random, 22, 26);
  fill(
    context,
    glow(context, { x: -radius * 0.35, y: -radius * 0.35 }, 0, radius * 1.6, [
      toneColor(apple, 14),
      toneColor(apple, 0),
      toneColor(apple, -12),
    ]),
    () => {
      traceBlob(context, blob(random, { x: 0, y: 0 }, radius, 0.06, 9, 0.95), 0);
    },
  );
  stroke(context, toneColor(crust, -8), 2.6, () => {
    context.moveTo(0, 0);
    context.lineTo(4, -6);
  });
  fill(context, toneColor(lettuce, -6), () => {
    traceBlob(context, blob(random, { x: 11, y: -8 }, 7, 0.1, 6, 0.45, -0.6), 0);
  });
  // The core: eaten from two sides, pale inside.
  const core = { x: 50, y: 18 };
  fill(context, toneColor(cheese, 4, 0.95), () => {
    traceOval(context, core, 7, 14, 0.4, 0);
  });
  fill(context, toneColor(apple, -6), () => {
    traceOval(context, { x: core.x - 4, y: core.y - 13 }, 7, 4, 0.4, 0);
    traceOval(context, { x: core.x + 4, y: core.y + 13 }, 7, 4, 0.4, 0);
  });
}

/** Paints a fork and a knife side by side, from above. */
function paintCutlery(context: CanvasRenderingContext2D): void {
  const { metal } = FOOD_TONES;
  // The knife: a handle and a long blade.
  fill(context, toneColor(metal, -14), () => {
    traceOval(context, { x: -34, y: -10 }, 26, 4.5, 0, 0);
  });
  fill(context, toneColor(metal, 4), () => {
    traceLine(
      context,
      [
        { x: -8, y: -13 },
        { x: 48, y: -12 },
        { x: 52, y: -9 },
        { x: -8, y: -7 },
      ],
      0,
      true,
    );
  });
  // The fork: a handle and four tines.
  fill(context, toneColor(metal, -14), () => {
    traceOval(context, { x: -34, y: 10 }, 26, 4.5, 0, 0);
  });
  stroke(context, toneColor(metal, 4), 2.2, () => {
    context.moveTo(-8, 10);
    context.lineTo(20, 10);
    for (let tine = 0; tine < 4; tine++) {
      context.moveTo(20, 6 + tine * 2.7);
      context.lineTo(42, 6 + tine * 2.7);
    }
  });
}

/** The kinds of things on the blanket, in the order in which they lie along an edge. */
type Thing = "sandwich" | "cake" | "grapes" | "cup" | "napkin" | "apples" | "cutlery";
const THINGS: Thing[] = ["sandwich", "grapes", "cup", "cake", "napkin", "apples", "cutlery"];

/** Paints one thing on the blanket, in its own units: its middle is at (0, 0). */
function paintThing(context: CanvasRenderingContext2D, random: () => number, kind: Thing): void {
  switch (kind) {
    case "sandwich":
      paintPlate(context, 64);
      paintSandwich(context, random, 46);
      return;
    case "cake":
      paintPlate(context, 58);
      paintCake(context, 34);
      return;
    case "grapes":
      paintPlate(context, 62);
      paintGrapes(context, random, 14);
      return;
    case "cup":
      paintCup(context, random);
      return;
    case "napkin":
      paintNapkin(context, random);
      return;
    case "apples":
      paintApples(context, random);
      return;
    case "cutlery":
      paintCutlery(context);
      return;
  }
}

/**
 * The middle layer: the things of the picnic along the two long edges of the blanket, and crumbs, more of them at
 * the edges. It is the sharp layer. The middle of the blanket stays calm for the fight. Each thing casts a short shade
 * that touches it: the things lie on the blanket.
 */
function paintThings(random: () => number): Painting {
  const sheet = createSheet(2048, 2048, TILE);
  const crumbs: Dot[] = [];
  for (const right of [false, true]) {
    let y = random() * 140;
    let index = Math.floor(random() * THINGS.length);
    while (y < TILE - 90) {
      const kind = THINGS[index % THINGS.length] ?? "napkin";
      index += 1;
      const inside = between(random, 330, 420);
      const center = { x: right ? WIDTH - inside : inside, y: y + 80 };
      drawTurned(sheet, random, center, random() * FULL, 110, (context, own) => {
        paintThing(context, own, kind);
      });
      // The bread and the cake leave crumbs around their plates.
      if (kind === "sandwich" || kind === "cake")
        crumbs.push(...crumbsAround(random, center, 66, 120, 9));
      y += between(random, 230, 320);
    }
  }
  // Some crumbs fell farther, a few even into the middle of the blanket.
  for (let index = 0; index < 90; index++) {
    const inside = random() < 0.75 ? between(random, 300, 520) : between(random, 520, WIDTH / 2);
    crumbs.push({
      center: { x: random() < 0.5 ? inside : WIDTH - inside, y: random() * TILE },
      radius: between(random, 1.5, 3.6),
    });
  }
  const { context, tile } = sheet;
  fill(context, toneColor(FOOD_TONES.crumb, 0, 0.9), () => {
    for (const one of crumbs) {
      const y = (one.center.y + tile) % tile;
      for (const shift of wrapShifts(y, one.radius, tile)) {
        traceOval(context, { x: one.center.x, y }, one.radius, one.radius * 0.8, random(), shift);
      }
    }
  });
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, SHADE, 512, 1.5), { x: 4, y: 5 }, 0.55);
  context.globalCompositeOperation = "source-over";
  return { canvas: sheet.canvas, tile };
}

/**
 * Paints the picnic basket from above, at an edge: a box of wicker with two lids that open in the middle, and its
 * handle over them. It is high and near to the camera.
 */
function paintBasket(context: CanvasRenderingContext2D, random: () => number): void {
  const { wicker, crust } = FOOD_TONES;
  const long = 300;
  const wide = 200;
  context.fillStyle = toneColor(wicker, -14);
  context.fillRect(-long / 2, -wide / 2, long, wide);
  // The weave: rows of small strands that go over and under.
  for (let row = 0; row < 12; row++) {
    for (let column = 0; column < 20; column++) {
      const center = {
        x: -long / 2 + (column + 0.5) * (long / 20),
        y: -wide / 2 + (row + 0.5) * (wide / 12),
      };
      const across = (row + column) % 2 === 0;
      fill(context, toneColor(wicker, between(random, -3, 3)), () => {
        traceOval(context, center, across ? 6.5 : 3.5, across ? 3.5 : 6.5, 0, 0);
      });
    }
  }
  // The gap between the two lids, and the frame.
  stroke(context, toneColor(wicker, -22), 4, () => {
    context.moveTo(0, -wide / 2);
    context.lineTo(0, wide / 2);
  });
  stroke(context, toneColor(wicker, -24), 8, () => {
    context.rect(-long / 2, -wide / 2, long, wide);
  });
  // The handle: a thick bent bar over the lids.
  stroke(context, toneColor(crust, -2), 16, () => {
    context.moveTo(-long * 0.32, -wide * 0.2);
    context.quadraticCurveTo(0, -wide * 0.6, long * 0.32, -wide * 0.2);
  });
  stroke(context, toneColor(crust, 12, 0.6), 4, () => {
    context.moveTo(-long * 0.3, -wide * 0.24);
    context.quadraticCurveTo(0, -wide * 0.62, long * 0.3, -wide * 0.24);
  });
}

/** Paints a bottle that stands, from above: the round shoulder of dark green glass, its neck and its cap. */
function paintBottle(context: CanvasRenderingContext2D): void {
  fill(
    context,
    glow(context, { x: -12, y: -12 }, 0, 60, [hsl(150, 30, 30), hsl(150, 34, 16), hsl(150, 40, 9)]),
    () => {
      traceOval(context, { x: 0, y: 0 }, 38, 38, 0, 0);
    },
  );
  fill(context, hsl(150, 30, 22), () => {
    traceOval(context, { x: 0, y: 0 }, 15, 15, 0, 0);
  });
  fill(context, hsl(210, 8, 46), () => {
    traceOval(context, { x: 0, y: 0 }, 11, 11, 0, 0);
  });
  stroke(context, hsl(150, 30, 60, 0.35), 3, () => {
    context.arc(0, 0, 28, -2.6, -1.6);
  });
}

/** Blades of grass at the left and the right edge of the field: long, dark and a little out of focus. */
function paintGrass(sheet: Sheet, random: () => number, count: number): void {
  const { context, tile } = sheet;
  for (let index = 0; index < count; index++) {
    const right = random() < 0.5;
    const base = { x: right ? WIDTH + 20 : -20, y: random() * tile };
    const length = between(random, 120, 220);
    const angle = (right ? Math.PI : 0) + between(random, -0.5, 0.5);
    const shape = blade(base, angle, length, 9, 7, between(random, -30, 30));
    fill(context, hsl(between(random, 100, 130), 34, between(random, 9, 15)), () => {
      for (const shift of wrapShifts(base.y, length, tile)) traceBlade(context, shape, shift);
    });
  }
}

/**
 * The near layer: the basket and the bottles, which are high and near to the camera, at the two edges, and long
 * blades of grass at the edges of the field. They are dark and a little out of focus.
 */
function paintNear(random: () => number): Painting {
  const tile = 3200;
  const sheet = createSheet(512, 1024, tile);
  paintGrass(sheet, random, 40);
  const basket = { x: random() < 0.5 ? 60 : WIDTH - 60, y: random() * tile };
  drawTurned(
    sheet,
    random,
    basket,
    between(random, -0.3, 0.3) + Math.PI / 2,
    200,
    (context, own) => {
      paintBasket(context, own);
    },
  );
  for (let index = 0; index < 2; index++) {
    const right = basket.x < WIDTH / 2 ? index === 0 : index === 1;
    const bottle = {
      x: right ? WIDTH - between(random, 40, 90) : between(random, 40, 90),
      y: (basket.y + tile * (0.35 + 0.3 * index)) % tile,
    };
    drawTurned(sheet, random, bottle, 0, 50, (context) => {
      paintBottle(context);
    });
  }
  const { context } = sheet;
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, SHADE, 256, 3), { x: 26, y: 36 }, 0.45);
  context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.2), tile };
}

/** The nearest layer: large leaves of the lawn very near to the camera, far out of focus. */
function paintBlur(random: () => number): Painting {
  return paintBlurLeaves(random, hsl(130, 40, 6, 0.6));
}

/**
 * The picnic: the blanket on the lawn, the things of the picnic on it, the basket, the bottles and the grass near the
 * camera, and large blurred leaves. The blanket lies on the lawn: it moves at the speed of the lawn of the garden. The
 * things lie on the blanket: they move with it, at the same speed. Else they slide over the cloth and seem to float.
 */
export const PICNIC_ART: SceneArt = {
  ground: { paint: paintGround, speed: FLOOR_SPEED },
  plants: { paint: paintThings, speed: FLOOR_SPEED },
  workers: null,
  near: paintNear,
  blur: paintBlur,
  haze: new Color(0.03, 0.08, 0.05),
  lights: DAY_LIGHTS,
  dust: DAY_DUST,
};
