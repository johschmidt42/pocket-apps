import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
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
  bandStarts,
  BLANKETS,
  blanketOutline,
  crumbsAround,
  FOOD_TONES,
  foldLight,
  grapeBunch,
  LAWN_TONES,
  NEST_HOLES,
  PICNIC_TILE,
  picnicTrails,
  placeThings,
  THING_REACH,
  toTile,
  type Blanket,
  type Dot,
  type Thing,
  type ThingKind,
} from "./picnic-shapes.ts";
import { DAY_DUST, type SceneArt } from "./scene-art.ts";
import { placeWorkers, type Workers } from "./workers.ts";

/**
 * The painter of the picnic: the camera looks down on a meadow in a park with two picnic blankets, and lawn between
 * them. The first blanket has blue and cream checks, the second is a gray brown wool blanket with dark stripes and a
 * fringe. On the blankets are the things of a picnic: plates with bread, cake and grapes, knocked-over cups with their
 * puddles, napkins, apples, forks and knives, and crumbs. Some things lie on the lawn. Small ants come out of two
 * holes in the lawn, walk to the food and carry crumbs back. Near the camera are the basket, bottles and blades of
 * grass. It paints each layer one time into a 2D canvas, with the brushes of `paint-canvas.ts`.
 * The blankets are calm and darker than the figures. Nothing is pink (the enemy shots) and nothing is golden (the
 * pollen).
 */

/** The color of all shade: a very dark green. */
const SHADE = hsl(130, 30, 4);
/** The ground and the things on it repeat after this length. */
const TILE = PICNIC_TILE;
/** The speed of the lawn, the blankets and the things on them, in field units per second. */
const FLOOR_SPEED = 30;
/** The width of the hem along each edge of a blanket. */
const HEM = 20;

/**
 * The places of the things. The things layer and the trails of the ants need the same places: they get them from the
 * same seed. The seed changes only the picture.
 */
const PLAN_SEED = 7331;
const TRAIL_SEED = 7433;

function thingsOf(): Thing[] {
  return placeThings(cosmeticRandom(PLAN_SEED), TILE);
}

/** The ants that walk from the holes in the lawn to the food and back. */
function workersOf(): Workers {
  const trails = picnicTrails(cosmeticRandom(TRAIL_SEED), thingsOf(), TILE);
  return { tile: TILE, trails, workers: placeWorkers(cosmeticRandom(TRAIL_SEED + 1), trails) };
}

/** Adds an outline with round corners through the points to the path. */
function traceRounded(context: CanvasRenderingContext2D, points: Point[], radius: number): void {
  const first = points[0] ?? { x: 0, y: 0 };
  const last = points.at(-1) ?? first;
  context.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
  points.forEach((point, index) => {
    const next = points[(index + 1) % points.length] ?? point;
    context.arcTo(point.x, point.y, next.x, next.y, radius);
  });
  context.closePath();
}

/** Short strokes of grass all over the tile. */
function grassStrokes(random: () => number, count: number): Stroke[] {
  return Array.from({ length: count }, () => ({
    center: { x: random() * WIDTH, y: random() * TILE },
    length: between(random, 10, 22),
    width: between(random, 2, 3.5),
    angle: -Math.PI / 2 + between(random, -0.6, 0.6),
  }));
}

/** Paints the hole of an ant nest in the lawn: a low mound of loose earth, and the dark hole in its middle. */
function paintNestHole(sheet: Sheet, random: () => number, hole: Point): void {
  const { context } = sheet;
  fill(context, hsl(30, 20, 22, 0.9), () => {
    traceBlob(context, blob(random, hole, 30, 0.3, 10), 0);
  });
  fill(context, hsl(32, 18, 30, 0.8), () => {
    for (let grain = 0; grain < 40; grain++) {
      const place = { x: hole.x + between(random, -24, 24), y: hole.y + between(random, -24, 24) };
      traceOval(context, place, between(random, 1, 2.2), between(random, 0.8, 1.8), random(), 0);
    }
  });
  fill(context, hsl(24, 30, 5), () => {
    traceOval(context, hole, 8, 6, random(), 0);
  });
}

