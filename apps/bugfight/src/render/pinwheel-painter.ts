import { PINWHEEL } from "../content/pinwheel.ts";
import { sailAngle, sailHalf } from "../sim/pinwheel.ts";
import { canvasOf } from "./canvas-of.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { hsl, type Point } from "./paint-shapes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { blob } from "./paint-shapes.ts";

/**
 * The painted pictures of the toy pinwheel (`pinwheel-view.ts`), from above, on two sheets. The sails: one of brick red
 * card with cream dots, one of cream card with dull green stripes, their soft shadow, and the light rim of a sail that is
 * fast enough to hurt. The small things: the wooden hub, the top of the stick, a ring of air, a streak of wind, a dry
 * leaf, the curved arrow of a wind that comes, and a scrap of card. A sail turns: its own light is even, as a curled sheet
 * of card has, and the view makes it darker or lighter by its direction.
 */

type Context = CanvasRenderingContext2D;

export const SAIL_FRAMES = { red: 0, cream: 1, shadow: 2, rim: 3 } as const;
export const SAIL_FRAME_COUNT = 4;
/** Half the side of the picture of a sail, and the middle of the picture from the hub, for a sail with the turn 0. */
export const SAIL_HALF = 222;
export const SAIL_MIDDLE = { x: 188, y: 118 };

export const WHEEL_FRAMES = {
  ...{ hub: 0, stick: 1, ring: 2, streak: 3, leaf: 4, arrow: 5, scrap: 6 },
} as const;
export const WHEEL_FRAME_COUNT = 7;
/** Half the side of the picture of a small thing. */
export const WHEEL_HALF = 100;

/** The place on a sail: `radius` from the hub, `across` from -1 (the rear edge) to 1 (the edge ahead). */
function onSail(radius: number, across: number): Point {
  const angle = sailAngle(0, 0, radius) + (across * sailHalf(radius)) / radius;
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
}

const STEPS = 40;
const radiusAt = (part: number) =>
  PINWHEEL.inner * 0.6 + (PINWHEEL.reach - PINWHEEL.inner * 0.6) * part;

/** A strip of the sail between two lines along it. */
function traceStrip(context: Context, from: number, to: number): void {
  const line = (across: number) =>
    Array.from({ length: STEPS + 1 }, (_, index) => onSail(radiusAt(index / STEPS), across));
  traceLine(context, [...line(from), ...line(to).reverse()], 0, true);
}

/** The outline of a sail: its tip is round. */
function traceSail(context: Context): void {
  const left = Array.from({ length: STEPS + 1 }, (_, index) => onSail(radiusAt(index / STEPS), -1));
  const right = Array.from({ length: STEPS + 1 }, (_, index) => onSail(radiusAt(index / STEPS), 1));
  const [first] = left;
  if (first === undefined) return;
  context.moveTo(first.x, first.y);
  for (const point of left) context.lineTo(point.x, point.y);
  const end = right.at(-1) ?? first;
  const tip = onSail(PINWHEEL.reach + 16, 0);
  context.quadraticCurveTo(tip.x, tip.y, end.x, end.y);
  for (const point of right.reverse()) context.lineTo(point.x, point.y);
  context.closePath();
}

type Card = { hue: number; saturation: number; lightness: number };
const BRICK: Card = { hue: 10, saturation: 52, lightness: 38 };
const CREAM: Card = { hue: 40, saturation: 32, lightness: 72 };

/** The light across the curled card: it rises from its rear edge, has a soft crest, and falls into its own shade. */
function curl(across: number): number {
  const crest = Math.exp(-(((across + 0.25) / 0.34) ** 2)) * 11;
  const hollow = Math.exp(-(((across - 0.62) / 0.3) ** 2)) * -13;
  const lip = Math.exp(-(((across - 1) / 0.12) ** 2)) * 9;
  return crest + hollow + lip - 2;
}

function paintSail(context: Context, card: Card, pattern: () => void): void {
  const { hue, saturation, lightness } = card;
  context.save();
  context.beginPath();
  traceSail(context);
  context.clip();
  fill(context, hsl(hue, saturation, lightness), () => {
    traceSail(context);
  });
  pattern();
  // The curl goes over the pattern: thin strips of light and of shade, close enough for a soft round card.
  const strips = 44;
  for (let index = 0; index < strips; index++) {
    const from = (index / strips) * 2.1 - 1.05;
    const light = curl(from + 1 / strips);
    const color =
      light > 0
        ? `rgba(255, 244, 218, ${(light * 0.034).toFixed(3)})`
        : `rgba(34, 12, 6, ${(-light * 0.034).toFixed(3)})`;
    fill(context, color, () => {
      traceStrip(context, from, from + 2.1 / strips);
    });
  }
  // Near the hub, the card bends down under the pin: it gets dark there.
  fill(
    context,
    glow(context, { x: 0, y: 0 }, 0, 175, [
      "rgba(30, 10, 4, 0.75)",
      "rgba(30, 10, 4, 0.4)",
      "rgba(30, 10, 4, 0)",
    ]),
    () => {
      context.arc(0, 0, 175, 0, FULL);
    },
  );
  context.restore();
}

