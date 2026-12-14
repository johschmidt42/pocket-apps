import { ROACH_COURT, ROACH_KING, ROACH_STEAM } from "../content/roachking.ts";
import { CLOAK_PICTURE, CROWN_PICTURE } from "../models/roachking-parts.ts";
import { COPPER, paintCollar, paintGauge, paintPipe, PIPE_IRON } from "./cellar-boiler-things.ts";
import {
  ORIGIN,
  paintRivets,
  paintShade,
  ovalOutline,
  shade,
  type Context,
} from "./cellar-form-kit.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { between, blob, hsl, toneColor, type Point } from "./paint-shapes.ts";
import { at } from "./picnic-form-kit.ts";

/**
 * The painted pictures of the Cockroach King (`models/roachking.ts`, `roachking-hall-view.ts`, `roachking-things-view.ts`): his
 * crown cork, his bag of chips, his boiler with its pipes, the ball at the cord of the lamp, his fish bones, his moldy
 * potatoes and the signs of his curses. Nothing on the floor is pink or golden. y goes down here.
 */

const OUTLINE = "#1a0d10";
/** Pixels for one unit of the figure: it is 3.2 times as large in the field. */
const FIGURE_SCALE = 8;

/** His crown: a bent crown cork of dull silver, with its points up and a red stripe, as a crown in a picture book. */
export function paintCrownCork(): HTMLCanvasElement {
  const { width, height } = CROWN_PICTURE;
  return canvasOf(width, height, FIGURE_SCALE, (context) => {
    const points = 7;
    const half = width / 2 - 2;
    // The rim with its points stands up. One point is bent.
    const top = Array.from({ length: points * 2 + 1 }, (_, step) => {
      const part = step / (points * 2);
      const x = -half + part * 2 * half;
      const up = step % 2 === 0 ? -7.2 : -2.4;
      const bow = -1.6 * Math.sin(part * Math.PI);
      return { x: x * 1.06, y: up + bow + (step === 10 ? 2.4 : 0) };
    });
    const low = Array.from({ length: 9 }, (_, step) => {
      const part = 1 - step / 8;
      const x = (-half + part * 2 * half) * 0.78;
      return { x, y: 4.6 + 2.6 * Math.sin(part * Math.PI) };
    });
    const body = () => {
      traceLine(context, [...top, ...low], 0, true);
    };
    stroke(context, OUTLINE, 2.6, body);
    const metal = context.createLinearGradient(-half, 0, half, 0);
    for (const [part, light] of [
      [0, 46],
      [0.16, 70],
      [0.3, 84],
      [0.46, 62],
      [0.62, 74],
      [0.8, 52],
      [1, 36],
    ] as const)
      metal.addColorStop(part, hsl(208, 9, light));
    fill(context, metal, body);
    context.save();
    context.beginPath();
    body();
    context.clip();
    // The folds of the rim: each point is a ridge.
    for (let fold = 0; fold < points * 2; fold++) {
      const from = top[fold];
      if (from === undefined) continue;
      stroke(context, hsl(212, 14, fold % 2 === 0 ? 30 : 96, 0.42), 0.8, () => {
        context.moveTo(from.x, from.y);
        context.lineTo(from.x * 0.76, 5.4);
      });
    }
    // The stripe of the brewery.
    stroke(context, hsl(4, 58, 41), 2.6, () => {
      context.moveTo(-half, 1.8);
      context.quadraticCurveTo(0, 6.6, half, 1.8);
    });
    stroke(context, hsl(30, 30, 88, 0.75), 0.7, () => {
      context.moveTo(-half, 0.1);
      context.quadraticCurveTo(0, 4.9, half, 0.1);
    });
    context.restore();
    // A glint on one point.
    fill(context, "rgba(255,255,255,0.85)", () => {
      traceOval(context, { x: -6.4, y: -3.2 }, 0.8, 2, 0.3, 0);
    });
  });
}