/**
 * Paints a blanket on the lawn, in its own coordinates: its shade on the grass, its pattern of stripes that cross, a
 * fine weave, long soft folds, the hem with a light seam, and the fringe at the two short ends of a wool blanket.
 */
function paintBlanket(sheet: Sheet, random: () => number, blanket: Blanket): void {
  const { context } = sheet;
  const { plaid, across, along, phase } = blanket;
  const outline = blanketOutline(blanket);
  const halfX = across / 2 + 20;
  const halfY = along / 2 + 20;
  context.save();
  context.translate(blanket.center.x, blanket.center.y);
  context.rotate(blanket.angle);
  // The thin shade of the cloth on the lawn.
  fill(context, hsl(130, 30, 4, 0.45), () => {
    traceLine(
      context,
      outline.map((point) => ({ x: point.x + 3, y: point.y + 4 })),
      0,
      true,
    );
  });
  if (plaid.fringe) {
    // The fringe: short threads that lie out on the grass at the two short ends.
    stroke(context, toneColor(plaid.base, 6, 0.8), 1.5, () => {
      for (const point of outline) {
        if (Math.abs(point.y) < along / 2 - 12 || Math.abs(point.x) > across / 2 - 10) continue;
        for (let thread = 0; thread < 4; thread++) {
          const x = point.x + thread * 4;
          context.moveTo(x, point.y);
          context.lineTo(
            x + between(random, -2, 2),
            point.y + Math.sign(point.y) * between(random, 8, 15),
          );
        }
      }
    });
  }
  context.save();
  context.beginPath();
  traceLine(context, outline, 0, true);
  context.clip();
  context.fillStyle = toneColor(plaid.base, 0);
  context.fillRect(-halfX, -halfY, halfX * 2, halfY * 2);
  // The stripes along the blanket and across it. Where two stripes cross, the color is darker.
  for (const band of plaid.bands) {
    context.fillStyle = toneColor(band.tone, 0, band.alpha);
    for (const x of bandStarts(plaid, band, -halfX, halfX)) {
      context.fillRect(x, -halfY, band.width, halfY * 2);
    }
    for (const y of bandStarts(plaid, band, -halfY, halfY)) {
      context.fillRect(-halfX, y, halfX * 2, band.width);
    }
  }
  // The weave: fine light and dark threads.
  const threads = (color: string, size: number) => {
    fill(context, color, () => {
      for (let index = 0; index < 1500; index++) {
        const place = { x: between(random, -halfX, halfX), y: between(random, -halfY, halfY) };
        const length = between(random, size, size * 2);
        const turned = random() < 0.5;
        traceOval(context, place, turned ? 0.7 : length / 2, turned ? length / 2 : 0.7, 0, 0);
      }
    });
  };
  threads(hsl(40, 20, 70, 0.08), 5);
  threads(hsl(220, 40, 6, 0.12), 4);
  // The folds: soft bands of light and shade across the blanket.
  const step = 8;
  for (let y = -halfY; y < halfY; y += step) {
    const light = foldLight(y + step / 2, phase);
    context.fillStyle = light > 0 ? hsl(44, 40, 82, 0.07 * light) : hsl(222, 40, 5, -0.16 * light);
    context.fillRect(-halfX, y, halfX * 2, step);
  }
  // The hem: a wide line on the outline. The clip shows only its inner half. Then a thin light seam in it.
  const traceOutline = () => {
    traceLine(context, outline, 0, true);
  };
  stroke(context, toneColor(plaid.hem, 0), HEM * 2, traceOutline);
  stroke(context, toneColor(plaid.base, 8, 0.45), (HEM - 5) * 2, traceOutline);
  stroke(context, toneColor(plaid.hem, 0), (HEM - 6.6) * 2, traceOutline);
  context.restore();
  context.restore();
}

/**
 * The far layer: the lawn with the holes of two ant nests, and the two blankets on it.
 */
