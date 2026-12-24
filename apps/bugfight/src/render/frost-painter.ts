import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, FULL, glow, stroke, traceLine, traceOval } from "./paint-canvas.ts";

/**
 * The painted pictures of "The First Frost" (`frost-view.ts`), from above. `paintFerns`: a tile of frost ferns, as they grow
 * on a cold window, in gray tones (the shader gives them their color). `paintCracks`: a tile of cracks, the main ones
 * brighter than the fine ones. The sheet of the small things: pieces of ice, the ice around a pest, a shard, a paper lantern, a
 * glowing ember, a warm light, a flake, and the frost around Seven.
 */

type Context = CanvasRenderingContext2D;
type Point = { x: number; y: number };

export const FROST_FRAMES = {
  ...{ piece: 0, lump: 3, shard: 5, lantern: 6, ember: 7, light: 8, flake: 9, rim: 10, streak: 11 },
} as const;
export const FROST_FRAME_COUNT = 12;
export const FROST_PIECES = 3;
export const FROST_LUMPS = 2;
export const FROST_HALF = 64;
/** The side of a tile of the ferns and of the cracks, in field units. */
export const FROST_TILE = 520;

/** Draws a thing at a place of a tile, and again at the other sides if it reaches over an edge. */
function wrapped(context: Context, at: Point, reach: number, draw: () => void): void {
  const half = FROST_TILE / 2;
  const shifts = (value: number) => [
    0,
    ...(value + reach > half ? [-FROST_TILE] : []),
    ...(value - reach < -half ? [FROST_TILE] : []),
  ];
  for (const x of shifts(at.x))
    for (const y of shifts(at.y)) {
      context.save();
      context.translate(at.x + x, at.y + y);
      draw();
      context.restore();
    }
}

/** One fern of frost: a bent rib with needles on both sides, which have needles too. */
function paintFern(context: Context, long: number, bend: number, light: number): void {
  const tone = (part: number, clear: number) =>
    `rgba(${String(Math.round(255 * part))}, ${String(Math.round(255 * part))}, ${String(Math.round(255 * part))}, ${String(clear)})`;
  const steps = Math.round(long / 4.2);
  const at = (part: number): Point => ({
    x: part * long,
    y: Math.sin(part * 1.7) * bend * long,
  });
  for (let step = 1; step < steps; step++) {
    const part = step / steps;
    const root = at(part);
    const size =
      long *
      0.3 *
      Math.sin((0.12 + 0.88 * (1 - part)) * 1.9) *
      (0.8 + 0.2 * Math.sin(step * 2.3)) *
      (1 - part * 0.5);
    for (const side of [-1, 1]) {
      const angle = side * (0.92 - part * 0.2) + bend * part * 1.5;
      const tip = { x: root.x + Math.cos(angle) * size, y: root.y + Math.sin(angle) * size };
      stroke(context, tone(light, 0.42), Math.max(1.9 * (1 - part), 0.8), () => {
        context.moveTo(root.x, root.y);
        context.lineTo(tip.x, tip.y);
      });
      if (size < 7) continue;
      stroke(context, tone(light, 0.4), 1.1, () => {
        for (let needle = 1; needle < size / 3.4; needle++) {
          const away = (needle * 3.4) / size;
          const from = { x: root.x + (tip.x - root.x) * away, y: root.y + (tip.y - root.y) * away };
          const reach = size * 0.28 * (1 - away) + 1.5;
          for (const turn of [-0.7, 0.7]) {
            context.moveTo(from.x, from.y);
            context.lineTo(
              from.x + Math.cos(angle + turn) * reach,
              from.y + Math.sin(angle + turn) * reach,
            );
          }
        }
      });
    }
  }
  stroke(context, tone(Math.min(light * 1.15, 1), 0.6), 2.2, () => {
    traceLine(
      context,
      Array.from({ length: 13 }, (_, index) => at(index / 12)),
      0,
    );
  });
}