/** His cloak: a torn bag of chips. Blue foil with folds, a silver inside at its torn hem, and a picture of chips on it. */
export function paintCloak(): HTMLCanvasElement {
  const { width, height } = CLOAK_PICTURE;
  return canvasOf(width, height, FIGURE_SCALE, (context) => {
    // The collar is at his neck and the torn hem over his back part: his front is at the low end of the picture.
    context.rotate(Math.PI);
    const random = cosmeticRandom(5512);
    const top = -height / 2 + 4;
    const low = height / 2 - 5;
    const neck = 12;
    const wide = width / 2 - 3;
    /** The right edge of the cloak at the part `part` of its length. */
    const edge = (part: number) =>
      neck + (wide - neck) * Math.sin(Math.min(part * 1.25, 1) * 1.45) + 1.2 * Math.sin(part * 9);
    const steps = 12;
    const side = (sign: number) =>
      Array.from({ length: steps + 1 }, (_, step) => ({
        x: sign * edge(step / steps),
        y: top + (low - 4 - top) * (step / steps),
      }));
    // The torn hem: big and small teeth.
    const hem: Point[] = Array.from({ length: 15 }, (_, tooth) => {
      const part = tooth / 14;
      const x = edge(1) * (1 - 2 * part);
      const bow = 4 * Math.sin(part * Math.PI);
      return { x, y: low + bow - 5 + (tooth % 2 === 0 ? between(random, 2, 4.6) : -3.4) };
    });
    const collar: Point[] = Array.from({ length: 7 }, (_, step) => ({
      x: -neck + (step / 6) * 2 * neck,
      y: top + (step % 2 === 0 ? 1.4 : -2),
    }));
    const outline = [...collar, ...side(1), ...hem, ...side(-1).reverse()];
    const body = () => {
      traceLine(context, outline, 0, true);
    };
    stroke(context, OUTLINE, 3, body);
    const foil = context.createLinearGradient(-wide, 0, wide, 0);
    for (const [part, light] of [
      [0, 20],
      [0.14, 36],
      [0.26, 50],
      [0.36, 33],
      [0.5, 44],
      [0.64, 30],
      [0.78, 46],
      [0.9, 27],
      [1, 15],
    ] as const)
      foil.addColorStop(part, hsl(214, 66, light));
    fill(context, foil, body);
    context.save();
    context.beginPath();
    body();
    context.clip();
    // Deep folds from the neck to the hem, each with a light side.
    for (let fold = 0; fold < 9; fold++) {
      const lean = -1 + (fold / 8) * 2 + between(random, -0.08, 0.08);
      const trace = (by: number) => () => {
        context.moveTo(lean * neck * 0.9 + by, top);
        context.quadraticCurveTo(lean * wide * 0.8 + by, -4, lean * wide * 1.02 + by, low + 4);
      };
      stroke(context, hsl(220, 72, 13, 0.6), between(random, 1.4, 2.6), trace(0));
      stroke(context, hsl(205, 80, 78, 0.5), between(random, 0.5, 1.1), trace(1.7));
    }
    // Crinkles of the foil: short light and dark scratches.
    for (let mark = 0; mark < 46; mark++) {
      const from = { x: between(random, -wide, wide), y: between(random, top, low) };
      const angle = between(random, 0, FULL);
      const long = between(random, 1.6, 4.6);
      stroke(context, hsl(208, 80, mark % 2 === 0 ? 84 : 14, 0.3), 0.5, () => {
        context.moveTo(from.x, from.y);
        context.lineTo(from.x + Math.cos(angle) * long, from.y + Math.sin(angle) * long);
      });
    }
    // The picture of the bag: a white swoosh, a red round label, and three chips.
    const label = { x: 1, y: 5.5 };
    fill(context, hsl(210, 24, 92), () => {
      traceOval(context, label, 15.4, 11.4, -0.1, 0);
    });
    fill(context, hsl(6, 66, 43), () => {
      traceOval(context, label, 13.8, 9.8, -0.1, 0);
    });
    for (const [x, y, size, turn] of [
      [-5, 5.8, 5, 0.5],
      [6, 4.4, 5.4, -0.4],
      [1, 9, 4.8, 0.1],
    ] as const) {
      at(context, { x, y }, turn, () => {
        fill(context, hsl(28, 48, 34), () => {
          traceOval(context, { x: 0.3, y: 0.6 }, size, size * 0.74, 0, 0);
        });
        fill(context, hsl(35, 46, 66), () => {
          traceOval(context, ORIGIN, size, size * 0.72, 0, 0);
        });
        stroke(context, hsl(30, 44, 48, 0.8), 0.5, () => {
          context.moveTo(-size * 0.6, -0.4);
          context.quadraticCurveTo(0, -size * 0.36, size * 0.6, 0.3);
        });
      });
    }
    // The silver inside shows where the hem turns over.
    const hemTop = hem.map(({ x, y }, index) => ({
      x: x * 0.97,
      y: y - (index % 2 === 0 ? 6.4 : 2.6),
    }));
    fill(context, hsl(206, 12, 74), () => {
      traceLine(
        context,
        [...hem.map(({ x, y }) => ({ x, y: y + 3 })), ...hemTop.reverse()],
        0,
        true,
      );
    });
    stroke(context, hsl(214, 24, 30, 0.75), 0.7, () => {
      traceLine(context, hemTop, 0);
    });
    stroke(context, hsl(0, 0, 100, 0.6), 0.5, () => {
      traceLine(
        context,
        hemTop.map(({ x, y }) => ({ x, y: y + 1.1 })),
        0,
      );
    });
    // Grease spots, and the soft dark of its sides.
    for (let spot = 0; spot < 4; spot++) {
      const center = { x: between(random, -18, 18), y: between(random, -16, 18) };
      fill(context, hsl(222, 60, 10, 0.2), () => {
        traceBlob(context, blob(random, center, between(random, 2, 3.8), 0.25, 8), 0);
      });
    }
    context.restore();
  });
}

