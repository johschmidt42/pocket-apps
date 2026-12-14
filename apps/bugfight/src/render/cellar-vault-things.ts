import {
  hewnBox,
  ORIGIN,
  ovalOutline,
  paintRivets,
  paintShade,
  shade,
  type Context,
  type Random,
} from "./cellar-form-kit.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { at, within } from "./picnic-form-kit.ts";

/**
 * The things of the oldest part of the cellar (`cellar-vault-painter.ts`, `cellar-well-painter.ts`), seen from above: carved
 * ornaments, old letters, the bases of the columns, chains, a chest and the bones of a mouse.
 */

export const OLD_IRON: Tone = { hue: 18, saturation: 16, lightness: 26 };

/** Carves lines into a stone: the far wall of the groove catches the light, the near one is dark. */
export function carve(
  context: Context,
  tone: Tone,
  wide: number,
  alpha: number,
  trace: () => void,
): void {
  context.save();
  context.translate(wide * 0.36, wide * 0.5);
  stroke(context, toneColor(tone, 21, alpha * 0.8), wide, trace);
  context.restore();
  stroke(context, toneColor(tone, -17, alpha), wide, trace);
  context.save();
  context.translate(wide * 0.12, wide * 0.16);
  stroke(context, toneColor(tone, -9, alpha), wide * 0.5, trace);
  context.restore();
}

/**
 * A woodlouse that rolled up, as the old masons carved it: a ring of plates around a small head, in a double circle. It is
 * the sign of the place: the giant woodlouse sleeps under the well.
 */
export function carveWoodlouse(context: Context, tone: Tone, radius: number, alpha: number): void {
  carve(context, tone, radius * 0.045, alpha, () => {
    traceOval(context, ORIGIN, radius, radius, 0, 0);
    traceOval(context, ORIGIN, radius * 0.91, radius * 0.91, 0, 0);
  });
  // The plates: bows from the back to the belly, each over the next one.
  carve(context, tone, radius * 0.05, alpha, () => {
    traceOval(context, ORIGIN, radius * 0.76, radius * 0.76, 0, 0);
    for (let plate = 0; plate < 9; plate++) {
      const angle = -2.2 + plate * 0.56;
      const [far, near] = [
        away(ORIGIN, angle, radius * 0.75),
        away(ORIGIN, angle + 0.5, radius * 0.24),
      ];
      const bow = away(ORIGIN, angle + 0.02, radius * 0.4);
      context.moveTo(far.x, far.y);
      context.quadraticCurveTo(bow.x, bow.y, near.x, near.y);
    }
    traceOval(context, { x: -radius * 0.1, y: radius * 0.06 }, radius * 0.2, radius * 0.16, 0.5, 0);
  });
  // Its two feelers.
  carve(context, tone, radius * 0.035, alpha, () => {
    const eye = away(ORIGIN, 3.3, radius * 0.28);
    for (const turn of [2.75, 3.45]) {
      const tip = away(ORIGIN, turn, radius * 0.68);
      const knee = away(ORIGIN, turn + 0.3, radius * 0.52);
      context.moveTo(eye.x, eye.y);
      context.quadraticCurveTo(knee.x, knee.y, tip.x, tip.y);
    }
  });
}

/** A knot of two bands that go over and under each other, in a frame. */
export function carveKnot(context: Context, tone: Tone, half: number, alpha: number): void {
  const wave = (turn: number) =>
    Array.from({ length: 73 }, (_, step) => {
      const angle = (step / 72) * FULL;
      const far = half * (0.62 + 0.3 * Math.cos(angle * 4 + turn));
      return away(ORIGIN, angle, far);
    });
  carve(context, tone, half * 0.055, alpha, () => {
    traceLine(context, wave(0), 0, true);
    traceLine(context, wave(Math.PI), 0, true);
    traceOval(context, ORIGIN, half * 0.2, half * 0.2, 0, 0);
  });
  carve(context, tone, half * 0.045, alpha, () => {
    context.rect(-half, -half, half * 2, half * 2);
    context.rect(-half * 0.9, -half * 0.9, half * 1.8, half * 1.8);
  });
}

/** Lines of old letters, cut in stone. Feet wore some of them away. */
export function carveLetters(
  context: Context,
  random: Random,
  tone: Tone,
  look: { lines: string[]; size: number; alpha: number },
): void {
  const { lines, size, alpha } = look;
  context.save();
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `600 ${String(size)}px Georgia, serif`;
  lines.forEach((line, row) => {
    const y = (row - (lines.length - 1) / 2) * size * 1.35;
    const step = size * 0.82;
    Array.from(line).forEach((letter, index) => {
      const x = (index - (line.length - 1) / 2) * step;
      // A worn letter is only a shadow of itself.
      const own = alpha * (random() < 0.28 ? between(random, 0.1, 0.35) : between(random, 0.7, 1));
      const by = size * 0.045;
      context.fillStyle = toneColor(tone, 21, own * 0.8);
      context.fillText(letter, x + by, y + by * 1.4);
      context.fillStyle = toneColor(tone, -18, own);
      context.fillText(letter, x, y);
    });
  });
  context.restore();
}