export function paintFerns(): HTMLCanvasElement {
  const random = cosmeticRandom(1207);
  const half = FROST_TILE / 2;
  return canvasOf(FROST_TILE, FROST_TILE, 1.6, (context) => {
    fill(context, "#4a4a4a", () => {
      context.rect(-half, -half, FROST_TILE, FROST_TILE);
    });
    // Soft clouds in the ice: thick and thin places.
    for (let index = 0; index < 46; index++) {
      const at = { x: (random() - 0.5) * FROST_TILE, y: (random() - 0.5) * FROST_TILE };
      const reach = 40 + random() * 90;
      const color = random() < 0.55 ? "rgba(150,150,150,.3)" : "rgba(28,28,28,.34)";
      wrapped(context, at, reach, () => {
        fill(context, glow(context, { x: 0, y: 0 }, 0, reach, [color, "rgba(90,90,90,0)"]), () => {
          context.arc(0, 0, reach, 0, FULL);
        });
      });
    }
    // The ferns grow in families from some seeds.
    for (let family = 0; family < 26; family++) {
      const seed = { x: (random() - 0.5) * FROST_TILE, y: (random() - 0.5) * FROST_TILE };
      const count = 3 + Math.floor(random() * 4);
      const start = random() * FULL;
      for (let index = 0; index < count; index++) {
        const long = 44 + random() * 84;
        const turn = start + (index / count) * FULL + (random() - 0.5) * 0.5;
        const bend = (random() - 0.5) * 0.7;
        const light = 0.62 + random() * 0.38;
        wrapped(context, seed, long * 1.3, () => {
          context.rotate(turn);
          paintFern(context, long, bend, light);
        });
      }
    }
  });
}

export function paintCracks(): HTMLCanvasElement {
  const random = cosmeticRandom(88);
  const half = FROST_TILE / 2;
  return canvasOf(FROST_TILE, FROST_TILE, 1.4, (context) => {
    fill(context, "#000000", () => {
      context.rect(-half, -half, FROST_TILE, FROST_TILE);
    });
    const crack = (from: Point, angle: number, long: number, level: number) => {
      const line = [from];
      let turn = angle;
      let at = from;
      for (let step = 0; step < long / 14; step++) {
        turn += (random() - 0.5) * 0.9;
        at = { x: at.x + Math.cos(turn) * 14, y: at.y + Math.sin(turn) * 14 };
        line.push(at);
        if (level < 3 && random() < 0.34)
          crack(
            at,
            turn + (random() < 0.5 ? -1 : 1) * (0.6 + random() * 0.6),
            long * 0.5,
            level + 1,
          );
      }
      const color = ["#ffffff", "#b0b0b0", "#747474", "#444444"][level] ?? "#444444";
      stroke(context, color, [3.2, 2.4, 1.8, 1.4][level] ?? 1.4, () => {
        traceLine(context, line, 0);
      });
    };
    for (let index = 0; index < 34; index++) {
      const at = { x: (random() - 0.5) * FROST_TILE, y: (random() - 0.5) * FROST_TILE };
      const angle = random() * FULL;
      for (let part = 0; part < 3; part++)
        crack(at, angle + (part * FULL) / 3 + random() * 0.6, 60, part === 0 ? 0 : 1);
    }
  });
}

/** A piece of ice with these corners: a pale plate with a light edge at the top left and a thick dark one below. */
function paintPiece(context: Context, corners: Point[]): void {
  fill(context, "rgba(44, 54, 52, 0.75)", () => {
    traceLine(
      context,
      corners.map(({ x, y }) => ({ x: x + 3, y: y + 6 })),
      0,
      true,
    );
  });
  fill(context, glow(context, { x: -16, y: -20 }, 0, 84, ["#c6cfc6", "#a0aca5", "#75837d"]), () => {
    traceLine(context, corners, 0, true);
  });
  stroke(context, "rgba(222, 230, 220, 0.4)", 1.8, () => {
    for (const { x, y } of corners.slice(0, 3)) {
      context.moveTo(x * 0.86, y * 0.86);
      context.lineTo(x * 0.2, y * 0.2 - 4);
    }
  });
}

/** The ice around a frozen pest: clear in the middle, so that the pest shows, with crystals that stand out. */
function paintLump(context: Context, seed: number): void {
  const random = cosmeticRandom(seed);
  for (let index = 0; index < 15; index++) {
    const angle = ((index + random() * 0.6) / 15) * FULL;
    const long = 42 + random() * 18;
    const wide = 7 + random() * 5;
    const at = (far: number, aside: number): Point => ({
      x: Math.cos(angle) * far - Math.sin(angle) * aside,
      y: Math.sin(angle) * far + Math.cos(angle) * aside,
    });
    fill(context, "rgba(120, 136, 130, 0.72)", () => {
      traceLine(
        context,
        [at(24, -wide), at(long * 0.8, -wide * 0.8), at(long, 0), at(24, 0)],
        0,
        true,
      );
    });
    fill(context, "rgba(196, 207, 198, 0.78)", () => {
      traceLine(
        context,
        [at(24, wide), at(long * 0.78, wide * 0.8), at(long, 0), at(24, 0)],
        0,
        true,
      );
    });
  }
  const veil = ["rgba(176,190,182,.3)", "rgba(168,184,175,.44)", "rgba(138,156,148,.8)"];
  fill(context, glow(context, { x: -4, y: -4 }, 0, 44, veil), () => {
    context.arc(0, 0, 41, 0, FULL);
  });
  stroke(context, "rgba(226, 234, 224, 0.75)", 4, () => {
    context.arc(-1, -1, 31, Math.PI * 1.02, Math.PI * 1.46);
  });
  stroke(context, "rgba(214, 224, 214, 0.4)", 1.8, () => {
    for (let index = 0; index < 5; index++) {
      const angle = random() * FULL;
      context.moveTo(Math.cos(angle) * 36, Math.sin(angle) * 36);
      context.lineTo(Math.cos(angle + 0.8) * 14, Math.sin(angle + 0.8) * 14);
    }
  });
}