/** The strip of his hall at the top: the boiler and the pipe with the holes of his court and its valves. */
export const HALL_TOP = { width: 1680, height: 260, y: 372 };
/** A pipe at a side of his hall, with its valves. */
export const HALL_SIDE = { width: 110, height: 940, x: 742 };
const PIPE = 46;
const HALL_SCALE = 1.4;

/** A short nozzle that looks in the direction `angle` (y down), with a rust red ring: here the steam comes out. */
function paintNozzle(context: Context, place: Point, angle: number): void {
  at(context, place, angle, () => {
    const body = () => {
      context.roundRect(-16, -13, 34, 26, 5);
    };
    stroke(context, OUTLINE, 5, body);
    const light = context.createLinearGradient(0, -13, 0, 13);
    light.addColorStop(0, hsl(208, 9, 56));
    light.addColorStop(0.35, hsl(208, 8, 68));
    light.addColorStop(1, hsl(212, 12, 26));
    fill(context, light, body);
    const ring = () => {
      context.roundRect(10, -19, 11, 38, 4);
    };
    stroke(context, OUTLINE, 4, ring);
    fill(context, hsl(9, 48, 36), ring);
    fill(context, hsl(14, 56, 52), () => {
      context.roundRect(12, -16, 3, 24, 1.5);
    });
    fill(context, hsl(230, 30, 5), () => {
      traceOval(context, { x: 21, y: 0 }, 3.4, 11, 0, 0);
    });
  });
}

/** An open flange under the pipe: a thick ring around a dark hole. A file of the court comes out of it. */
function paintHole(context: Context, place: Point): void {
  at(context, place, 0, () => {
    const oval = (wide: number, high: number) => () => {
      traceOval(context, ORIGIN, wide, high, 0, 0);
    };
    paintShade(context, ovalOutline(33, 22), 12, 0.7);
    fill(context, OUTLINE, oval(35, 24));
    fill(
      context,
      glow(context, { x: -10, y: -12 }, 0, 50, [hsl(20, 34, 60), hsl(19, 42, 40), hsl(16, 46, 20)]),
      oval(32, 21),
    );
    paintRivets(
      context,
      [0, 1, 2, 3, 4, 5].map((index) => ({
        x: Math.cos((index / 6) * FULL + 0.5) * 27.4,
        y: Math.sin((index / 6) * FULL + 0.5) * 17,
      })),
      2.6,
      PIPE_IRON,
    );
    fill(context, hsl(230, 40, 4), oval(22.5, 13.4));
    stroke(context, hsl(22, 40, 62, 0.5), 2, () => {
      context.ellipse(0, 0, 23.4, 14.4, 0, 0.3, 2.7);
    });
  });
}