/** Letters around a circle, their feet to the middle. */
export function carveRing(
  context: Context,
  random: Random,
  tone: Tone,
  look: { text: string; radius: number; size: number; alpha: number },
): void {
  const letters = Array.from(look.text);
  letters.forEach((letter, index) => {
    const angle = (index / letters.length) * FULL - Math.PI / 2;
    const own = random() < 0.2 ? 0.35 : 1;
    at(context, away(ORIGIN, angle, look.radius), angle + Math.PI / 2, () => {
      carveLetters(context, () => 0.9, tone, {
        lines: [letter],
        size: look.size,
        alpha: look.alpha * own,
      });
    });
  });
}

/** The foot of a column: a square stone, two round rings on it, and the column itself with its four round staves. */
export function paintColumn(context: Context, random: Random, half: number, tone: Tone): void {
  const square = hewnBox(random, { left: -half, top: -half, right: half, bottom: half }, 3, 60);
  paintShade(context, square, half * 0.5, 0.95);
  const box = () => {
    traceLine(context, square, 0, true);
  };
  const light = (reach: number, lift: number) =>
    glow(context, { x: -reach * 0.5, y: -reach * 0.6 }, 0, reach * 2, [
      toneColor(tone, lift + 11),
      toneColor(tone, lift),
      toneColor(tone, lift - 14),
    ]);
  fill(context, light(half, -4), box);
  within(context, box, () => {
    stroke(context, toneColor(tone, 16, 0.6), 6, () => {
      context.moveTo(-half, half);
      context.lineTo(-half + 2, -half + 2);
      context.lineTo(half, -half);
    });
    stroke(context, shade(0.4), 9, () => {
      context.moveTo(half, -half);
      context.lineTo(half, half);
      context.lineTo(-half, half);
    });
  });
  for (const [part, lift, by] of [
    [0.93, 0, 0.1],
    [0.76, 4, 0.12],
  ] as const) {
    const radius = half * part;
    for (let step = 0; step < 5; step++) {
      fill(context, shade(0.13), () => {
        const off = half * by * (1 + step * 0.3);
        traceOval(context, { x: off * 0.7, y: off }, radius * (1.04 - step * 0.03), radius, 0, 0);
      });
    }
    fill(context, light(radius, lift), () => {
      traceOval(context, ORIGIN, radius, radius, 0, 0);
    });
    stroke(context, toneColor(tone, lift - 14, 0.6), half * 0.05, () => {
      traceOval(context, ORIGIN, radius * 0.91, radius * 0.91, 0, 0);
    });
    stroke(context, toneColor(tone, lift + 20, 0.5), half * 0.03, () => {
      context.arc(0, 0, radius * 0.96, 3, 4.9);
    });
  }
  // The column goes up to the camera: four staves around a core.
  const staves = (grow: number, by: number) => () => {
    for (let stave = 0; stave < 4; stave++) {
      const place = away({ x: by * 0.7, y: by }, (stave / 4) * FULL + Math.PI / 4, half * 0.3);
      traceOval(context, place, half * 0.27 * grow, half * 0.27 * grow, 0, 0);
    }
    traceOval(context, { x: by * 0.7, y: by }, half * 0.34 * grow, half * 0.34 * grow, 0, 0);
  };
  for (let step = 0; step < 6; step++) {
    fill(context, shade(0.13), staves(1.16 - step * 0.03, half * (0.1 + step * 0.03)));
  }
  fill(context, toneColor(tone, -13), staves(1, 0));
  fill(context, light(half * 0.6, 8), staves(0.88, -half * 0.015));
}

/** An iron chain along a line: links by turns flat and on their edge, with rust. */
export function paintChain(context: Context, points: Point[], size: number): void {
  const links: { place: Point; turn: number }[] = [];
  let rest = 0;
  for (let index = 0; index + 1 < points.length; index++) {
    const [from, to] = [points[index] ?? ORIGIN, points[index + 1] ?? ORIGIN];
    const long = Math.hypot(to.x - from.x, to.y - from.y);
    const turn = Math.atan2(to.y - from.y, to.x - from.x);
    while (rest < long) {
      links.push({ place: away(from, turn, rest), turn });
      rest += size * 1.22;
    }
    rest -= long;
  }
  const flat = links.filter((_, index) => index % 2 === 0);
  const edge = links.filter((_, index) => index % 2 === 1);
  const rings = (by: number) => () => {
    for (const { place, turn } of flat) {
      traceOval(context, { x: place.x + by * 0.7, y: place.y + by }, size, size * 0.62, turn, 0);
    }
  };
  const bars = (by: number) => () => {
    for (const { place, turn } of edge) {
      const center = { x: place.x + by * 0.7, y: place.y + by };
      const [from, to] = [away(center, turn, -size * 0.75), away(center, turn, size * 0.75)];
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    }
  };
  for (const trace of [rings, bars]) {
    stroke(context, shade(0.4), size * 0.42, trace(size * 0.3));
    stroke(context, toneColor(OLD_IRON, -13), size * 0.42, trace(0));
    stroke(context, toneColor(OLD_IRON, 2), size * 0.28, trace(-size * 0.03));
    stroke(context, toneColor(OLD_IRON, 21, 0.75), size * 0.09, trace(-size * 0.1));
  }
}