/** A round paper lantern from above: its ribs run from the opening in its middle, and the candle shines through. */
function paintLantern(context: Context): void {
  const paper = ["#ffd9a0", "#ee9a52", "#b9552a", "#6e2a18"];
  fill(context, glow(context, { x: -4, y: -5 }, 0, 58, paper), () => {
    for (let index = 0; index <= 48; index++) {
      const angle = (index / 48) * FULL;
      const far = 47 + Math.abs(Math.sin(angle * 5)) * 4;
      if (index === 0) context.moveTo(Math.cos(angle) * far, Math.sin(angle) * far);
      else context.lineTo(Math.cos(angle) * far, Math.sin(angle) * far);
    }
  });
  stroke(context, "rgba(92, 34, 16, 0.55)", 2.6, () => {
    for (let index = 0; index < 10; index++) {
      const angle = (index / 10) * FULL;
      context.moveTo(Math.cos(angle) * 14, Math.sin(angle) * 14);
      context.quadraticCurveTo(
        Math.cos(angle + 0.12) * 32,
        Math.sin(angle + 0.12) * 32,
        Math.cos(angle) * 47,
        Math.sin(angle) * 47,
      );
    }
  });
  // Cut-out stars in the paper.
  fill(context, "rgba(255, 226, 170, 0.8)", () => {
    for (let index = 0; index < 5; index++) {
      const angle = (index / 5) * FULL + 0.32;
      traceOval(context, { x: Math.cos(angle) * 32, y: Math.sin(angle) * 32 }, 4.6, 3.4, angle, 0);
    }
  });
  fill(context, "#43180c", () => {
    context.arc(0, 0, 15, 0, FULL);
  });
  fill(context, glow(context, { x: 0, y: 0 }, 0, 13, ["#fff0cc", "#ffb85e", "#a8401c"]), () => {
    context.arc(0, 0, 11.5, 0, FULL);
  });
  // The wire of its handle.
  stroke(context, "#3a2a1c", 3, () => {
    context.moveTo(-47, 0);
    context.quadraticCurveTo(0, -20, 47, 0);
  });
}

/** A piece of wood that still glows: black bark, and red cracks. */
function paintEmber(context: Context): void {
  const random = cosmeticRandom(61);
  const body = () => {
    context.moveTo(-54, -10);
    context.quadraticCurveTo(-30, -31, 6, -24);
    context.quadraticCurveTo(44, -25, 55, -6);
    context.quadraticCurveTo(57, 17, 26, 23);
    context.quadraticCurveTo(-14, 32, -46, 19);
    context.quadraticCurveTo(-60, 6, -54, -10);
  };
  fill(context, glow(context, { x: -14, y: -12 }, 0, 72, ["#5b3a2a", "#33201a", "#170d0b"]), body);
  context.save();
  context.beginPath();
  body();
  context.clip();
  for (const [color, width] of [
    ["rgba(190, 60, 22, 0.7)", 9],
    ["#ef7a34", 4.4],
    ["#ffd091", 1.8],
  ] as const)
    stroke(context, color, width, () => {
      for (let index = 0; index < 5; index++) {
        const x = -44 + index * 21;
        context.moveTo(x, -30);
        context.lineTo(x + 9, -9 + (index % 2) * 6);
        context.lineTo(x - 3, 8);
        context.lineTo(x + 8, 32);
        context.moveTo(x + 9, -9 + (index % 2) * 6);
        context.lineTo(x + 24, -4 + (index % 3) * 5);
      }
    });
  // Gray ash lies on its top.
  for (let index = 0; index < 22; index++)
    fill(context, `rgba(168, 156, 144, ${String(0.15 + random() * 0.3)})`, () => {
      const at = { x: (random() - 0.6) * 90, y: -8 - random() * 20 };
      traceOval(context, at, 3 + random() * 7, 2 + random() * 3, random(), 0);
    });
  context.restore();
}

