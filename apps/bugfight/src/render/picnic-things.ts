import { fill, FULL, glow, stroke, traceBlob, traceOval } from "./paint-canvas.ts";
import { between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { CUP_TONES, FOOD_TONES, grapeBunch, LID_TONES, type ThingKind } from "./picnic-shapes.ts";

/**
 * The painters of the things of the picnic, from above: the food on its plates, the cups, the napkins, the cutlery,
 * the food boxes, the beer and the baskets. Each painter draws in the units of its thing: its middle is at (0, 0).
 * `picnic-painter.ts` puts the things on the blankets and the lawn.
 * All colors are dull. Nothing is pink (the enemy shots) and nothing is golden (the pollen).
 */

type Context = CanvasRenderingContext2D;

/** One item of a list by a number that counts up: the items take turns. */
function turnOf<T>(list: T[], nth: number, fallback: T): T {
  return list[nth % list.length] ?? fallback;
}

/** Adds an outline with round corners through the points to the path. */
export function traceRounded(context: Context, points: Point[], radius: number): void {
  const first = points[0] ?? { x: 0, y: 0 };
  const last = points.at(-1) ?? first;
  context.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
  points.forEach((point, index) => {
    const next = points[(index + 1) % points.length] ?? point;
    context.arcTo(point.x, point.y, next.x, next.y, radius);
  });
  context.closePath();
}

/** The four corners of a box with its middle at (0, 0). */
function box(wide: number, high: number): Point[] {
  return [
    { x: -wide / 2, y: -high / 2 },
    { x: wide / 2, y: -high / 2 },
    { x: wide / 2, y: high / 2 },
    { x: -wide / 2, y: high / 2 },
  ];
}

/** A soft light from the top left: three colors of a tone, from light to dark. */
function lit(
  context: Context,
  tone: Tone,
  center: Point,
  radius: number,
  lift: number,
): CanvasGradient {
  return glow(
    context,
    { x: center.x - radius * 0.35, y: center.y - radius * 0.35 },
    0,
    radius * 1.6,
    [toneColor(tone, lift), toneColor(tone, 0), toneColor(tone, -lift)],
  );
}

/**
 * Paints a round plate from above: white gray, lighter at its top left, with a rim and a flat middle. Returns its
 * color: a bite out of the food on it shows the plate in the same color.
 */
function paintPlate(context: Context, radius: number): CanvasGradient {
  const { plate } = FOOD_TONES;
  const color = glow(context, { x: -radius * 0.35, y: -radius * 0.35 }, 0, radius * 1.7, [
    toneColor(plate, 5),
    toneColor(plate, 0),
    toneColor(plate, -8),
  ]);
  fill(context, color, () => {
    traceOval(context, { x: 0, y: 0 }, radius, radius, 0, 0);
  });
  stroke(context, toneColor(plate, -10, 0.4), 3, () => {
    traceOval(context, { x: 0, y: 0 }, radius * 0.72, radius * 0.72, 0, 0);
  });
  stroke(context, toneColor(plate, -22, 0.5), 1.4, () => {
    traceOval(context, { x: 0, y: 0 }, radius, radius, 0, 0);
  });
  return color;
}

/** Paints a bite out of a piece of food: the plate shows in a round gap with the marks of the teeth. */
function paintBite(context: Context, plate: CanvasGradient, at: Point, size: number): void {
  const out = Math.atan2(at.y, at.x);
  const center = { x: at.x + Math.cos(out) * size * 0.4, y: at.y + Math.sin(out) * size * 0.4 };
  fill(context, plate, () => {
    traceOval(context, center, size, size, 0, 0);
    for (const side of [-1, 1]) {
      const tooth = out + Math.PI / 2;
      const place = {
        x: center.x + Math.cos(tooth) * side * size * 0.85 - Math.cos(out) * size * 0.2,
        y: center.y + Math.sin(tooth) * side * size * 0.85 - Math.sin(out) * size * 0.2,
      };
      traceOval(context, place, size * 0.42, size * 0.42, 0, 0);
    }
  });
}

/** What lies on a sandwich: it shows at the edge of the bread. */
type Filling = "cheese" | "salami" | "cucumber";
const FILLINGS: Filling[] = ["cheese", "salami", "cucumber"];

/**
 * Places along the outline of a slice of bread, `step` field units apart, each with the direction out of the slice.
 * The outline goes through the corners, from the middle of the slice.
 */
function aroundSlice(corners: Point[], step: number): { at: Point; out: number }[] {
  const places: { at: Point; out: number }[] = [];
  corners.forEach((corner, index) => {
    const next = corners[(index + 1) % corners.length] ?? corner;
    const length = Math.hypot(next.x - corner.x, next.y - corner.y);
    // The direction across the edge that points away from the middle of the slice.
    const across = Math.atan2(next.x - corner.x, -(next.y - corner.y));
    const middle = { x: (corner.x + next.x) / 2, y: (corner.y + next.y) / 2 };
    const away = Math.cos(across) * middle.x + Math.sin(across) * middle.y;
    const out = away < 0 ? across + Math.PI : across;
    for (let along = 0; along < length; along += step) {
      const part = along / length;
      places.push({
        at: { x: corner.x + (next.x - corner.x) * part, y: corner.y + (next.y - corner.y) * part },
        out,
      });
    }
  });
  return places;
}

/**
 * Paints the filling between the two slices of a sandwich: it shows all around the bread. A leaf of lettuce with soft
 * waves sticks out at each edge, and over it the corners of a slice of cheese, slices of salami or slices of
 * cucumber. `corners` is the outline of the bread.
 */
function paintFilling(
  context: Context,
  random: () => number,
  filling: Filling,
  corners: Point[],
  size: number,
): void {
  const { lettuce, cheese, salami, cucumber, flesh } = FOOD_TONES;
  // The lettuce follows the round corners of the bread: its outline goes a little inside the sharp corners.
  const places = aroundSlice(
    corners.map((corner) => ({ x: corner.x * 0.93, y: corner.y * 0.93 })),
    7,
  );
  if (filling === "cheese") {
    // A square slice of cheese, turned against the bread: its corners stick out under the lettuce.
    context.save();
    context.rotate(0.7);
    fill(context, toneColor(cheese, 0), () => {
      traceRounded(context, box(size * 1.3, size * 1.3), 4);
    });
    context.restore();
  }
  // Each point of the leaf is the mean of its neighbors on the outline: the leaf is round at the corners.
  const leaf = places.map(({ out }, index) => {
    const near = places
      .filter((_, other) => {
        const apart = Math.abs(other - index);
        return Math.min(apart, places.length - apart) <= 3;
      })
      .map((place) => place.at);
    const wave = between(random, 3, 8);
    return {
      x: near.reduce((sum, point) => sum + point.x, 0) / near.length + Math.cos(out) * wave,
      y: near.reduce((sum, point) => sum + point.y, 0) / near.length + Math.sin(out) * wave,
    };
  });
  fill(context, toneColor(lettuce, 0), () => {
    traceBlob(context, leaf, 0);
  });
  stroke(context, toneColor(lettuce, 10, 0.5), 1.2, () => {
    traceBlob(context, leaf, 0);
  });
  // A few places on the outline, far apart, where the filling sticks out.
  const picks = [0.08, 0.42, 0.74].map((part) => Math.floor(part * places.length));
  const spots = places.filter((_, index) => picks.includes(index));
  switch (filling) {
    case "cheese":
      return;
    case "salami":
      for (const { at, out } of spots) {
        const center = { x: at.x + Math.cos(out) * 3, y: at.y + Math.sin(out) * 3 };
        fill(context, lit(context, salami, center, 13, 5), () => {
          traceOval(context, center, 13, 13, 0, 0);
        });
        fill(context, toneColor(salami, 16, 0.5), () => {
          for (let spot = 0; spot < 6; spot++) {
            const place = {
              x: center.x + between(random, -8, 8),
              y: center.y + between(random, -8, 8),
            };
            traceOval(context, place, 1.5, 1.2, 0, 0);
          }
        });
      }
      return;
    case "cucumber":
      for (const { at, out } of spots) {
        const center = { x: at.x + Math.cos(out) * 4, y: at.y + Math.sin(out) * 4 };
        fill(context, toneColor(cucumber, 0), () => {
          traceOval(context, center, 11, 11, 0, 0);
        });
        fill(context, toneColor(flesh, -6), () => {
          traceOval(context, center, 8.5, 8.5, 0, 0);
        });
        fill(context, toneColor(flesh, -16, 0.6), () => {
          for (let seed = 0; seed < 5; seed++) {
            const angle = (seed / 5) * FULL;
            traceOval(
              context,
              { x: center.x + Math.cos(angle) * 3.5, y: center.y + Math.sin(angle) * 3.5 },
              1.4,
              0.8,
              angle,
              0,
            );
          }
        });
      }
      return;
  }
}

/**
 * Paints a sandwich on its plate from above: a slice of bread (a triangle or a half slice) with round corners and a
 * crust that gets lighter to the inside, its filling at one edge, and bites out of some of them. The sandwiches take
 * turns in their shape, their filling and their bites.
 */
function paintSandwich(context: Context, random: () => number, nth: number): void {
  const { bread, crust } = FOOD_TONES;
  const plate = paintPlate(context, 64);
  const size = 44;
  const triangle = nth % 2 === 0;
  const corners = triangle
    ? [
        { x: -size, y: size * 0.62 },
        { x: size, y: size * 0.62 },
        { x: between(random, -0.15, 0.15) * size, y: -size * 0.9 },
      ]
    : box(size * 1.7, size * 1.15).map((corner) => ({ x: corner.x, y: corner.y - 4 }));
  // The filling shows all around the bread.
  paintFilling(context, random, turnOf(FILLINGS, nth, "cheese"), corners, size);
  const round = triangle ? size * 0.32 : size * 0.2;
  fill(context, lit(context, crust, { x: 0, y: 0 }, size, 5), () => {
    traceRounded(context, corners, round);
  });
  const inner = corners.map((corner) => ({ x: corner.x * 0.86, y: corner.y * 0.86 + 1 }));
  fill(context, lit(context, bread, { x: 0, y: 0 }, size * 0.8, 4), () => {
    traceRounded(context, inner, round * 0.8);
  });
  // The soft step from the crust to the bread.
  stroke(context, toneColor(crust, 4, 0.3), 3, () => {
    traceRounded(context, inner, round * 0.8);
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
  // Bites: none, one at a corner, or two.
  const bites = nth % 3;
  for (const corner of corners.slice(0, bites)) {
    paintBite(context, plate, { x: corner.x * 0.82, y: corner.y * 0.82 }, size * 0.26);
  }
}

/** The kinds of cake: they take turns. */
type Cake = "chocolate" | "cheesecake" | "tart" | "marble";
const CAKES: Cake[] = ["chocolate", "cheesecake", "tart", "marble"];

/** Adds the outline of a slice of a round cake to the path: its tip at the left, its round end at the right. */
function traceWedge(context: Context, size: number, scale: number, open: number): void {
  const tip = -size + size * (1 - scale) * 0.5;
  const radius = size * 1.9 * scale;
  const start = { x: tip + Math.cos(-open) * radius, y: Math.sin(-open) * radius };
  context.moveTo(start.x, start.y);
  context.arc(tip, 0, radius, -open, open);
  context.arcTo(tip, 0, start.x, start.y, 5);
  context.closePath();
}

/** Paints a small cake fork on the rim of a plate. */
function paintCakeFork(context: Context, radius: number): void {
  const { metal } = FOOD_TONES;
  context.save();
  context.rotate(1.1);
  stroke(context, toneColor(metal, 2), 3, () => {
    context.moveTo(radius * 0.95, -6);
    context.lineTo(radius * 0.45, -2);
  });
  stroke(context, toneColor(metal, 2), 1.8, () => {
    for (const across of [-4, -1.3, 1.3, 4]) {
      context.moveTo(radius * 0.45, -2 + across);
      context.lineTo(radius * 0.22, -2 + across * 1.1);
    }
  });
  context.restore();
}

/**
 * Paints a piece of cake on its plate from above. The kinds take turns: a slice of chocolate cake with cream, a slice
 * of cheesecake with its base, a slice of a blueberry tart, and a slice of marble cake. Every second plate has a cake
 * fork on its rim.
 */
function paintCake(context: Context, random: () => number, nth: number): void {
  const { chocolate, cream, cheesecake, pastry, blueberry, sponge } = FOOD_TONES;
  paintPlate(context, 58);
  const size = 33;
  switch (turnOf(CAKES, nth, "chocolate")) {
    case "chocolate":
      fill(context, toneColor(chocolate, 6), () => {
        traceWedge(context, size, 1, 0.45);
      });
      fill(context, toneColor(cream, 0), () => {
        traceWedge(context, size, 1, 0.4);
      });
      fill(context, toneColor(chocolate, 0), () => {
        traceWedge(context, size, 0.86, 0.38);
      });
      fill(context, toneColor(cream, -6), () => {
        for (const across of [-0.32, 0, 0.32]) {
          traceOval(context, { x: size * 0.45, y: across * size * 0.9 }, 3.5, 3.2, 0, 0);
        }
      });
      break;
    case "cheesecake":
      fill(context, toneColor(pastry, 0), () => {
        traceWedge(context, size, 1, 0.45);
      });
      fill(context, lit(context, cheesecake, { x: 0, y: 0 }, size, 4), () => {
        traceWedge(context, size, 0.9, 0.42);
      });
      // The brown top of the baked cheesecake at its round end.
      stroke(context, toneColor(pastry, 8, 0.7), 4, () => {
        context.arc(-size + size * 0.05, 0, size * 1.66, -0.38, 0.38);
      });
      break;
    case "tart":
      fill(context, lit(context, pastry, { x: 0, y: 0 }, size, 5), () => {
        traceWedge(context, size, 1, 0.45);
      });
      fill(context, toneColor(cream, -10), () => {
        traceWedge(context, size, 0.84, 0.4);
      });
      // The berries in rows from the tip to the round end: more berries where the slice is wider.
      for (let row = 0; row < 6; row++) {
        const along = (0.45 + row * 0.22) * size;
        const count = 1 + Math.floor(row * 0.8);
        for (let berry = 0; berry < count; berry++) {
          const angle =
            (count === 1 ? 0 : -0.26 + (berry / (count - 1)) * 0.52) + between(random, -0.04, 0.04);
          const at = { x: -size + Math.cos(angle) * along, y: Math.sin(angle) * along };
          fill(context, lit(context, blueberry, at, 4, 8), () => {
            traceOval(context, at, 4, 4, 0, 0);
          });
        }
      }
      break;
    case "marble":
      // A slice of a loaf cake: a long box with round corners, its crust, and dark swirls in the light sponge.
      fill(context, toneColor(chocolate, 10), () => {
        traceRounded(context, box(size * 2.1, size * 1.1), 7);
      });
      fill(context, toneColor(sponge, 0), () => {
        traceRounded(context, box(size * 1.9, size * 0.92), 5);
      });
      stroke(context, toneColor(chocolate, 4, 0.85), 6, () => {
        context.moveTo(-size * 0.8, -size * 0.1);
        context.bezierCurveTo(-size * 0.3, -size * 0.5, 0, size * 0.4, size * 0.4, -size * 0.05);
        context.moveTo(-size * 0.2, size * 0.28);
        context.quadraticCurveTo(size * 0.3, size * 0.1, size * 0.8, size * 0.3);
      });
      break;
  }
  if (nth % 2 === 1) paintCakeFork(context, 58);
}

/**
 * Paints a bunch of grapes on its plate from above. The stem goes into the bunch at its wide end. The grapes are
 * packed close and a little oval. Each grape has its own dark violet, a dark edge where it lies on its neighbors, the
 * pale bloom of a grape and a small light.
 */
function paintGrapes(context: Context, random: () => number): void {
  const { grape, crust, lettuce } = FOOD_TONES;
  paintPlate(context, 62);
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
  for (const one of grapeBunch(random, { x: 0, y: 0 }, Math.PI, 22)) {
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

/**
 * Paints a paper cup that lies on its side, and the puddle of juice that ran out of it in front of its opening. The
 * cups take turns in their colors.
 */
function paintCup(context: Context, random: () => number, nth: number): void {
  const { juice } = FOOD_TONES;
  const cup = turnOf(CUP_TONES, nth, { hue: 186, saturation: 16, lightness: 42 });
  // The cup and its puddle have their middle at (0, 0).
  context.translate(-40, 0);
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
function paintNapkin(context: Context, random: () => number): void {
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
function paintCore(context: Context, skin: Tone): void {
  const { flesh, crust } = FOOD_TONES;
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
  fill(context, toneColor(skin, -2), () => {
    traceOval(context, { x: 0, y: -13 }, 8.5, 4, 0, 0);
    traceOval(context, { x: 0, y: 13 }, 8.5, 4, 0, 0);
  });
}

/** The kinds of apples: they take turns. */
type Apple = "green" | "red" | "yellow" | "blush";
const APPLES: Apple[] = ["green", "red", "yellow", "blush"];

/**
 * Paints an apple from above, with its stem and a leaf, and an eaten core beside it. The apples take turns in their
 * colors: green, red, yellow, and green with a red cheek.
 */
function paintApple(context: Context, random: () => number, nth: number): void {
  const { apple, appleRed, appleYellow, crust, lettuce } = FOOD_TONES;
  const kind = turnOf(APPLES, nth, "green");
  const skin = kind === "red" ? appleRed : kind === "yellow" ? appleYellow : apple;
  const radius = between(random, 21, 24);
  const center = { x: -16, y: -6 };
  const outline = blob(random, center, radius, 0.05, 9, 0.95);
  fill(context, lit(context, skin, center, radius, 7), () => {
    traceBlob(context, outline, 0);
  });
  if (kind === "blush") {
    // The red cheek where the sun shone on the apple.
    fill(
      context,
      glow(context, { x: center.x + radius * 0.3, y: center.y + radius * 0.25 }, 0, radius, [
        toneColor(appleRed, 2, 0.75),
        toneColor(appleRed, 0, 0),
      ]),
      () => {
        traceBlob(context, outline, 0);
      },
    );
  }
  // Fine stripes in the skin, from the stem out.
  stroke(context, toneColor(skin, 5, 0.25), 1.2, () => {
    for (let index = 0; index < 9; index++) {
      const angle = random() * FULL;
      context.moveTo(center.x + Math.cos(angle) * 5, center.y + Math.sin(angle) * 5);
      context.lineTo(
        center.x + Math.cos(angle) * radius * 0.85,
        center.y + Math.sin(angle) * radius * 0.85,
      );
    }
  });
  fill(context, toneColor(skin, -10, 0.7), () => {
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
  paintCore(context, skin);
  context.restore();
}

/** Paints a handle of dark wood with two rivets, from x = -60 to x = -14, along y = 0. */
function paintHandle(context: Context): void {
  const { wood, metal } = FOOD_TONES;
  fill(context, toneColor(wood, 0), () => {
    traceRounded(
      context,
      [
        { x: -60, y: -4 },
        { x: -14, y: -4.6 },
        { x: -14, y: 4.6 },
        { x: -60, y: 4 },
      ],
      3.6,
    );
  });
  stroke(context, toneColor(wood, 10, 0.5), 1.2, () => {
    context.moveTo(-56, -2.2);
    context.lineTo(-18, -2.6);
  });
  fill(context, toneColor(metal, 4), () => {
    traceOval(context, { x: -48, y: 0 }, 1.3, 1.3, 0, 0);
    traceOval(context, { x: -26, y: 0 }, 1.3, 1.3, 0, 0);
  });
}

/** The color of steel, with a soft light. */
function steel(context: Context): CanvasGradient {
  const { metal } = FOOD_TONES;
  return glow(context, { x: 10, y: -6 }, 0, 40, [toneColor(metal, 8), toneColor(metal, -6)]);
}

/** Paints a knife along x: the handle, and a blade with a straight back and a round tip. */
function paintKnife(context: Context): void {
  paintHandle(context);
  fill(context, steel(context), () => {
    context.moveTo(-15, -3.6);
    context.lineTo(44, -3.6);
    context.quadraticCurveTo(54, -3.4, 52, 1);
    context.quadraticCurveTo(46, 5.2, 30, 5.4);
    context.lineTo(-15, 3.8);
    context.closePath();
  });
  stroke(context, toneColor(FOOD_TONES.metal, 20, 0.6), 1, () => {
    context.moveTo(-8, -1.6);
    context.lineTo(42, -1.8);
  });
}

/** Paints a fork along x: the handle, a thin neck that gets wider to the head, and four tines with round tips. */
function paintFork(context: Context): void {
  const { metal } = FOOD_TONES;
  paintHandle(context);
  fill(context, steel(context), () => {
    context.moveTo(-15, -3.4);
    context.quadraticCurveTo(4, -2, 12, -2.2);
    context.quadraticCurveTo(22, -2.6, 26, -7.6);
    context.lineTo(29, -7.6);
    context.lineTo(29, 7.6);
    context.lineTo(26, 7.6);
    context.quadraticCurveTo(22, 2.6, 12, 2.2);
    context.quadraticCurveTo(4, 2, -15, 3.4);
    context.closePath();
  });
  stroke(context, toneColor(metal, 2), 2.6, () => {
    for (const across of [-5.9, -2, 2, 5.9]) {
      context.moveTo(28, across);
      context.lineTo(46, across);
    }
  });
  stroke(context, toneColor(metal, 20, 0.6), 1, () => {
    context.moveTo(-8, -1.4);
    context.lineTo(20, -1.6);
  });
}

/** Paints a fork and a knife that someone put down: each at its own place and turn. */
function paintCutlery(context: Context, random: () => number): void {
  context.save();
  context.translate(between(random, -8, 8), -12);
  context.rotate(between(random, -0.5, 0.5));
  paintKnife(context);
  context.restore();
  context.save();
  context.translate(between(random, -14, 14), 12);
  context.rotate(between(random, -0.6, 0.6) + (random() < 0.3 ? Math.PI : 0));
  paintFork(context);
  context.restore();
}

/** What is in a food box: the boxes take turns. */
type Content = "pasta" | "carrots" | "grapes";
const CONTENTS: Content[] = ["pasta", "carrots", "grapes"];

/**
 * Paints an open plastic food box from above, with its lid beside it: a box with round corners and a clear, light
 * rim, the food in it (pasta salad, sticks of carrot and cucumber, or grapes), and a colored lid that lies half under
 * the box. The boxes take turns in their food and in the colors of their lids.
 */
function paintFoodBox(context: Context, random: () => number, nth: number): void {
  const { box: plastic, pasta, carrot, cucumber, lettuce, grape } = FOOD_TONES;
  const lid = turnOf(LID_TONES, nth, { hue: 186, saturation: 24, lightness: 38 });
  // The lid, a little turned, under the box.
  context.save();
  context.translate(24, 38);
  context.rotate(between(random, -0.3, 0.3));
  fill(context, lit(context, lid, { x: 0, y: 0 }, 60, 5), () => {
    traceRounded(context, box(116, 84), 16);
  });
  stroke(context, toneColor(lid, -10, 0.7), 3, () => {
    traceRounded(context, box(104, 72), 12);
  });
  context.restore();
  context.save();
  context.translate(-8, -20);
  fill(context, toneColor(plastic, -10, 0.95), () => {
    traceRounded(context, box(110, 80), 15);
  });
  fill(context, toneColor(plastic, -26), () => {
    traceRounded(context, box(98, 68), 11);
  });
  const inside = (count: number, paint: (at: Point) => void) => {
    for (let index = 0; index < count; index++) {
      paint({ x: between(random, -42, 42), y: between(random, -28, 28) });
    }
  };
  switch (turnOf(CONTENTS, nth, "pasta")) {
    case "pasta":
      // Short spirals of pasta, with bits of green.
      inside(60, (at) => {
        stroke(context, toneColor(pasta, between(random, -6, 4)), 3.4, () => {
          const angle = random() * FULL;
          context.moveTo(at.x - Math.cos(angle) * 5, at.y - Math.sin(angle) * 5);
          context.lineTo(at.x + Math.cos(angle) * 5, at.y + Math.sin(angle) * 5);
        });
      });
      fill(context, toneColor(lettuce, -4), () => {
        inside(14, (at) => {
          traceOval(context, at, 2, 1.6, 0, 0);
        });
      });
      break;
    case "carrots":
      inside(26, (at) => {
        const tone = random() < 0.55 ? carrot : cucumber;
        stroke(context, toneColor(tone, between(random, -3, 3)), 5, () => {
          const angle = between(random, -0.4, 0.4);
          context.moveTo(at.x - Math.cos(angle) * 14, at.y - Math.sin(angle) * 14);
          context.lineTo(at.x + Math.cos(angle) * 14, at.y + Math.sin(angle) * 14);
        });
      });
      break;
    case "grapes":
      inside(34, (at) => {
        fill(context, lit(context, grape, at, 6, 8), () => {
          traceOval(context, at, 6, 5.5, 0, 0);
        });
      });
      break;
  }
  // The clear rim of the box over the food.
  stroke(context, toneColor(plastic, 8, 0.5), 3, () => {
    traceRounded(context, box(104, 74), 13);
  });
  context.restore();
}

/**
 * Adds the outline of a bottle that lies along x to the path: a round bottom at x = -60, the body, a soft shoulder,
 * the neck and the lip at x = 54.
 */
function traceBottle(context: Context): void {
  context.moveTo(-50, -14);
  context.lineTo(4, -14);
  context.bezierCurveTo(20, -14, 22, -6.5, 34, -6.5);
  context.lineTo(52, -6.5);
  context.quadraticCurveTo(55, -6.5, 55, -3);
  context.lineTo(55, 3);
  context.quadraticCurveTo(55, 6.5, 52, 6.5);
  context.lineTo(34, 6.5);
  context.bezierCurveTo(22, 6.5, 20, 14, 4, 14);
  context.lineTo(-50, 14);
  context.bezierCurveTo(-58, 14, -60, 8, -60, 0);
  context.bezierCurveTo(-60, -8, -58, -14, -50, -14);
  context.closePath();
}

/**
 * Paints a beer bottle of brown glass that lies on its side: a round body with a light stripe of shine, a paper
 * label and a foil on the neck that follow the round glass, and a crown cap with fine ribs.
 */
function paintBottle(context: Context): void {
  const { beer, label, metal } = FOOD_TONES;
  const glass = context.createLinearGradient(0, -14, 0, 14);
  glass.addColorStop(0, toneColor(beer, 2));
  glass.addColorStop(0.3, toneColor(beer, 12));
  glass.addColorStop(0.55, toneColor(beer, 2));
  glass.addColorStop(1, toneColor(beer, -8));
  fill(context, glass, () => {
    traceBottle(context);
  });
  context.save();
  context.beginPath();
  traceBottle(context);
  context.clip();
  // The label and the foil on the neck. The clip gives them the round outline of the glass.
  fill(context, toneColor(label, 0), () => {
    context.rect(-46, -15, 40, 30);
  });
  stroke(context, toneColor(beer, 8, 0.7), 2, () => {
    traceOval(context, { x: -26, y: 0 }, 8, 7, 0, 0);
  });
  stroke(context, toneColor(beer, 8, 0.45), 1.4, () => {
    context.moveTo(-40, -10);
    context.lineTo(-12, -10);
    context.moveTo(-40, 10);
    context.lineTo(-12, 10);
  });
  fill(context, toneColor(label, -12), () => {
    context.rect(34, -8, 16, 16);
  });
  // The round shade: dark at the two sides of the bottle, over the glass and the paper.
  const round = context.createLinearGradient(0, -14, 0, 14);
  round.addColorStop(0, "rgba(0, 0, 0, 0.35)");
  round.addColorStop(0.3, "rgba(0, 0, 0, 0)");
  round.addColorStop(0.6, "rgba(0, 0, 0, 0)");
  round.addColorStop(1, "rgba(0, 0, 0, 0.5)");
  context.fillStyle = round;
  context.fillRect(-62, -15, 120, 30);
  context.restore();
  // The shine of the glass: a soft light stripe along the top.
  stroke(context, hsl(36, 40, 86, 0.28), 2.6, () => {
    context.moveTo(-54, -7);
    context.lineTo(-48, -7.5);
    context.moveTo(-4, -8);
    context.lineTo(14, -8.5);
    context.moveTo(36, -3.6);
    context.lineTo(48, -3.6);
  });
  // The crown cap.
  fill(
    context,
    glow(context, { x: 57, y: -3 }, 0, 9, [toneColor(metal, 12), toneColor(metal, -10)]),
    () => {
      traceRounded(
        context,
        [
          { x: 53, y: -7.5 },
          { x: 60, y: -7.5 },
          { x: 60, y: 7.5 },
          { x: 53, y: 7.5 },
        ],
        2,
      );
    },
  );
  stroke(context, toneColor(metal, -18, 0.6), 0.8, () => {
    for (let rib = -6; rib <= 6; rib += 2) {
      context.moveTo(53.5, rib);
      context.lineTo(55.5, rib);
    }
  });
}

/** Adds the outline of a crown cap of a bottle, with its teeth, to the path. */
function traceCap(context: Context, center: Point, radius: number): void {
  for (let tooth = 0; tooth <= 42; tooth++) {
    const angle = (tooth / 42) * FULL;
    const reach = tooth % 2 === 0 ? radius : radius * 0.88;
    const point = {
      x: center.x + Math.cos(angle) * reach,
      y: center.y + Math.sin(angle) * reach,
    };
    if (tooth === 0) context.moveTo(point.x, point.y);
    else context.lineTo(point.x, point.y);
  }
  context.closePath();
}

/** The colors of the crown caps. */
const CAP_TONES: Tone[] = [
  { hue: 210, saturation: 6, lightness: 58 },
  { hue: 140, saturation: 24, lightness: 30 },
  { hue: 214, saturation: 26, lightness: 34 },
];

/** Paints three crown caps of beer bottles that lie in the grass, each of its own color. */
function paintCaps(context: Context, random: () => number): void {
  for (const tone of CAP_TONES) {
    const at = { x: between(random, -18, 18), y: between(random, -18, 18) };
    fill(context, lit(context, tone, at, 7, 8), () => {
      traceCap(context, at, 7);
    });
    stroke(context, toneColor(tone, -14, 0.7), 1, () => {
      traceOval(context, at, 4.6, 4.6, 0, 0);
    });
  }
}

/**
 * Paints a crate of beer from above: a dark green crate with 20 places in rows of 4 and 5, a slot to grip at each
 * short end, and bottles in it. Of most bottles, the camera sees the cap. Some places are empty: the bottles lie on
 * the blankets.
 */
function paintCrate(context: Context, random: () => number): void {
  const { crate, beer } = FOOD_TONES;
  fill(context, lit(context, crate, { x: 0, y: 0 }, 90, 5), () => {
    traceRounded(context, box(170, 132), 10);
  });
  fill(context, toneColor(crate, -10), () => {
    traceRounded(context, box(150, 118), 6);
  });
  // The slots to grip the crate.
  fill(context, toneColor(crate, -14), () => {
    traceRounded(
      context,
      box(8, 40).map((corner) => ({ x: corner.x - 79, y: corner.y })),
      4,
    );
    traceRounded(
      context,
      box(8, 40).map((corner) => ({ x: corner.x + 79, y: corner.y })),
      4,
    );
  });
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 5; column++) {
      const at = { x: -60 + column * 30, y: -45 + row * 30 };
      stroke(context, toneColor(crate, 6, 0.6), 2, () => {
        context.rect(at.x - 14, at.y - 14, 28, 28);
      });
      if (random() < 0.25) {
        fill(context, hsl(150, 30, 6), () => {
          traceOval(context, at, 11, 11, 0, 0);
        });
        continue;
      }
      // The shoulder of the bottle in brown glass, and its cap.
      fill(context, lit(context, beer, at, 12, 10), () => {
        traceOval(context, at, 12, 12, 0, 0);
      });
      const cap = turnOf(CAP_TONES, row + column, FOOD_TONES.metal);
      fill(context, lit(context, cap, at, 6.5, 8), () => {
        traceCap(context, at, 6.5);
      });
    }
  }
}

/**
 * Paints a baguette from above, along x: a long loaf with thin round ends, a crust that is light on its round top and
 * dark at its sides, open cuts that show the pale crumb, and a little flour.
 */
function paintBaguette(context: Context, random: () => number): void {
  const { bread, crust, flesh } = FOOD_TONES;
  const loaf = () => {
    context.moveTo(-76, 0);
    context.bezierCurveTo(-75, -11, -62, -16, -46, -16);
    context.lineTo(46, -16);
    context.bezierCurveTo(62, -16, 75, -11, 76, 0);
    context.bezierCurveTo(75, 11, 62, 16, 46, 16);
    context.lineTo(-46, 16);
    context.bezierCurveTo(-62, 16, -75, 11, -76, 0);
    context.closePath();
  };
  const top = context.createLinearGradient(0, -16, 0, 16);
  top.addColorStop(0, toneColor(crust, -8));
  top.addColorStop(0.3, toneColor(bread, 0));
  top.addColorStop(0.55, toneColor(crust, 4));
  top.addColorStop(1, toneColor(crust, -12));
  fill(context, top, loaf);
  // The cuts: the crust opened in the oven, and the pale crumb shows. Each cut has a dark lip below it.
  for (const x of [-48, -18, 12, 42]) {
    const center = { x, y: -1 };
    fill(context, toneColor(crust, -10, 0.7), () => {
      traceOval(context, { x: center.x + 1, y: center.y + 2.2 }, 14, 4.6, -0.45, 0);
    });
    fill(context, toneColor(flesh, -6), () => {
      traceOval(context, center, 13, 3.6, -0.45, 0);
    });
    fill(context, toneColor(bread, 10, 0.6), () => {
      traceOval(context, { x: center.x - 2, y: center.y - 1 }, 8, 1.4, -0.45, 0);
    });
  }
  // A little flour on the crust.
  fill(context, hsl(40, 20, 84, 0.3), () => {
    for (let dot = 0; dot < 40; dot++) {
      traceOval(
        context,
        { x: between(random, -66, 66), y: between(random, -10, 10) },
        between(random, 0.8, 2),
        between(random, 0.6, 1.4),
        random(),
        0,
      );
    }
  });
}

/**
 * Paints a picnic basket of wicker from above. One of its two flaps is open: it lies flat on the blanket beside the
 * basket. In the open half, a cloth and a loaf of bread show. A handle goes over the basket.
 */
function paintBasket(context: Context, random: () => number): void {
  const { wicker, wood, napkin } = FOOD_TONES;
  const long = 230;
  const wide = 150;
  // The weave: rows of short strands that go over and under.
  const weave = (left: number, top: number, width: number, height: number) => {
    fill(context, toneColor(wicker, -6), () => {
      traceRounded(
        context,
        [
          { x: left, y: top },
          { x: left + width, y: top },
          { x: left + width, y: top + height },
          { x: left, y: top + height },
        ],
        10,
      );
    });
    const rows = Math.round(height / 9);
    const columns = Math.round(width / 14);
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const center = {
          x: left + (column + 0.5 + (row % 2) * 0.5) * (width / columns),
          y: top + (row + 0.5) * (height / rows),
        };
        if (center.x > left + width - 4) continue;
        fill(context, toneColor(wicker, between(random, -2, 5)), () => {
          traceOval(context, center, 6, 3.4, 0, 0);
        });
      }
    }
  };
  // The open flap, flat on the blanket below the basket.
  weave(-long / 2 + 6, wide / 2 + 4, long - 12, wide / 2 - 8);
  // The body: its open half shows the inside.
  fill(context, toneColor(wicker, -20), () => {
    traceRounded(context, box(long, wide), 14);
  });
  fill(context, hsl(214, 18, 30), () => {
    traceRounded(
      context,
      [
        { x: -long / 2 + 12, y: 2 },
        { x: long / 2 - 12, y: 2 },
        { x: long / 2 - 12, y: wide / 2 - 12 },
        { x: -long / 2 + 12, y: wide / 2 - 12 },
      ],
      8,
    );
  });
  stroke(context, hsl(40, 14, 48, 0.45), 3, () => {
    for (let x = -long / 2 + 24; x < long / 2 - 12; x += 22) {
      context.moveTo(x, 4);
      context.lineTo(x, wide / 2 - 14);
    }
  });
  // A baguette in the open half.
  context.save();
  context.translate(10, wide / 4);
  context.rotate(-0.12);
  paintBaguette(context, random);
  context.restore();
  fill(context, toneColor(napkin, 0, 0.9), () => {
    traceRounded(
      context,
      box(36, 36).map((corner) => ({ x: corner.x - 80, y: corner.y + 36 })),
      6,
    );
  });
  // The closed flap over the other half, and the rim of the basket.
  weave(-long / 2, -wide / 2, long, wide / 2 + 2);
  stroke(context, toneColor(wicker, -16), 7, () => {
    traceRounded(context, box(long, wide), 14);
  });
  // The handle: a bent bar of wood over the basket, with its shade.
  stroke(context, hsl(30, 30, 6, 0.4), 12, () => {
    context.moveTo(-long * 0.38, 8);
    context.quadraticCurveTo(0, -wide * 0.32, long * 0.38, 8);
  });
  stroke(context, toneColor(wood, 6), 10, () => {
    context.moveTo(-long * 0.38, 0);
    context.quadraticCurveTo(0, -wide * 0.42, long * 0.38, 0);
  });
  stroke(context, toneColor(wood, 20, 0.5), 2.4, () => {
    context.moveTo(-long * 0.34, -4);
    context.quadraticCurveTo(0, -wide * 0.45, long * 0.34, -4);
  });
}

/**
 * Paints one thing of the picnic, in its own units: its middle is at (0, 0). `nth` counts the things of one kind:
 * the sandwiches, the cakes, the cups and the food boxes take turns in their looks.
 */
export function paintThing(
  context: Context,
  random: () => number,
  kind: ThingKind,
  nth: number,
): void {
  switch (kind) {
    case "basket":
      paintBasket(context, random);
      return;
    case "crate":
      paintCrate(context, random);
      return;
    case "sandwich":
      paintSandwich(context, random, nth);
      return;
    case "cake":
      paintCake(context, random, nth);
      return;
    case "grapes":
      paintGrapes(context, random);
      return;
    case "box":
      paintFoodBox(context, random, nth);
      return;
    case "cup":
      paintCup(context, random, nth);
      return;
    case "bottle":
      paintBottle(context);
      return;
    case "napkin":
      paintNapkin(context, random);
      return;
    case "apple":
      paintApple(context, random, nth);
      return;
    case "cutlery":
      paintCutlery(context, random);
      return;
    case "caps":
      paintCaps(context, random);
      return;
    case "core":
      paintCore(context, FOOD_TONES.apple);
      return;
  }
}