/** An old chest from above: the bent lid of dark boards with iron bands, rivets and the lock at its front. */
export function paintChest(context: Context, random: Random, long: number): void {
  const high = long * 0.62;
  const wood: Tone = { hue: 22, saturation: 30, lightness: 24 };
  const box = { left: -long / 2, top: -high / 2, right: long / 2, bottom: high / 2 };
  const outline = hewnBox(random, box, 1.5, 70);
  paintShade(context, outline, long * 0.14, 0.95);
  const trace = () => {
    traceLine(context, outline, 0, true);
  };
  within(context, trace, () => {
    const boards = 7;
    for (let board = 0; board < boards; board++) {
      const top = box.top + (board / boards) * high;
      const part = (board + 0.5) / boards;
      const lift = 13 * Math.exp(-(((part - 0.34) / 0.22) ** 2)) - 12 * Math.abs(part - 0.5);
      context.fillStyle = toneColor(wood, lift + between(random, -2, 2));
      context.fillRect(box.left, top, long, high / boards + 1);
      stroke(context, toneColor(wood, lift - 12, 0.8), 2.6, () => {
        context.moveTo(box.left, top);
        context.lineTo(box.right, top);
      });
      stroke(context, toneColor(wood, lift + 7, 0.35), 1.6, () => {
        const y = top + (high / boards) * between(random, 0.3, 0.7);
        context.moveTo(box.left, y);
        context.bezierCurveTo(-long * 0.2, y + 4, long * 0.2, y - 4, box.right, y);
      });
    }
  });
  for (const x of [-0.46, -0.19, 0.19, 0.46]) {
    const band = (by: number) => () => {
      context.moveTo(x * long + by * 0.6, box.top + 2);
      context.lineTo(x * long + by * 0.6, box.bottom - 2);
    };
    const light = context.createLinearGradient(0, box.top, 0, box.bottom);
    for (const [part, lift] of [
      [0, -13],
      [0.3, 14],
      [0.55, -2],
      [1, -15],
    ] as const) {
      light.addColorStop(part, toneColor(OLD_IRON, lift));
    }
    stroke(context, shade(0.4), long * 0.06, band(5));
    stroke(context, light, long * 0.055, band(0));
    paintRivets(
      context,
      [-0.38, -0.13, 0.13, 0.38].map((y) => ({ x: x * long, y: y * high })),
      long * 0.013,
      OLD_IRON,
    );
  }
  at(context, { x: 0, y: high * 0.46 }, 0, () => {
    const lock = (grow: number) => () => {
      context.roundRect(
        -long * 0.07 * grow,
        -long * 0.07,
        long * 0.14 * grow,
        long * 0.13 * grow,
        5,
      );
    };
    fill(context, shade(0.5), lock(1.15));
    fill(context, toneColor(OLD_IRON, 7), lock(1));
    fill(context, hsl(20, 40, 4), () => {
      traceOval(context, { x: 0, y: -long * 0.015 }, long * 0.016, long * 0.016, 0, 0);
      context.rect(-long * 0.007, -long * 0.01, long * 0.014, long * 0.04);
    });
  });
}