export function paintFrost(): HTMLCanvasElement {
  const side = FROST_HALF * 2;
  const pieces = [
    [-46, -18, -12, -48, 38, -34, 50, 12, 8, 46, -38, 30],
    [-30, -44, 28, -40, 46, 4, 18, 40, -42, 22],
    [-12, -50, 34, 6, 12, 48, -36, 26],
  ];
  const frames: [frame: number, draw: (context: Context) => void][] = [
    ...pieces.map((places, index): [number, (context: Context) => void] => [
      FROST_FRAMES.piece + index,
      (context) => {
        const corners = Array.from({ length: places.length / 2 }, (_, corner) => ({
          x: places[corner * 2] ?? 0,
          y: places[corner * 2 + 1] ?? 0,
        }));
        paintPiece(context, corners);
      },
    ]),
    ...[31, 47].map((seed, index): [number, (context: Context) => void] => [
      FROST_FRAMES.lump + index,
      (context) => {
        paintLump(context, seed);
      },
    ]),
    [
      FROST_FRAMES.shard,
      (context) => {
        fill(context, "#7f8f88", () => {
          traceLine(
            context,
            [
              { x: -52, y: 3 },
              { x: 6, y: 15 },
              { x: 58, y: 0 },
              { x: -8, y: 1 },
            ],
            0,
            true,
          );
        });
        fill(context, "#d3dcd1", () => {
          traceLine(
            context,
            [
              { x: -52, y: 3 },
              { x: 2, y: -14 },
              { x: 58, y: 0 },
              { x: -8, y: 1 },
            ],
            0,
            true,
          );
        });
      },
    ],
    [FROST_FRAMES.lantern, paintLantern],
    [FROST_FRAMES.ember, paintEmber],
    [
      FROST_FRAMES.light,
      (context) => {
        const colors = [0.6, 0.34, 0.16, 0.06, 0].map(
          (part) => `rgba(255, 146, 66, ${String(part)})`,
        );
        fill(context, glow(context, { x: 0, y: 0 }, 0, 63, colors), () => {
          context.arc(0, 0, 63, 0, FULL);
        });
      },
    ],
    [
      FROST_FRAMES.flake,
      (context) => {
        stroke(context, "rgba(206, 216, 206, 0.95)", 7, () => {
          for (let arm = 0; arm < 6; arm++) {
            const angle = (arm / 6) * FULL;
            const at = (far: number, turn = 0): [number, number] => [
              Math.cos(angle + turn) * far,
              Math.sin(angle + turn) * far,
            ];
            context.moveTo(0, 0);
            context.lineTo(...at(50));
            context.moveTo(...at(46, 0.42));
            context.lineTo(...at(27));
            context.lineTo(...at(46, -0.42));
          }
        });
      },
    ],
    [
      FROST_FRAMES.rim,
      (context) => {
        const random = cosmeticRandom(9);
        // Needles that grow from outside toward Seven.
        for (let index = 0; index < 64; index++) {
          const angle = (index / 64) * FULL + random() * 0.08;
          const inner = 34 + random() * 13;
          const outer = 55 + random() * 7;
          stroke(context, `rgba(204, 215, 206, ${String(0.45 + random() * 0.5)})`, 2.6, () => {
            context.moveTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
            context.lineTo(Math.cos(angle + 0.1) * inner, Math.sin(angle + 0.1) * inner);
          });
        }
      },
    ],
    [
      FROST_FRAMES.streak,
      (context) => {
        const line = context.createLinearGradient(-62, 0, 62, 0);
        line.addColorStop(0, "rgba(196, 208, 200, 0)");
        line.addColorStop(0.75, "rgba(196, 208, 200, 0.8)");
        line.addColorStop(1, "rgba(196, 208, 200, 0)");
        fill(context, line, () => {
          context.moveTo(-62, 0);
          context.quadraticCurveTo(12, -18, 62, 0);
          context.quadraticCurveTo(12, 18, -62, 0);
        });
      },
    ],
  ];
  return canvasOf(side * FROST_FRAME_COUNT, side, 1.7, (context) => {
    for (const [frame, draw] of frames) {
      context.save();
      context.translate((frame + 0.5 - FROST_FRAME_COUNT / 2) * side, 0);
      context.beginPath();
      context.rect(-FROST_HALF, -FROST_HALF, side, side);
      context.clip();
      draw(context);
      context.restore();
    }
  });
}