function paintGround(random: () => number): Painting {
  const sheet = createSheet(1024, 2048, TILE);
  const { context } = sheet;
  const lawn = pick(random, LAWN_TONES, { hue: 104, saturation: 34, lightness: 20 });
  context.fillStyle = toneColor(lawn, 0);
  context.fillRect(0, 0, WIDTH, TILE);
  LAWN_TONES.forEach((tone, index) => {
    fillStrokes(sheet, grassStrokes(random, 3600), toneColor(tone, index * 2 - 2, 0.9));
  });
  for (const hole of NEST_HOLES) paintNestHole(sheet, random, hole);
  for (const blanket of BLANKETS) paintBlanket(sheet, random, blanket);
  return { canvas: softGround(sheet, 0.6, toneColor(lawn, 0)), tile: TILE };
}

/** Paints a round plate from above: white gray, lighter at its top left, with a rim and a flat middle. */
function paintPlate(context: CanvasRenderingContext2D, radius: number): void {
  const { plate } = FOOD_TONES;
  fill(
    context,
    glow(context, { x: -radius * 0.35, y: -radius * 0.35 }, 0, radius * 1.7, [
      toneColor(plate, 5),
      toneColor(plate, 0),
      toneColor(plate, -8),
    ]),
    () => {
      traceOval(context, { x: 0, y: 0 }, radius, radius, 0, 0);
    },
  );
  stroke(context, toneColor(plate, -10, 0.4), 3, () => {
    traceOval(context, { x: 0, y: 0 }, radius * 0.72, radius * 0.72, 0, 0);
  });
  stroke(context, toneColor(plate, -22, 0.5), 1.4, () => {
    traceOval(context, { x: 0, y: 0 }, radius, radius, 0, 0);
  });
}

/**
 * Paints a slice of bread from above: a soft triangle with round corners and a crust that gets lighter to the
 * inside, and the lettuce and the cheese that show at its long edge.
 */
function paintSandwich(
  context: CanvasRenderingContext2D,
  random: () => number,
  size: number,
): void {
  const { bread, crust, lettuce, cheese } = FOOD_TONES;
  const corners = [
    { x: -size, y: size * 0.62 },
    { x: size, y: size * 0.62 },
    { x: between(random, -0.15, 0.15) * size, y: -size * 0.9 },
  ];
  // The lettuce with its soft waves, and a corner of the cheese, show at the long edge, under the bread.
  const leaf = blob(random, { x: 0, y: size * 0.6 }, size * 1.04, 0.18, 18, 0.24);
  fill(context, toneColor(lettuce, 0), () => {
    traceBlob(context, leaf, 0);
  });
  stroke(context, toneColor(lettuce, 10, 0.5), 1.2, () => {
    traceBlob(context, leaf, 0);
  });
  fill(context, toneColor(cheese, 0), () => {
    traceRounded(
      context,
      [
        { x: size * 0.3, y: size * 0.55 },
        { x: size * 1.02, y: size * 0.5 },
        { x: size * 0.72, y: size * 0.86 },
      ],
      4,
    );
  });
  fill(
    context,
    glow(context, { x: -size * 0.3, y: -size * 0.2 }, 0, size * 1.4, [
      toneColor(crust, 6),
      toneColor(crust, 0),
      toneColor(crust, -4),
    ]),
    () => {
      traceRounded(context, corners, size * 0.32);
    },
  );
  const inner = corners.map((corner) => ({ x: corner.x * 0.84, y: corner.y * 0.84 + size * 0.03 }));
  fill(
    context,
    glow(context, { x: -size * 0.25, y: -size * 0.1 }, 0, size * 1.1, [
      toneColor(bread, 5),
      toneColor(bread, 0),
      toneColor(bread, -4),
    ]),
    () => {
      traceRounded(context, inner, size * 0.26);
    },
  );
  // The soft step from the crust to the bread.
  stroke(context, toneColor(crust, 4, 0.3), 3, () => {
    traceRounded(context, inner, size * 0.26);
  });
  // The holes of the bread.
  fill(context, toneColor(bread, -8, 0.45), () => {
    for (let hole = 0; hole < 9; hole++) {
      const place = {
        x: between(random, -0.45, 0.45) * size,
        y: between(random, -0.2, 0.4) * size,
      };
      traceOval(context, place, between(random, 1, 2.2), between(random, 0.8, 1.6), random(), 0);
    }
  });
}