function paintDots(context: Context): void {
  fill(context, hsl(40, 34, 74, 0.92), () => {
    for (let ring = 0; ring < 7; ring++) {
      const radius = 104 + ring * 42;
      const places = ring % 2 === 0 ? [0] : [-0.52, 0.52];
      for (const across of places) {
        const size = 6 + (sailHalf(radius) / PINWHEEL.half.wide) * 8;
        traceOval(context, onSail(radius, across), size, size * 0.94, 0.4, 0);
      }
    }
  });
}

function paintStripes(context: Context): void {
  fill(context, hsl(158, 22, 35, 0.92), () => {
    for (const across of [-0.86, -0.3, 0.26, 0.82])
      traceStrip(context, across - 0.13, across + 0.13);
  });
}

/** Paints the sails side by side. The y axis goes up, as in the field. */
export function paintSails(): HTMLCanvasElement {
  const side = SAIL_HALF * 2;
  return canvasOf(side * SAIL_FRAME_COUNT, side, 1.5, (context) => {
    const at = (frame: number, paint: () => void) => {
      context.save();
      context.translate((frame + 0.5 - SAIL_FRAME_COUNT / 2) * side, 0);
      context.beginPath();
      context.rect(-SAIL_HALF, -SAIL_HALF, side, side);
      context.clip();
      context.scale(1, -1);
      context.translate(-SAIL_MIDDLE.x, -SAIL_MIDDLE.y);
      paint();
      context.restore();
    };
    at(SAIL_FRAMES.red, () => {
      paintSail(context, BRICK, () => {
        paintDots(context);
      });
    });
    at(SAIL_FRAMES.cream, () => {
      paintSail(context, CREAM, () => {
        paintStripes(context);
      });
    });
    at(SAIL_FRAMES.shadow, () => {
      // Many wide pale strokes: the edge gets soft without a filter.
      for (let step = 0; step < 7; step++) {
        stroke(context, "rgba(14, 9, 2, 0.07)", 34 - step * 5, () => {
          traceSail(context);
        });
      }
      fill(context, "rgba(14, 9, 2, 0.36)", () => {
        traceSail(context);
      });
    });
    at(SAIL_FRAMES.rim, () => {
      for (const [width, clear] of [
        [18, 0.07],
        [12, 0.12],
        [7, 0.18],
        [3, 0.3],
      ] as const) {
        stroke(context, `rgba(255, 246, 226, ${String(clear)})`, width, () => {
          traceSail(context);
        });
      }
    });
  });
}

/** The hub: a round wooden bead with a painted ring, and the brass pin in it. */
function paintHub(context: Context): void {
  fill(
    context,
    glow(context, { x: 0, y: 6 }, 0, 92, [
      "rgba(14, 8, 2, 0.6)",
      "rgba(14, 8, 2, 0.55)",
      "rgba(14, 8, 2, 0)",
    ]),
    () => {
      context.arc(0, 6, 92, 0, FULL);
    },
  );
  const bead = (radius: number, colors: string[]) => {
    fill(
      context,
      glow(context, { x: -radius * 0.34, y: -radius * 0.36 }, 0, radius * 1.45, colors),
      () => {
        context.arc(0, 0, radius, 0, FULL);
      },
    );
  };
  bead(66, ["#e0b98a", "#b9834f", "#6d4223"]);
  bead(47, ["#c8705a", "#9c3f2d", "#55190f"]);
  bead(34, ["#ecd0a4", "#c4925c", "#74492a"]);
  // The grain of the wood.
  stroke(context, "rgba(80, 44, 18, 0.25)", 1.6, () => {
    for (let index = 0; index < 4; index++) context.arc(4, 5, 10 + index * 6, 0.4, 2.6);
  });
  bead(11, ["#f2ead2", "#a99f86", "#4c4433"]);
}

function paintStick(context: Context): void {
  fill(
    context,
    glow(context, { x: 14, y: 18 }, 0, 70, ["rgba(14, 8, 2, 0.6)", "rgba(14, 8, 2, 0)"]),
    () => {
      context.arc(14, 18, 70, 0, FULL);
    },
  );
  fill(context, glow(context, { x: -8, y: -8 }, 0, 42, ["#dcb789", "#ad7b49", "#6a4224"]), () => {
    context.arc(0, 0, 32, 0, FULL);
  });
  stroke(context, "rgba(84, 48, 20, 0.45)", 2.4, () => {
    for (const radius of [8, 16, 24]) {
      context.moveTo(radius, 0);
      context.arc(0, 0, radius, 0, FULL);
    }
  });
}