/** The bones of a mouse that lies here for a hundred years: the skull, the spine with its ribs, four legs and the tail. */
export function paintMouseBones(context: Context, random: Random, long: number): void {
  const bone: Tone = { hue: 42, saturation: 12, lightness: 62 };
  const spine = Array.from({ length: 12 }, (_, step) => {
    const part = step / 11;
    return { x: -long * 0.26 + part * long * 0.56, y: long * 0.07 * Math.sin(part * 3.1) };
  });
  const tail = Array.from({ length: 20 }, (_, step) => {
    const part = step / 19;
    return { x: long * (0.3 + 0.5 * part), y: long * (0.01 + 0.14 * Math.sin(part * 4.4)) };
  });
  const lines = (by: number) => () => {
    const line = (points: Point[]) => {
      traceLine(
        context,
        points.map(({ x, y }) => ({ x: x + by * 0.7, y: y + by })),
        0,
      );
    };
    line(spine);
    spine.slice(2, 8).forEach(({ x, y }, index) => {
      const size = long * (0.11 - Math.abs(index - 2) * 0.012);
      for (const side of [-1, 1]) {
        line(
          [0, 0.4, 0.8, 1].map((part) => ({
            x: x + size * 0.55 * Math.sin(part * 2.2),
            y: y + side * size * part,
          })),
        );
      }
    });
    for (const [root, side, reach] of [
      [2, -1, 0.17],
      [2, 1, 0.15],
      [10, -1, 0.2],
      [10, 1, 0.18],
    ] as const) {
      const { x, y } = spine[root] ?? ORIGIN;
      line([
        { x, y },
        { x: x - long * 0.06, y: y + side * long * reach * 0.7 },
        { x: x - long * 0.13, y: y + side * long * reach },
      ]);
    }
  };
  stroke(context, shade(0.45), long * 0.022, lines(4));
  stroke(context, toneColor(bone, -20), long * 0.021, lines(0));
  stroke(context, toneColor(bone, 2), long * 0.011, lines(-1));
  for (const [color, by, size] of [
    [shade(0.45), 3, 1.15],
    [toneColor(bone, -12), 0, 1],
    [toneColor(bone, 4), -1, 0.55],
  ] as const) {
    fill(context, color, () => {
      tail.forEach(({ x, y }, index) => {
        const own = long * 0.011 * (1 - index / 26) * size;
        traceOval(context, { x: x + by, y: y + by }, own, own, 0, 0);
      });
      spine.forEach(({ x, y }) => {
        traceOval(context, { x: x + by, y: y + by }, long * 0.016 * size, long * 0.02 * size, 0, 0);
      });
    });
  }
  // The skull looks to the left: the snout, the two holes of the eyes and the teeth.
  at(context, { x: -long * 0.36, y: -long * 0.01 }, between(random, -0.2, 0.2), () => {
    const skull = (part: number, by: number) => () => {
      const shape: [number, number][] = [
        [-0.15, 0],
        [-0.12, -0.03],
        [-0.02, -0.055],
        [0.06, -0.066],
        [0.1, -0.03],
        [0.1, 0.03],
        [0.06, 0.066],
        [-0.02, 0.055],
        [-0.12, 0.03],
      ];
      traceBlob(
        context,
        shape.map(([x, y]) => ({ x: x * long * part + by * 0.7, y: y * long * part + by })),
        0,
      );
    };
    fill(context, shade(0.5), skull(1.06, 6));
    fill(context, toneColor(bone, -14), skull(1, 0));
    fill(context, toneColor(bone, 2), skull(0.86, -1.5));
    fill(context, hsl(250, 24, 9), () => {
      for (const side of [-1, 1]) {
        traceOval(
          context,
          { x: 0, y: side * long * 0.033 },
          long * 0.023,
          long * 0.016,
          side * 0.4,
          0,
        );
      }
      traceOval(context, { x: -long * 0.115, y: 0 }, long * 0.01, long * 0.008, 0, 0);
    });
  });
}

/** Dust of centuries on a stone: pale soft spots at the rims of things. */
export function paintDust(context: Context, random: Random, size: number): void {
  for (let spot = 0; spot < 8; spot++) {
    const place = away(ORIGIN, random() * FULL, size * 0.5 * random());
    fill(context, hsl(244, 10, 74, 0.05), () => {
      traceBlob(context, blob(random, place, size * between(random, 0.2, 0.5), 0.3, 10), 0);
    });
  }
}

/** A flat round ring of iron with its light at the top left: a band, a handle, a rim. */
export function paintIronRing(context: Context, radius: number, thick: number, lift: number): void {
  const ring =
    (by: number, part = 1) =>
    () => {
      traceOval(context, { x: by * 0.7, y: by }, radius * part, radius * part, 0, 0);
    };
  stroke(context, shade(0.35), thick * 1.1, ring(thick * 0.45));
  stroke(context, toneColor(OLD_IRON, lift - 13), thick, ring(0));
  const light = context.createLinearGradient(-radius * 0.7, -radius, radius * 0.5, radius);
  for (const [part, change] of [
    [0, 15],
    [0.3, 3],
    [0.6, -5],
    [1, 4],
  ] as const) {
    light.addColorStop(part, toneColor(OLD_IRON, lift + change));
  }
  stroke(context, light, thick * 0.74, ring(-thick * 0.03));
  stroke(context, toneColor(OLD_IRON, lift + 24, 0.45), thick * 0.08, () => {
    context.arc(0, 0, radius + thick * 0.28, 3, 5);
  });
}

/** The round shade under a heavy disc. */
export function paintDiscShade(context: Context, radius: number, by: number): void {
  paintShade(context, ovalOutline(radius), by, 1);
}