/** The big boiler: a round iron body with rivets, its belly with the door of the fire, gauges and dents. */
function paintBoiler(context: Context): void {
  const { x, y, radius } = ROACH_KING.boiler;
  const random = cosmeticRandom(771);
  // From field units to the units of this picture.
  at(context, { x, y: HALL_TOP.y - y }, 0, () => {
    const disc = (part: number) => () => {
      traceOval(context, ORIGIN, radius * part, radius * part, 0, 0);
    };
    paintShade(context, ovalOutline(radius), 44, 0.9);
    fill(context, OUTLINE, disc(1.025));
    fill(
      context,
      glow(context, { x: -70, y: 10 }, 0, radius * 1.5, [
        hsl(206, 13, 50),
        hsl(208, 12, 36),
        hsl(214, 16, 22),
        hsl(222, 24, 11),
      ]),
      disc(1),
    );
    for (const part of [0.94, 0.6]) {
      stroke(context, hsl(220, 22, 10, 0.8), 5, disc(part));
      stroke(context, hsl(204, 16, 66, 0.35), 2, () => {
        context.arc(0, 2.5, radius * part, 0.25, Math.PI - 0.25);
      });
    }
    const ring = (part: number, count: number) =>
      Array.from({ length: count }, (_, index) => ({
        x: Math.cos((index / count) * FULL) * radius * part,
        y: Math.sin((index / count) * FULL) * radius * part,
      }));
    paintRivets(context, ring(0.87, 34), 4.4, PIPE_IRON);
    // Rust that ran down from the rivets.
    for (const { x: from, y: high } of ring(0.87, 17)) {
      if (high < 20) continue;
      fill(context, hsl(15, 46, 24, between(random, 0.15, 0.4)), () => {
        traceOval(context, { x: from, y: high + 8 }, 3, between(random, 7, 14), 0, 0);
      });
    }
    // The door of the fire: an iron frame, and the glow between its bars.
    at(context, { x: 0, y: 118 }, 0, () => {
      const door = (grow: number) => () => {
        context.roundRect(-50 - grow, -25 - grow, 100 + grow * 2, 50 + grow * 2, 20);
      };
      fill(context, OUTLINE, door(9));
      fill(context, hsl(212, 12, 30), door(6));
      stroke(context, hsl(206, 16, 62, 0.6), 2, () => {
        context.roundRect(-54, -29, 108, 58, 22);
      });
      fill(
        context,
        glow(context, { x: 0, y: 8 }, 0, 60, [
          hsl(34, 96, 64),
          hsl(22, 94, 48),
          hsl(10, 84, 28),
          hsl(8, 70, 12),
        ]),
        door(0),
      );
      for (let bar = -3; bar <= 3; bar++) {
        stroke(context, OUTLINE, 8.5, () => {
          context.moveTo(bar * 14, -23);
          context.lineTo(bar * 14, 23);
        });
        stroke(context, hsl(20, 24, 30), 3.4, () => {
          context.moveTo(bar * 14 - 1.5, -21);
          context.lineTo(bar * 14 - 1.5, 21);
        });
      }
    });
    at(context, { x: -104, y: 92 }, 0, () => {
      paintGauge(context, 24, -0.4);
    });
    at(context, { x: 104, y: 92 }, 0, () => {
      paintGauge(context, 24, 0.5);
    });
  });
}

/** The way of the pipe over the field, and the ones at the sides, in the units of their own pictures. */
const topPipe = (): Point[] => [
  { x: -HALL_TOP.width / 2 - 20, y: HALL_TOP.y - ROACH_COURT.pipeY - 22 },
  { x: HALL_TOP.width / 2 + 20, y: HALL_TOP.y - ROACH_COURT.pipeY - 22 },
];
const SIDE_END = HALL_SIDE.height / 2 - 34;
const sidePipe = (): Point[] => [
  { x: 0, y: -HALL_SIDE.height / 2 - 20 },
  { x: 0, y: SIDE_END },
];

function shadeOfPipe(context: Context, points: Point[]): void {
  for (let step = 0; step < 7; step++) {
    stroke(context, shade(0.12), PIPE + 22 - step * 5, () => {
      traceLine(
        context,
        points.map(({ x, y }) => ({ x: x + 9, y: y + 15 })),
        0,
      );
    });
  }
  stroke(context, OUTLINE, PIPE + 7, () => {
    traceLine(context, points, 0);
  });
}

export function paintHallTop(): HTMLCanvasElement {
  const { width, height, y } = HALL_TOP;
  return canvasOf(width, height, HALL_SCALE, (context) => {
    const pipe = topPipe();
    shadeOfPipe(context, pipe);
    paintPipe(context, cosmeticRandom(91), pipe, PIPE, COPPER);
    const high = pipe[0]?.y ?? 0;
    for (const x of [-760, -365, 365, 760]) {
      at(context, { x, y: high }, 0, () => {
        paintCollar(context, PIPE, COPPER);
      });
    }
    for (const x of ROACH_COURT.lanes) paintHole(context, { x, y: y - ROACH_COURT.pipeY });
    for (const valve of ROACH_STEAM.valves) {
      if (valve.y > 300) paintNozzle(context, { x: valve.x, y: y - valve.y }, -valve.angle);
    }
    paintBoiler(context);
  });
}