/** A wide soft arc with the tip of an arrow: the wind will turn the wheel to the left (the view mirrors it). */
function paintArrow(context: Context): void {
  for (const [color, width] of [
    ["rgba(40, 26, 10, 0.4)", 22],
    ["rgba(255, 238, 205, 1)", 12],
  ] as const) {
    // The y axis of a canvas goes down: a turn to the left goes against the angle of the canvas.
    stroke(context, color, width, () => {
      context.arc(0, 0, 76, 0.5, -0.62, true);
    });
    fill(context, color, () => {
      // The tip points on along the arc.
      const grow = width > 20 ? 5 : 0;
      const at = (radius: number, angle: number) => {
        context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      };
      at(76 - 24 - grow, -0.58 + grow * 0.012);
      at(76 + 22 + grow, -0.58 + grow * 0.012);
      at(75, -1.1 - grow * 0.016);
      context.closePath();
    });
  }
}

/** Paints the small things side by side. */
export function paintWheelThings(): HTMLCanvasElement {
  const side = WHEEL_HALF * 2;
  const random = cosmeticRandom(1303);
  return canvasOf(side * WHEEL_FRAME_COUNT, side, 1.6, (context) => {
    const at = (frame: number, paint: () => void) => {
      context.save();
      context.translate((frame + 0.5 - WHEEL_FRAME_COUNT / 2) * side, 0);
      context.beginPath();
      context.rect(-WHEEL_HALF, -WHEEL_HALF, side, side);
      context.clip();
      paint();
      context.restore();
    };
    at(WHEEL_FRAMES.hub, () => {
      paintHub(context);
    });
    at(WHEEL_FRAMES.stick, () => {
      paintStick(context);
    });
    at(WHEEL_FRAMES.ring, () => {
      const parts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.03, 0.1, 0.3, 0.75, 0];
      const colors = parts.map((part) => `rgba(255, 243, 214, ${String(part)})`);
      fill(context, glow(context, { x: 0, y: 0 }, 0, 98, colors), () => {
        context.arc(0, 0, 98, 0, FULL);
      });
    });
    at(WHEEL_FRAMES.streak, () => {
      const line = context.createLinearGradient(-96, 0, 96, 0);
      line.addColorStop(0, "rgba(255, 250, 236, 0)");
      line.addColorStop(0.75, "rgba(255, 250, 236, 0.8)");
      line.addColorStop(1, "rgba(255, 250, 236, 0)");
      fill(context, line, () => {
        context.moveTo(-96, 0);
        context.quadraticCurveTo(20, -24, 96, 0);
        context.quadraticCurveTo(20, 24, -96, 0);
      });
    });
    at(WHEEL_FRAMES.leaf, () => {
      fill(
        context,
        glow(context, { x: -20, y: -16 }, 0, 100, ["#c29a5a", "#94652f", "#573617"]),
        () => {
          context.moveTo(-84, 6);
          context.quadraticCurveTo(-20, -60, 84, -6);
          context.quadraticCurveTo(-6, 52, -84, 6);
        },
      );
      stroke(context, "rgba(70, 40, 14, 0.6)", 4, () => {
        context.moveTo(-84, 6);
        context.quadraticCurveTo(0, -10, 78, -5);
      });
    });
    at(WHEEL_FRAMES.arrow, () => {
      paintArrow(context);
    });
    at(WHEEL_FRAMES.scrap, () => {
      fill(
        context,
        glow(context, { x: -20, y: -20 }, 0, 100, ["#f0e2c2", "#d2bd94", "#a58c62"]),
        () => {
          traceBlob(context, blob(random, { x: 0, y: 0 }, 66, 0.3, 7), 0);
        },
      );
    });
  });
}

/** The size of the sign with the count of the mown enemies, in field units. */
export const WHEEL_SIGN = { wide: 200, high: 92 };

/** The painted sign with the count: a small board with a small pinwheel on it. */
export function paintWheelSign(mown: number, goal: number): HTMLCanvasElement {
  const { wide, high } = WHEEL_SIGN;
  return canvasOf(wide, high, 1.6, (context) => {
    const done = mown >= goal;
    const board = () => {
      context.roundRect(-94, -40, 188, 80, 14);
    };
    context.save();
    context.translate(3, 5);
    fill(context, "rgba(20, 12, 4, 0.35)", board);
    context.restore();
    const card = context.createLinearGradient(-60, -40, 60, 40);
    card.addColorStop(0, done ? "#fff3c2" : "#f2ead6");
    card.addColorStop(1, done ? "#e9c96a" : "#cdbf9f");
    fill(context, card, board);
    context.save();
    context.translate(-60, 0);
    context.rotate(0.3);
    context.scale(0.082, 0.082);
    for (let sail = 0; sail < PINWHEEL.sails; sail++) {
      fill(context, sail % 2 === 0 ? "#a14a35" : "#5d8574", () => {
        traceSail(context);
      });
      context.rotate(FULL / PINWHEEL.sails);
    }
    fill(context, "#7a5230", () => {
      context.arc(0, 0, 60, 0, FULL);
    });
    context.restore();
    context.font = "italic 32px Impact, Haettenschweiler, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = done ? "#6a4a08" : "#4a2c18";
    context.fillText(`${String(Math.min(mown, goal))}/${String(goal)}`, 26, 3);
  });
}