/** Paints a slice of chocolate cake from above: a dark wedge with round corners and a layer of cream at its round end. */
function paintCake(context: CanvasRenderingContext2D, size: number): void {
  const { chocolate, cream } = FOOD_TONES;
  // The tip of the slice points to the left, its round end is at the right.
  const tip = -size;
  // A wedge: the round end, then back to the tip, which is round too.
  const wedge = (scale: number, open: number) => {
    const point = tip + size * (1 - scale) * 0.5;
    const radius = size * 1.9 * scale;
    const start = { x: point + Math.cos(-open) * radius, y: Math.sin(-open) * radius };
    context.moveTo(start.x, start.y);
    context.arc(point, 0, radius, -open, open);
    context.arcTo(point, 0, start.x, start.y, 5);
    context.closePath();
  };
  fill(context, toneColor(chocolate, 6), () => {
    wedge(1, 0.45);
  });
  fill(context, toneColor(cream, 0), () => {
    wedge(1, 0.4);
  });
  fill(context, toneColor(chocolate, 0), () => {
    wedge(0.86, 0.38);
  });
  // Three soft dots of cream on the top.
  fill(context, toneColor(cream, -6), () => {
    for (const across of [-0.32, 0, 0.32]) {
      traceOval(context, { x: tip + size * 1.45, y: across * size * 0.9 }, 3.5, 3.2, 0, 0);
    }
  });
}

/**
 * Paints a bunch of grapes from above. The stem goes into the bunch at its wide end. The grapes are packed close and
 * a little oval. Each grape has its own dark violet, a dark edge where it lies on its neighbors, the pale bloom of a
 * grape and a small light.
 */
function paintGrapes(context: CanvasRenderingContext2D, random: () => number, count: number): void {
  const { grape, crust, lettuce } = FOOD_TONES;
  const stem = toneColor({ hue: 60, saturation: 22, lightness: 30 }, 0);
  // The stem under the grapes, with its short side stems: they show between the grapes.
  stroke(context, stem, 2.4, () => {
    context.moveTo(60, -4);
    context.quadraticCurveTo(40, -2, 0, 0);
    context.lineTo(-30, 2);
    for (const at of [24, 8, -10]) {
      context.moveTo(at, 0);
      context.lineTo(at - 10, between(random, -14, 14));
    }
  });
  for (const one of grapeBunch(random, { x: 0, y: 0 }, Math.PI, count)) {
    const lift = between(random, -4, 4);
    const turn = random() * FULL;
    const wide = one.radius * 1.08;
    fill(context, hsl(266, 30, 9, 0.7), () => {
      traceOval(
        context,
        { x: one.center.x + 1, y: one.center.y + 1.2 },
        wide + 1,
        one.radius + 1,
        turn,
        0,
      );
    });
    fill(
      context,
      glow(
        context,
        { x: one.center.x - one.radius * 0.35, y: one.center.y - one.radius * 0.4 },
        0,
        one.radius * 1.5,
        [toneColor(grape, 10 + lift), toneColor(grape, lift), toneColor(grape, -9 + lift)],
      ),
      () => {
        traceOval(context, one.center, wide, one.radius, turn, 0);
      },
    );
    // The bloom: a pale, dusty film on the skin of the grape.
    fill(context, hsl(230, 14, 70, 0.14), () => {
      traceOval(context, one.center, wide * 0.8, one.radius * 0.8, turn, 0);
    });
    fill(context, hsl(230, 20, 86, 0.3), () => {
      traceOval(
        context,
        { x: one.center.x - one.radius * 0.38, y: one.center.y - one.radius * 0.38 },
        one.radius * 0.26,
        one.radius * 0.18,
        -0.7,
        0,
      );
    });
  }
  // The top of the stem, out of the bunch, and a small dry leaf at it.
  stroke(context, toneColor(crust, -4), 3, () => {
    context.moveTo(34, -2);
    context.quadraticCurveTo(48, -6, 62, -3);
  });
  fill(context, toneColor(lettuce, -8, 0.8), () => {
    traceBlob(context, blob(random, { x: 56, y: -12 }, 7, 0.15, 7, 0.5, -0.5), 0);
  });
}