/** The pipe at the left side (-1) or at the right side (1). */
export function paintHallSide(side: number): HTMLCanvasElement {
  const { width, height, x } = HALL_SIDE;
  return canvasOf(width, height, HALL_SCALE, (context) => {
    const pipe = sidePipe();
    // At its low end, the pipe goes into the floor through a round flange. It shows while the hall comes into the field.
    at(context, { x: 0, y: SIDE_END }, 0, () => {
      const iron = side < 0 ? PIPE_IRON : COPPER;
      paintShade(context, ovalOutline(33), 8, 0.6);
      fill(context, OUTLINE, () => {
        traceOval(context, ORIGIN, 33, 33, 0, 0);
      });
      fill(context, toneColor(iron, -10), () => {
        traceOval(context, ORIGIN, 29.5, 29.5, 0, 0);
      });
    });
    shadeOfPipe(context, pipe);
    paintPipe(context, cosmeticRandom(95 + side), pipe, PIPE, side < 0 ? PIPE_IRON : COPPER);
    for (const y of [-250, 60, 300]) {
      at(context, { x: 0, y: y + side * 24 }, Math.PI / 2, () => {
        paintCollar(context, PIPE, side < 0 ? PIPE_IRON : COPPER);
      });
    }
    for (const valve of ROACH_STEAM.valves) {
      if (valve.y < 300 && valve.x * side > 0)
        paintNozzle(context, { x: valve.x - side * x, y: -valve.y }, -valve.angle);
    }
  });
}

/** The red glow of the hot pipes and of the boiler (phase 3): the same shapes, only as light. */
function paintHeat(context: Context, pipe: Point[]): void {
  for (const [width, color] of [
    [PIPE + 34, "rgba(150,28,6,0.16)"],
    [PIPE + 14, "rgba(190,40,8,0.24)"],
    [PIPE - 6, "rgba(225,66,14,0.34)"],
    [PIPE - 24, "rgba(255,120,40,0.4)"],
  ] as const) {
    stroke(context, color, width, () => {
      traceLine(context, pipe, 0);
    });
  }
}

export function paintHotTop(): HTMLCanvasElement {
  const { width, height } = HALL_TOP;
  return canvasOf(width, height, 0.5, (context) => {
    paintHeat(context, topPipe());
    const { x, y, radius } = ROACH_KING.boiler;
    const middle = { x, y: HALL_TOP.y - y };
    fill(
      context,
      glow(context, middle, 0, radius * 1.2, [
        "rgba(150,30,6,0.25)",
        "rgba(230,70,16,0.6)",
        "rgba(255,110,36,0.75)",
        "rgba(150,28,6,0.25)",
        "rgba(150,28,6,0)",
      ]),
      () => {
        traceOval(context, middle, radius * 1.2, radius * 1.2, 0, 0);
      },
    );
  });
}

export function paintHotSide(): HTMLCanvasElement {
  return canvasOf(HALL_SIDE.width, HALL_SIDE.height, 0.5, (context) => {
    paintHeat(context, sidePipe());
  });
}

/** A dent that his body made in the boiler: a dark hollow with a light edge and cracks. */
export const DENT_PICTURE = 120;
export function paintDent(): HTMLCanvasElement {
  return canvasOf(DENT_PICTURE, DENT_PICTURE, 1.4, (context) => {
    const random = cosmeticRandom(33);
    fill(
      context,
      glow(context, { x: 0, y: -6 }, 0, 52, [
        "rgba(6,8,16,0.85)",
        "rgba(10,12,22,0.7)",
        "rgba(10,12,22,0)",
      ]),
      () => {
        traceBlob(context, blob(random, ORIGIN, 50, 0.12, 11), 0);
      },
    );
    stroke(context, "rgba(190,206,220,0.55)", 3, () => {
      context.arc(0, 4, 33, 0.35, Math.PI - 0.35);
    });
    for (const angle of [0.4, 1.7, 2.9, 4.4, 5.4]) {
      stroke(context, "rgba(6,8,14,0.8)", 2, () => {
        context.moveTo(Math.cos(angle) * 22, Math.sin(angle) * 22);
        context.lineTo(Math.cos(angle + 0.25) * 36, Math.sin(angle + 0.25) * 36);
        context.lineTo(Math.cos(angle + 0.1) * 50, Math.sin(angle + 0.1) * 50);
      });
    }
  });
}