/** Paints a paper cup that lies on its side, and the puddle of juice that ran out of it in front of its opening. */
function paintCup(context: CanvasRenderingContext2D, random: () => number): void {
  const { cup, juice } = FOOD_TONES;
  // The cup and its puddle have their middle at (0, 0).
  context.translate(-40, 0);
  // The puddle: flat, thin and dull, with a light edge where the sun shines on it.
  const puddle = blob(random, { x: 66, y: 4 }, 44, 0.25, 11, 0.7, between(random, -0.3, 0.3));
  fill(context, toneColor(juice, 0, 0.5), () => {
    traceBlob(context, puddle, 0);
  });
  stroke(context, toneColor(juice, 14, 0.25), 2, () => {
    traceBlob(context, puddle, 0);
  });
  // The cup from the side: wider at its opening than at its bottom.
  fill(
    context,
    glow(context, { x: 0, y: -10 }, 0, 50, [toneColor(cup, 6), toneColor(cup, -4)]),
    () => {
      traceRounded(
        context,
        [
          { x: -34, y: -13 },
          { x: 24, y: -20 },
          { x: 24, y: 20 },
          { x: -34, y: 13 },
        ],
        5,
      );
    },
  );
  fill(context, toneColor(cup, -18), () => {
    traceOval(context, { x: 23, y: 0 }, 7, 19, 0, 0);
  });
  stroke(context, toneColor(cup, 10, 0.8), 2, () => {
    traceOval(context, { x: 23, y: 0 }, 7, 19, 0, 0);
  });
  stroke(context, toneColor(cup, 14, 0.35), 4, () => {
    context.moveTo(-24, -8);
    context.lineTo(12, -12);
  });
}

/**
 * Paints a paper napkin from above: a square that is folded one time along its diagonal (a triangle with soft
 * corners), its fold, and the light on its top layer.
 */
function paintNapkin(context: CanvasRenderingContext2D, random: () => number): void {
  const { napkin } = FOOD_TONES;
  const size = between(random, 40, 48);
  const corners = [
    { x: -size, y: size * 0.5 },
    { x: size, y: size * 0.5 },
    { x: between(random, -0.1, 0.1) * size, y: -size * 0.5 },
  ];
  fill(context, toneColor(napkin, -6), () => {
    traceRounded(
      context,
      corners.map((corner) => ({ x: corner.x * 1.03 + 2, y: corner.y * 1.03 + 2 })),
      5,
    );
  });
  fill(
    context,
    glow(context, { x: 0, y: -size * 0.2 }, 0, size * 1.2, [
      toneColor(napkin, 4),
      toneColor(napkin, -2),
    ]),
    () => {
      traceRounded(context, corners, 5);
    },
  );
  // The fold along the long edge, and the small pattern that is printed on the paper.
  stroke(context, toneColor(napkin, -10, 0.45), 1.4, () => {
    context.moveTo(-size * 0.7, size * 0.42);
    context.lineTo(size * 0.7, size * 0.42);
  });
  fill(context, toneColor(napkin, 8, 0.2), () => {
    for (let dot = 0; dot < 6; dot++) {
      const place = {
        x: between(random, -0.45, 0.45) * size,
        y: between(random, -0.05, 0.35) * size,
      };
      traceOval(context, place, 2.4, 2.4, 0, 0);
    }
  });
}

/**
 * Paints an eaten apple core from above: pale flesh that is narrow in its middle, the skin at its two ends, and two
 * seeds. Its middle is at (0, 0) and it lies along y.
 */