/** The ball at the cord of the lamp: turned wood with a white band. The view makes it shine when the switch is ready. */
export const BALL_PICTURE = 72;
export function paintBall(): HTMLCanvasElement {
  return canvasOf(BALL_PICTURE, BALL_PICTURE, 3, (context) => {
    const disc = (radius: number) => () => {
      traceOval(context, { x: 0, y: 4 }, radius, radius, 0, 0);
    };
    fill(context, OUTLINE, () => {
      context.roundRect(-8, -30, 16, 18, 5);
    });
    fill(context, hsl(206, 10, 66), () => {
      context.roundRect(-5, -27, 10, 12, 3);
    });
    fill(context, OUTLINE, disc(25.5));
    fill(
      context,
      glow(context, { x: -7, y: -5 }, 0, 34, ["#ffffff", "#dfeef6", "#9dbfd2", "#5a7f97"]),
      disc(22),
    );
    context.save();
    context.beginPath();
    disc(22)();
    context.clip();
    stroke(context, "#b8372c", 8, () => {
      context.moveTo(-26, 3);
      context.quadraticCurveTo(0, 14, 26, 3);
    });
    stroke(context, "rgba(255,255,255,0.35)", 2, () => {
      context.moveTo(-26, -1);
      context.quadraticCurveTo(0, 10, 26, -1);
    });
    context.restore();
    fill(context, "rgba(255,255,255,0.9)", () => {
      traceOval(context, { x: -8, y: -5 }, 5, 3.2, -0.5, 0);
    });
  });
}

/** A fish bone: the head with a crossed eye, the spine with its bones, and the tail. A pink rim: it hurts. */
export const BONE_PICTURE = { width: 110, height: 60 };
export function paintFishBone(): HTMLCanvasElement {
  return canvasOf(BONE_PICTURE.width, BONE_PICTURE.height, 2.4, (context) => {
    const spine: Point[] = [
      { x: -22, y: 0 },
      { x: 30, y: 0 },
    ];
    const ribs = [-14, -4, 6, 16].map((x, index) => ({ x, high: 17 - index * 2.6 }));
    const lines = () => {
      traceLine(context, spine, 0);
      for (const { x, high } of ribs) {
        context.moveTo(x + 5, -high);
        context.quadraticCurveTo(x - 3, 0, x + 5, high);
      }
    };
    const solid = () => {
      // The head.
      context.moveTo(-48, 2);
      context.quadraticCurveTo(-38, -18, -20, -13);
      context.quadraticCurveTo(-15, 0, -20, 13);
      context.quadraticCurveTo(-38, 17, -48, 2);
      // The tail.
      context.moveTo(28, 0);
      context.quadraticCurveTo(40, -6, 47, -16);
      context.quadraticCurveTo(42, 0, 47, 16);
      context.quadraticCurveTo(40, 6, 28, 0);
    };
    for (const [color, more] of [
      ["#ff4f93", 11],
      [OUTLINE, 5.4],
      ["#f4ead2", 0],
    ] as const) {
      stroke(context, color, 4.6 + more, lines);
      if (more > 0) stroke(context, color, more, solid);
      fill(context, color, solid);
    }
    stroke(context, "#b9a684", 1.6, () => {
      context.moveTo(-21, 3);
      context.lineTo(29, 2);
    });
    // The eye is a cross: this fish is very dead.
    stroke(context, OUTLINE, 3, () => {
      for (const way of [-1, 1]) {
        context.moveTo(-35, -5 * way - 2);
        context.lineTo(-27, 3 * way - 2);
      }
    });
    stroke(context, OUTLINE, 2, () => {
      context.moveTo(-45, 4);
      context.quadraticCurveTo(-38, 5, -33, 9);
    });
  });
}

/** A moldy potato: brown, with eyes, a green fur of mold and an angry sprout. A pink rim: it hurts. */
export const POTATO_PICTURE = 84;
export function paintPotato(): HTMLCanvasElement {
  return canvasOf(POTATO_PICTURE, POTATO_PICTURE, 2.6, (context) => {
    const random = cosmeticRandom(64);
    const shape = blob(random, ORIGIN, 31, 0.11, 9, 0.82, 0.3);
    const body = () => {
      traceBlob(context, shape, 0);
    };
    const sprouts = () => {
      context.moveTo(14, -20);
      context.quadraticCurveTo(22, -34, 34, -30);
      context.moveTo(-22, -14);
      context.quadraticCurveTo(-34, -20, -32, -32);
    };
    stroke(context, "#ff4f93", 13, body);
    stroke(context, "#ff4f93", 14, sprouts);
    stroke(context, OUTLINE, 7, body);
    stroke(context, OUTLINE, 8.5, sprouts);
    stroke(context, "#d9c8e6", 4, sprouts);
    fill(
      context,
      glow(context, { x: -9, y: -10 }, 0, 46, ["#c99a63", "#a8753f", "#7a4d28", "#4f2f1a"]),
      body,
    );
    context.save();
    context.beginPath();
    body();
    context.clip();
    for (let spot = 0; spot < 3; spot++) {
      const center = [
        { x: 15, y: 12 },
        { x: -17, y: 4 },
        { x: 4, y: -20 },
      ][spot];
      if (center === undefined) continue;
      const size = 12 - spot * 1.5;
      fill(context, "#3f5a3c", () => {
        traceBlob(context, blob(random, center, size + 2, 0.2, 12), 0);
      });
      fill(context, "#8fae8a", () => {
        traceBlob(context, blob(random, center, size, 0.24, 12), 0);
      });
      fill(context, "#d5e3cf", () => {
        for (let tuft = 0; tuft < 9; tuft++) {
          const angle = between(random, 0, FULL);
          const far = between(random, 0, size * 0.8);
          const at_ = { x: center.x + Math.cos(angle) * far, y: center.y + Math.sin(angle) * far };
          traceOval(context, at_, 1.6, 1.6, 0, 0);
        }
      });
    }
    for (const [x, y] of [
      [-4, 8],
      [12, -7],
      [-12, -10],
    ] as const) {
      fill(context, "#3d2413", () => {
        traceOval(context, { x, y }, 3.4, 2, 0.4, 0);
      });
    }
    context.restore();
    fill(context, "rgba(255,240,215,0.6)", () => {
      traceOval(context, { x: -12, y: -14 }, 7, 3, -0.6, 0);
    });
  });
}

/** The signs over his head in a bubble: a curse (lightning, spiral, star, skull), or a question. */
export const SIGN_PICTURE = { width: 150, height: 92 };
export type Sign = "curse" | "question";