function paintCore(context: CanvasRenderingContext2D): void {
  const { apple, flesh, crust } = FOOD_TONES;
  fill(context, toneColor(flesh, 0), () => {
    context.moveTo(-7, -12);
    context.quadraticCurveTo(-2, 0, -7, 12);
    context.lineTo(7, 12);
    context.quadraticCurveTo(2, 0, 7, -12);
    context.closePath();
  });
  fill(context, toneColor(flesh, -12, 0.6), () => {
    traceOval(context, { x: 0, y: 0 }, 2.6, 5, 0, 0);
  });
  fill(context, toneColor(crust, -14), () => {
    traceOval(context, { x: -1, y: -2 }, 1.2, 2, 0.2, 0);
    traceOval(context, { x: 1, y: 2 }, 1.2, 2, 0.2, 0);
  });
  fill(context, toneColor(apple, -2), () => {
    traceOval(context, { x: 0, y: -13 }, 8.5, 4, 0, 0);
    traceOval(context, { x: 0, y: 13 }, 8.5, 4, 0, 0);
  });
}

/** Paints a green apple from above, with its stem and a leaf, and an eaten core beside it. */
function paintApple(context: CanvasRenderingContext2D, random: () => number): void {
  const { apple, crust, lettuce } = FOOD_TONES;
  const radius = between(random, 21, 24);
  const center = { x: -16, y: -6 };
  fill(
    context,
    glow(context, { x: center.x - radius * 0.3, y: center.y - radius * 0.3 }, 0, radius * 1.5, [
      toneColor(apple, 7),
      toneColor(apple, 0),
      toneColor(apple, -7),
    ]),
    () => {
      traceBlob(context, blob(random, center, radius, 0.05, 9, 0.95), 0);
    },
  );
  // Fine stripes in the skin, from the stem out.
  stroke(context, toneColor(apple, 5, 0.25), 1.2, () => {
    for (let index = 0; index < 9; index++) {
      const angle = random() * FULL;
      context.moveTo(center.x + Math.cos(angle) * 5, center.y + Math.sin(angle) * 5);
      context.lineTo(
        center.x + Math.cos(angle) * radius * 0.85,
        center.y + Math.sin(angle) * radius * 0.85,
      );
    }
  });
  fill(context, toneColor(apple, -10, 0.7), () => {
    traceOval(context, center, 4, 4, 0, 0);
  });
  stroke(context, toneColor(crust, -10), 2.2, () => {
    context.moveTo(center.x, center.y);
    context.lineTo(center.x + 3, center.y - 6);
  });
  fill(context, toneColor(lettuce, -6, 0.85), () => {
    traceBlob(
      context,
      blob(random, { x: center.x + 10, y: center.y - 8 }, 6.5, 0.1, 6, 0.45, -0.6),
      0,
    );
  });
  context.save();
  context.translate(30, 14);
  context.rotate(0.4);
  paintCore(context);
  context.restore();
}

/**
 * Paints a fork and a knife side by side, from above. Each has a handle of dark wood with two rivets. The steel of
 * the knife is a long blade with a straight back and a round tip. The fork has a thin neck that gets wider to its
 * head, and four tines with round tips. A thin light line shows the shine of the steel.
 */