const spiral = (context: Context, center: Point, size: number) => () => {
  for (let step = 0; step <= 40; step++) {
    const part = step / 40;
    const angle = part * FULL * 2.3;
    const x = center.x + Math.cos(angle) * size * part;
    const y = center.y + Math.sin(angle) * size * part;
    if (step === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
};

const starAt = (center: Point, size: number): Point[] =>
  Array.from({ length: 10 }, (_, corner) => {
    const far = corner % 2 === 0 ? size : size * 0.42;
    const angle = (corner / 10) * FULL - FULL / 4;
    return { x: center.x + Math.cos(angle) * far, y: center.y + Math.sin(angle) * far };
  });

export function paintSign(sign: Sign): HTMLCanvasElement {
  const { width, height } = SIGN_PICTURE;
  return canvasOf(width, height, 2, (context) => {
    const cloud = () => {
      const bumps = 11;
      for (let bump = 0; bump <= bumps; bump++) {
        const angle = (bump / bumps) * FULL;
        const spiky = sign === "curse";
        const x = Math.cos(angle) * 64;
        const y = Math.sin(angle) * 33 - 5;
        if (bump === 0) {
          context.moveTo(x, y);
          continue;
        }
        const before = ((bump - 0.5) / bumps) * FULL;
        const far = spiky ? 0.8 : 1.2;
        context.quadraticCurveTo(
          Math.cos(before) * 64 * far,
          Math.sin(before) * 33 * far - 5,
          x,
          y,
        );
      }
      // The tip that points to his head.
      context.moveTo(-12, 22);
      context.lineTo(2, 43);
      context.lineTo(14, 22);
    };
    stroke(context, OUTLINE, 7, cloud);
    fill(context, "#f6f1e6", cloud);
    if (sign === "question") {
      stroke(context, "#2c5a86", 7, () => {
        context.moveTo(-11, -18);
        context.bezierCurveTo(-9, -32, 14, -32, 12, -16);
        context.bezierCurveTo(11, -8, 0, -8, 0, 2);
      });
      fill(context, "#2c5a86", () => {
        traceOval(context, { x: 0, y: 13 }, 4.4, 4.4, 0, 0);
      });
      stroke(context, "#7a6a9a", 3.4, spiral(context, { x: -36, y: -4 }, 12));
      stroke(context, "#7a6a9a", 3.4, spiral(context, { x: 36, y: -6 }, 12));
      return;
    }
    // Lightning, a spiral, a star and a skull: the word itself stays a secret.
    fill(context, "#c8362b", () => {
      traceLine(
        context,
        [
          { x: -44, y: -24 },
          { x: -30, y: -24 },
          { x: -36, y: -9 },
          { x: -27, y: -9 },
          { x: -45, y: 14 },
          { x: -40, y: -3 },
          { x: -49, y: -3 },
        ],
        0,
        true,
      );
    });
    stroke(context, "#3a4e7a", 3.6, spiral(context, { x: -12, y: -5 }, 13));
    fill(context, "#3a2a33", () => {
      traceLine(context, starAt({ x: 16, y: -8 }, 12), 0, true);
    });
    fill(context, "#2b2028", () => {
      traceOval(context, { x: 42, y: -9 }, 12, 11, 0, 0);
      context.roundRect(35, -3, 14, 11, 3);
    });
    fill(context, "#f6f1e6", () => {
      traceOval(context, { x: 37.4, y: -8 }, 3.4, 3.8, 0, 0);
      traceOval(context, { x: 46.6, y: -8 }, 3.4, 3.8, 0, 0);
      context.rect(39, 3, 1.6, 5);
      context.rect(43.4, 3, 1.6, 5);
    });
  });
}

/** The big lamp of his hall: the enamel shade of a factory lamp, seen from below at a slant, with its bulb. */
export const HALL_LAMP_PICTURE = 250;
export function paintHallLamp(): HTMLCanvasElement {
  return canvasOf(HALL_LAMP_PICTURE, HALL_LAMP_PICTURE, 1.6, (context) => {
    const disc =
      (radius: number, y = 0) =>
      () => {
        traceOval(context, { x: 0, y }, radius, radius * 0.94, 0, 0);
      };
    paintShade(context, ovalOutline(96), 22, 0.6);
    // The socket over the shade.
    const socket = () => {
      context.roundRect(-21, -118, 42, 44, 10);
    };
    stroke(context, OUTLINE, 7, socket);
    fill(context, toneColor(PIPE_IRON, 6), socket);
    fill(context, OUTLINE, disc(104));
    fill(
      context,
      glow(context, { x: -36, y: -44 }, 0, 170, [
        hsl(158, 26, 46),
        hsl(162, 32, 32),
        hsl(168, 40, 18),
      ]),
      disc(99),
    );
    // The white enamel inside of the shade.
    fill(context, OUTLINE, disc(85, 3));
    fill(
      context,
      glow(context, { x: 0, y: 4 }, 0, 88, ["#fffbe9", "#f2ecd9", "#c9c9c0", "#8d9290"]),
      disc(82, 3),
    );
    stroke(context, "rgba(40,52,58,0.35)", 2.4, disc(60, 3));
    // A chip in the enamel.
    fill(context, "#3a3230", () => {
      traceBlob(context, blob(cosmeticRandom(8), { x: 58, y: 50 }, 7, 0.3, 7), 0);
    });
    // The bulb in its cage.
    fill(context, OUTLINE, disc(34, 3));
    fill(
      context,
      glow(context, { x: -8, y: -6 }, 0, 40, ["#ffffff", "#fff4cf", "#f0d59a"]),
      disc(30, 3),
    );
    for (const turn of [0, 1, 2]) {
      stroke(context, OUTLINE, 4.4, () => {
        const angle = (turn / 3) * Math.PI + 0.3;
        context.moveTo(Math.cos(angle) * 44, Math.sin(angle) * 42 + 3);
        context.lineTo(-Math.cos(angle) * 44, -Math.sin(angle) * 42 + 3);
      });
    }
    stroke(context, OUTLINE, 5, disc(44, 3));
    stroke(context, "rgba(255,255,255,0.55)", 5, () => {
      context.arc(0, 0, 92, 3.6, 4.7);
    });
  });
}

/** The shadow of his flight: a fat body with four open wings. A pink rim: here he flies next. */
export const SHADOW_PICTURE = 320;
export function paintFlutterShadow(): HTMLCanvasElement {
  return canvasOf(SHADOW_PICTURE, SHADOW_PICTURE, 1, (context) => {
    const shape = (grow: number) => () => {
      traceOval(context, { x: 0, y: 4 }, 52 + grow, 78 + grow, 0, 0);
      for (const side of [-1, 1]) {
        context.moveTo(0, 0);
        traceOval(context, { x: side * 78, y: 22 }, 66 + grow, 30 + grow, side * 0.35, 0);
        context.moveTo(0, 0);
        traceOval(context, { x: side * 66, y: -22 }, 54 + grow, 22 + grow, side * -0.5, 0);
      }
    };
    // Soft edges: the same shape some times, each time smaller and stronger.
    for (let step = 0; step < 9; step++)
      fill(context, `rgba(255,46,136,${String(0.03 + step * 0.008)})`, shape(22 - step * 2.4));
    for (let step = 0; step < 6; step++) fill(context, "rgba(26,6,18,0.2)", shape(2 - step * 2.5));
  });
}