function paintCutlery(context: CanvasRenderingContext2D): void {
  const { metal } = FOOD_TONES;
  const wood = { hue: 26, saturation: 26, lightness: 26 };
  const steel = (y: number) =>
    glow(context, { x: 10, y: y - 6 }, 0, 40, [toneColor(metal, 8), toneColor(metal, -6)]);
  const handle = (y: number) => {
    fill(context, toneColor(wood, 0), () => {
      traceRounded(
        context,
        [
          { x: -60, y: y - 4 },
          { x: -14, y: y - 4.6 },
          { x: -14, y: y + 4.6 },
          { x: -60, y: y + 4 },
        ],
        3.6,
      );
    });
    stroke(context, toneColor(wood, 10, 0.5), 1.2, () => {
      context.moveTo(-56, y - 2.2);
      context.lineTo(-18, y - 2.6);
    });
    fill(context, toneColor(metal, 4), () => {
      traceOval(context, { x: -48, y }, 1.3, 1.3, 0, 0);
      traceOval(context, { x: -26, y }, 1.3, 1.3, 0, 0);
    });
  };
  // The knife.
  const knife = -11;
  handle(knife);
  fill(context, steel(knife), () => {
    context.moveTo(-15, knife - 3.6);
    context.lineTo(44, knife - 3.6);
    context.quadraticCurveTo(54, knife - 3.4, 52, knife + 1);
    context.quadraticCurveTo(46, knife + 5.2, 30, knife + 5.4);
    context.lineTo(-15, knife + 3.8);
    context.closePath();
  });
  stroke(context, toneColor(metal, 20, 0.6), 1, () => {
    context.moveTo(-8, knife - 1.6);
    context.lineTo(42, knife - 1.8);
  });
  // The fork.
  const fork = 11;
  handle(fork);
  fill(context, steel(fork), () => {
    context.moveTo(-15, fork - 3.4);
    context.quadraticCurveTo(4, fork - 2, 12, fork - 2.2);
    context.quadraticCurveTo(22, fork - 2.6, 26, fork - 7.6);
    context.lineTo(29, fork - 7.6);
    context.lineTo(29, fork + 7.6);
    context.lineTo(26, fork + 7.6);
    context.quadraticCurveTo(22, fork + 2.6, 12, fork + 2.2);
    context.quadraticCurveTo(4, fork + 2, -15, fork + 3.4);
    context.closePath();
  });
  stroke(context, toneColor(metal, 2), 2.6, () => {
    for (const across of [-5.9, -2, 2, 5.9]) {
      context.moveTo(28, fork + across);
      context.lineTo(46, fork + across);
    }
  });
  stroke(context, toneColor(metal, 20, 0.6), 1, () => {
    context.moveTo(-8, fork - 1.4);
    context.lineTo(20, fork - 1.6);
  });
}

/** Paints one thing of the picnic, in its own units: its middle is at (0, 0). */
function paintThing(
  context: CanvasRenderingContext2D,
  random: () => number,
  kind: ThingKind,
): void {
  switch (kind) {
    case "sandwich":
      paintPlate(context, 64);
      paintSandwich(context, random, 44);
      return;
    case "cake":
      paintPlate(context, 58);
      paintCake(context, 32);
      return;
    case "grapes":
      paintPlate(context, 62);
      paintGrapes(context, random, 22);
      return;
    case "cup":
      paintCup(context, random);
      return;
    case "napkin":
      paintNapkin(context, random);
      return;
    case "apple":
      paintApple(context, random);
      return;
    case "cutlery":
      paintCutlery(context);
      return;
    case "core":
      paintCore(context);
      return;
  }
}

/**
 * The middle layer: the things of the picnic all over the blankets and some on the lawn, and crumbs. It is the sharp
 * layer. Each thing casts a short shade that touches it: the things lie on the blankets.
 */
function paintThings(random: () => number): Painting {
  const sheet = createSheet(2048, 4096, TILE);
  const crumbs: Dot[] = [];
  for (const { kind, center, angle } of thingsOf()) {
    drawTurned(sheet, random, center, angle, THING_REACH[kind] + 10, (context, own) => {
      paintThing(context, own, kind);
    });
    // The bread and the cake leave crumbs around their plates.
    if (kind === "sandwich" || kind === "cake")
      crumbs.push(...crumbsAround(random, center, 66, 120, 10));
  }
  // Some crumbs fell farther, all over the blankets.
  for (const blanket of BLANKETS) {
    for (let index = 0; index < 50; index++) {
      const local = {
        x: between(random, -0.45, 0.45) * blanket.across,
        y: between(random, -0.45, 0.45) * blanket.along,
      };
      crumbs.push({ center: toTile(blanket, local), radius: between(random, 1.5, 3.2) });
    }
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
 * The picnic: the lawn with the two blankets, the things of the picnic on them, the ants that walk to the food, the
 * basket, the bottles and the grass near the camera, and large blurred leaves. The blankets lie on the lawn: they move
 * at the speed of the lawn of the garden. The things lie on the blankets: they move with them, at the same speed.
 * Else they slide over the cloth and seem to float.
 */
export const PICNIC_ART: SceneArt = {
  ground: { paint: paintGround, speed: FLOOR_SPEED },
  plants: { paint: paintThings, speed: FLOOR_SPEED },
  workers: workersOf,
  near: paintNear,
  blur: paintBlur,
  haze: new Color(0.03, 0.08, 0.05),
  lights: DAY_LIGHTS,
  dust: DAY_DUST,
};
