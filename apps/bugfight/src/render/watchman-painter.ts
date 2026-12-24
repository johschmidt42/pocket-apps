import {
  WATCH_CRYSTAL_PICTURE,
  WATCHMAN_BELLY,
  WATCHMAN_BROW,
  WATCHMAN_HEAD,
  WATCHMAN_NECK,
  WATCHMAN_SHELL,
} from "../models/watchmanframes.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, glow, stroke, traceBlob, traceOval } from "./paint-canvas.ts";
import { between, hsl, type Point } from "./paint-shapes.ts";

// The painted pictures of the Blind Watchman (`models/watchman.ts`): his skin of amber glass, lit from the top left, with a
// warm light deep in it, and the crystals of his hall (`models/watchcrystal.ts`). All edges are soft. y goes up, his head
// is at -y.

/** Pixels for one unit of the figure (it is 4 times as large in the field), and for one field unit of a crystal. */
const SKIN_SCALE = 8;
const CRYSTAL_SCALE = 1.7;

const p = (x: number, y: number): Point => ({ x, y });

/** Paints in the inside of a shape only. */
function inside(context: CanvasRenderingContext2D, trace: () => void, paint: () => void): void {
  context.save();
  context.beginPath();
  trace();
  context.clip();
  paint();
  context.restore();
}

/**
 * A body of amber glass: dark at its rim, warm in its depth. The light falls in at the top left (a broad soft shine) and
 * collects at the bottom right (a warm glow), as in a glass ball.
 */
function paintGlass(
  context: CanvasRenderingContext2D,
  trace: () => void,
  size: { x: number; y: number },
  middle: Point,
): void {
  const far = Math.max(size.x, size.y);
  fill(
    context,
    glow(context, p(middle.x - size.x * 0.12, middle.y + size.y * 0.1), 0, far * 1.12, [
      hsl(28, 74, 54),
      hsl(26, 72, 45),
      hsl(20, 68, 30),
      hsl(13, 62, 14),
    ]),
    trace,
  );
  inside(context, trace, () => {
    const low = p(middle.x + size.x * 0.4, middle.y - size.y * 0.4);
    fill(
      context,
      glow(context, low, 0, far * 0.62, [
        hsl(31, 88, 70, 0.95),
        hsl(27, 82, 56, 0.5),
        hsl(24, 70, 40, 0),
      ]),
      trace,
    );
    const high = p(middle.x - size.x * 0.42, middle.y + size.y * 0.44);
    fill(
      context,
      glow(context, high, 0, far * 0.56, [
        hsl(32, 58, 80, 0.72),
        hsl(30, 56, 66, 0.3),
        hsl(28, 50, 55, 0),
      ]),
      trace,
    );
    // The rim is dark, softly.
    for (const [wide, alpha] of [
      [far * 0.3, 0.12],
      [far * 0.18, 0.18],
      [far * 0.08, 0.3],
    ] as const)
      stroke(context, hsl(12, 62, 8, alpha), wide, trace);
  });
}

/** The outline of his back body: an egg, wide behind its middle, with a small tip at its end. */
function traceShell(context: CanvasRenderingContext2D, grow: number): void {
  const points = [
    p(0, -20.5),
    p(8, -20),
    p(14.6, -14),
    p(18.4, -4),
    p(19, 6),
    p(15.6, 16),
    p(8.6, 22.4),
    p(0, 25.2),
    p(-8.6, 22.4),
    p(-15.6, 16),
    p(-19, 6),
    p(-18.4, -4),
    p(-14.6, -14),
    p(-8, -20),
  ];
  traceBlob(
    context,
    points.map(({ x, y }) => p(x * grow, y * grow)),
    0,
  );
}

/** His swollen back body: two grown-together wing covers of amber glass. His insides show through as soft shadows. */
export function paintWatchmanShell(): HTMLCanvasElement {
  const { width, height } = WATCHMAN_SHELL;
  return canvasOf(width, height, SKIN_SCALE, (context) => {
    const random = cosmeticRandom(8101);
    context.scale(1, -1);
    const body = () => {
      traceShell(context, 0.97);
    };
    paintGlass(context, body, p(18, 23), p(0, 2));
    inside(context, body, () => {
      // His insides, deep in the glass: a dark coil, and old wings that he never opens.
      for (const [x, y, wide, high, turn] of [
        [-4.6, 7, 4.6, 9.5, 0.2],
        [5, 5, 4.2, 10.5, -0.16],
        [0, -9, 7.4, 4.6, 0],
        [1, 16, 5, 3.4, 0.3],
      ] as const)
        fill(
          context,
          glow(context, p(x, y), 0, Math.max(wide, high), [
            hsl(10, 62, 12, 0.42),
            hsl(12, 60, 14, 0.28),
            hsl(14, 60, 16, 0),
          ]),
          () => {
            traceOval(context, p(x, y), wide, high, turn, 0);
          },
        );
      // The rows of small pits along the wing covers: they bend with the body.
      for (const row of [-0.78, -0.52, -0.27, 0.27, 0.52, 0.78])
        for (let y = -16; y < 21; y += 1.75) {
          const wide = 18.4 * Math.sqrt(Math.max(1 - ((y - 3) / 22.5) ** 2, 0));
          const at = p(row * wide + between(random, -0.2, 0.2), y + between(random, -0.3, 0.3));
          fill(context, hsl(12, 60, 9, 0.34), () => {
            traceOval(context, at, 0.42, 0.58, 0, 0);
          });
          fill(context, hsl(32, 60, 76, 0.22), () => {
            traceOval(context, p(at.x + 0.35, at.y - 0.4), 0.3, 0.3, 0, 0);
          });
        }
      // The seam in the middle: a dark line with a light edge.
      stroke(context, hsl(10, 60, 8, 0.7), 0.7, () => {
        context.moveTo(0, -21);
        context.quadraticCurveTo(0.7, 2, 0, 26);
      });
      stroke(context, hsl(32, 62, 74, 0.4), 0.45, () => {
        context.moveTo(-0.7, -19);
        context.quadraticCurveTo(0, 2, -0.6, 22);
      });
      // The scratches of old crystals.
      for (const [x, y, long, turn] of [
        [9.4, 11, 7, 0.9],
        [11.6, 9.4, 4.4, 1.05],
        [-11.6, -3, 5.6, -0.7],
      ] as const)
        for (const [shift, color, wide] of [
          [0, hsl(12, 60, 10, 0.5), 0.6],
          [-0.4, hsl(34, 56, 78, 0.24), 0.3],
        ] as const)
          stroke(context, color, wide, () => {
            context.moveTo(
              x + shift - Math.cos(turn) * long * 0.5,
              y - Math.sin(turn) * long * 0.5,
            );
            context.lineTo(
              x + shift + Math.cos(turn) * long * 0.5,
              y + Math.sin(turn) * long * 0.5,
            );
          });
      // The wet light on the glass, at the top left.
      for (const [x, y, wide, high, turn, alpha] of [
        [-9.4, 10, 2.7, 7.6, -0.42, 0.42],
        [-10.4, 11.4, 1.3, 4.8, -0.42, 0.5],
        [-11.2, 1.6, 0.9, 2.2, -0.06, 0.4],
        [12.8, -6.6, 0.8, 4.4, 0.36, 0.26],
      ] as const)
        fill(
          context,
          glow(context, p(x, y), 0, Math.max(wide, high), [
            hsl(34, 66, 92, alpha),
            hsl(34, 60, 88, alpha * 0.6),
            hsl(34, 60, 84, 0),
          ]),
          () => {
            traceOval(context, p(x, y), wide, high, turn, 0);
          },
        );
    });
  });
}

/** His belly, when he lies on his back: pale soft amber with bent plates and the sockets of his legs. */
export function paintWatchmanBelly(): HTMLCanvasElement {
  const { width, height } = WATCHMAN_BELLY;
  return canvasOf(width, height, SKIN_SCALE, (context) => {
    context.scale(1, -1);
    // The edges of his wing covers lie around the soft belly.
    const body = () => {
      traceShell(context, 0.97);
    };
    paintGlass(context, body, p(18, 23), p(0, 2));
    const soft = () => {
      traceShell(context, 0.83);
    };
    fill(
      context,
      glow(context, p(-4, 7), 0, 26, [
        hsl(30, 52, 74),
        hsl(27, 48, 60),
        hsl(22, 48, 42),
        hsl(16, 50, 26),
      ]),
      soft,
    );
    inside(context, soft, () => {
      for (const y of [-7, -1, 5, 11, 16.5]) {
        const bend = 3.4 + (y + 7) * 0.12;
        for (const [shift, color, wide] of [
          [0, hsl(14, 56, 16, 0.55), 1.1],
          [-0.9, hsl(32, 60, 84, 0.45), 0.7],
        ] as const)
          stroke(context, color, wide, () => {
            context.moveTo(-17, y + shift + bend);
            context.quadraticCurveTo(0, y + shift - bend * 0.7, 17, y + shift + bend);
          });
      }
      // The sockets of his six legs.
      for (const side of [-1, 1])
        for (const [x, y] of [
          [6, -14],
          [8, -8.6],
          [8, -2],
        ] as const) {
          fill(
            context,
            glow(context, p(side * x, y), 0, 3.6, [
              hsl(12, 58, 12, 0.85),
              hsl(14, 56, 18, 0.6),
              hsl(16, 50, 24, 0),
            ]),
            () => {
              traceOval(context, p(side * x, y), 3.6, 3.2, 0, 0);
            },
          );
        }
      fill(
        context,
        glow(context, p(9, -10), 0, 26, [
          hsl(12, 60, 10, 0),
          hsl(12, 60, 10, 0),
          hsl(12, 60, 10, 0.4),
        ]),
        soft,
      );
    });
  });
}

/** His neck: slim and long as a bottle, wider at its front. */
export function paintWatchmanNeck(): HTMLCanvasElement {
  const { width, height } = WATCHMAN_NECK;
  return canvasOf(width, height, SKIN_SCALE, (context) => {
    context.scale(1, -1);
    const body = () => {
      traceBlob(
        context,
        [
          p(0, -13),
          p(5, -12.4),
          p(7.6, -7),
          p(6.4, 0),
          p(5, 6),
          p(6.8, 11.4),
          p(0, 13.4),
          p(-6.8, 11.4),
          p(-5, 6),
          p(-6.4, 0),
          p(-7.6, -7),
          p(-5, -12.4),
        ],
        0,
      );
    };
    paintGlass(context, body, p(7, 13), p(0, -1));
    inside(context, body, () => {
      stroke(context, hsl(10, 60, 8, 0.45), 0.6, () => {
        context.moveTo(0, -12);
        context.lineTo(0, 12);
      });
      for (const y of [-10.6, 8.6])
        stroke(context, hsl(10, 60, 9, 0.4), 0.9, () => {
          context.moveTo(-8, y + 1);
          context.quadraticCurveTo(0, y - 1.4, 8, y + 1);
        });
      fill(
        context,
        glow(context, p(-3.2, -4), 0, 5.4, [
          hsl(34, 66, 90, 0.55),
          hsl(34, 60, 84, 0.2),
          hsl(34, 60, 80, 0),
        ]),
        () => {
          traceOval(context, p(-3.2, -4), 1.5, 5.2, 0.06, 0);
        },
      );
    });
  });
}

/** His slim head without eyes: a hard skull with a ridge, and hollow shades where eyes were a long time ago. */
export function paintWatchmanHead(): HTMLCanvasElement {
  const { width, height } = WATCHMAN_HEAD;
  return canvasOf(width, height, SKIN_SCALE, (context) => {
    context.scale(1, -1);
    const skull = () => {
      traceBlob(
        context,
        [
          p(0, 11.4),
          p(5.4, 10.4),
          p(9.4, 5.4),
          p(9.8, -1.4),
          p(7.4, -8),
          p(4, -11.6),
          p(0, -10.6),
          p(-4, -11.6),
          p(-7.4, -8),
          p(-9.8, -1.4),
          p(-9.4, 5.4),
          p(-5.4, 10.4),
        ],
        0,
      );
    };
    paintGlass(context, skull, p(9, 11), p(0, 0));
    inside(context, skull, () => {
      for (const side of [-1, 1])
        fill(
          context,
          glow(context, p(side * 4.2, -2.6), 0, 5.6, [
            hsl(8, 60, 5, 0.92),
            hsl(10, 60, 8, 0.6),
            hsl(12, 60, 10, 0),
          ]),
          () => {
            traceOval(context, p(side * 4.2, -2.6), 5.6, 4.2, side * 0.42, 0);
          },
        );
      // The ridge from his neck to his jaws, with the wrinkles of his anger at its lower end.
      stroke(context, hsl(30, 62, 70, 0.5), 1.3, () => {
        context.moveTo(-0.3, 10);
        context.lineTo(-0.2, -1);
      });
      stroke(context, hsl(10, 60, 7, 0.6), 0.6, () => {
        context.moveTo(0.7, 9);
        context.lineTo(0.7, -8);
        context.moveTo(-1.5, -1);
        context.lineTo(-1, -5.4);
        context.moveTo(2, -1);
        context.lineTo(1.6, -5.4);
      });
      stroke(context, hsl(10, 60, 7, 0.65), 1, () => {
        context.moveTo(-6, -8.2);
        context.quadraticCurveTo(0, -5.8, 6, -8.2);
      });
    });
  });
}

/** One heavy brow plate over an empty pit: a wedge of dark amber, thick at its inner end. `side` 1 is the right one. */
export function paintWatchmanBrow(side: 1 | -1): HTMLCanvasElement {
  const { width, height } = WATCHMAN_BROW;
  return canvasOf(width, height, SKIN_SCALE, (context) => {
    context.scale(side, -1);
    const plate = (shift: Point, grow: number) => () => {
      traceBlob(
        context,
        [
          p(-5.2, -2.2),
          p(-1, -2.6),
          p(4.4, -0.9),
          p(5.8, 0.8),
          p(3, 2.4),
          p(-2, 2.8),
          p(-5.6, 1.4),
        ].map(({ x, y }) => p(x * grow + shift.x, y * grow + shift.y)),
        0,
      );
    };
    for (const [grow, alpha] of [
      [1.08, 0.2],
      [1, 0.35],
    ] as const)
      fill(context, hsl(8, 60, 4, alpha), plate(p(0.2 * side, -0.9), grow));
    fill(
      context,
      glow(context, p(-1.6 * side, 1.4), 0, 7, [hsl(27, 56, 50), hsl(22, 58, 33), hsl(14, 60, 15)]),
      plate(p(0, 0), 0.96),
    );
    stroke(context, hsl(32, 62, 76, 0.55), 0.55, () => {
      context.moveTo(-4.2, 1.5);
      context.quadraticCurveTo(0, 2.6, 4, 1);
    });
    stroke(context, hsl(10, 60, 7, 0.4), 0.45, () => {
      context.moveTo(-4, -0.4);
      context.quadraticCurveTo(0, 0.4, 3.6, -0.2);
    });
  });
}

/** A direction as a point. */
const toward = (angle: number): Point => p(Math.cos(angle), Math.sin(angle));

/** One prism of a crystal, from its foot to its tip: three long faces and three small ones at the tip. */
type Prism = { foot: Point; angle: number; long: number; wide: number };

/** The tone of a face: light if it looks to the top left. */
function faceTone(angle: number, base: number): number {
  return base + 17 * Math.cos(angle - (3 * Math.PI) / 4);
}

/** Paints a prism. `broken` cuts its tip off: the end is a rough pale face. */
function paintPrism(
  context: CanvasRenderingContext2D,
  random: () => number,
  { foot, angle, long, wide }: Prism,
  broken: boolean,
): void {
  const along = toward(angle);
  const across = toward(angle + Math.PI / 2);
  const at = (far: number, side: number): Point =>
    p(foot.x + along.x * far + across.x * side, foot.y + along.y * far + across.y * side);
  const half = wide / 2;
  const neck = broken ? long : long - wide * between(random, 0.75, 1.05);
  const edge = half * between(random, 0.12, 0.3);
  const hue = between(random, 158, 174);
  const face = (points: Point[], tone: number, clear: number) => {
    const start = at(0, 0);
    const end = at(long, 0);
    const color = context.createLinearGradient(start.x, start.y, end.x, end.y);
    color.addColorStop(0, hsl(hue + 8, 30, Math.max(tone - 24, 7), clear));
    color.addColorStop(0.55, hsl(hue, 24, tone - 4, clear));
    color.addColorStop(1, hsl(hue - 6, 24, tone + 9, clear));
    fill(context, color, () => {
      points.forEach((point, index) => {
        if (index === 0) context.moveTo(point.x, point.y);
        else context.lineTo(point.x, point.y);
      });
      context.closePath();
    });
  };
  const left = faceTone(angle + Math.PI / 2, 45);
  const right = faceTone(angle - Math.PI / 2, 45);
  const middle = faceTone(angle, 52);
  // Its shade on the crystals under it.
  for (const [grow, alpha] of [
    [1.5, 0.1],
    [1.2, 0.16],
  ] as const)
    stroke(context, hsl(180, 40, 4, alpha), wide * grow, () => {
      const from = at(wide * 0.3, 0);
      const to = at(neck, 0);
      context.moveTo(from.x + 3, from.y - 4);
      context.lineTo(to.x + 3, to.y - 4);
    });
  face([at(0, half), at(neck, half), at(neck, edge), at(0, edge)], left, 1);
  face([at(0, edge), at(neck, edge), at(neck, -half * 0.55), at(0, -half * 0.55)], middle, 1);
  face([at(0, -half * 0.55), at(neck, -half * 0.55), at(neck, -half), at(0, -half)], right, 1);
  if (broken) {
    face(
      [
        at(neck - 2, half),
        at(neck + 4, half * 0.3),
        at(neck + 1, -half * 0.4),
        at(neck - 3, -half),
      ],
      64,
      0.9,
    );
    return;
  }
  const tip = at(long, edge * 0.3);
  face([at(neck, half), tip, at(neck, edge)], left + 10, 1);
  face([at(neck, edge), tip, at(neck, -half * 0.55)], middle + 13, 1);
  face([at(neck, -half * 0.55), tip, at(neck, -half)], right + 6, 1);
  // Its edges catch the light, softly. A veil and a crack lie in the clear stone.
  stroke(context, hsl(160, 30, 86, 0.4), 1.1, () => {
    for (const [from, to] of [
      [at(long * 0.35, edge), at(neck, edge)],
      [at(neck, edge), tip],
      [at(neck, half * 0.96), tip],
    ] as const) {
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    }
  });
  const veil = at(long * between(random, 0.4, 0.62), between(random, -0.2, 0.3) * wide);
  fill(
    context,
    glow(context, veil, 0, wide * 0.55, [
      hsl(158, 26, 84, 0.34),
      hsl(158, 26, 80, 0.14),
      hsl(158, 26, 76, 0),
    ]),
    () => {
      traceOval(context, veil, wide * 0.55, wide * 0.3, angle + 0.5, 0);
    },
  );
}

/** The dark rock around the foot of a crystal, with no edge: small crumbs lie around it. */
function paintFoot(context: CanvasRenderingContext2D, random: () => number, radius: number): void {
  const middle = p(3, -5);
  fill(
    context,
    glow(context, middle, 0, radius, [
      hsl(190, 26, 5, 0.75),
      hsl(190, 26, 6, 0.5),
      hsl(190, 26, 7, 0),
    ]),
    () => {
      traceOval(context, middle, radius, radius, 0, 0);
    },
  );
  for (let crumb = 0; crumb < 34; crumb++) {
    const at = toward(random() * 2 * Math.PI);
    const far = radius * between(random, 0.55, 0.92);
    const size = between(random, 1.2, 3.6);
    fill(context, hsl(168, 18, between(random, 20, 58), 0.8), () => {
      traceOval(context, p(at.x * far, at.y * far), size, size * 0.65, random() * 3, 0);
    });
  }
}

/** A large crystal from above: long prisms point to all sides, and short thick ones in the middle point at the camera. */
export function paintWatchCrystal(): HTMLCanvasElement {
  const { width, height } = WATCH_CRYSTAL_PICTURE;
  return canvasOf(width, height, CRYSTAL_SCALE, (context) => {
    const random = cosmeticRandom(8117);
    context.scale(1, -1);
    paintFoot(context, random, 82);
    const ring = (count: number, turn: number, from: number, long: number, wide: number): Prism[] =>
      Array.from({ length: count }, (_, index) => {
        const angle = turn + ((index + between(random, -0.2, 0.2)) / count) * 2 * Math.PI;
        const { x, y } = toward(angle);
        return {
          foot: p(x * from, y * from),
          angle,
          long: long * between(random, 0.72, 1.12),
          wide: wide * between(random, 0.75, 1.2),
        };
      });
    // The ones at the bottom right lie deepest: they come first.
    const depth = ({ angle }: Prism) => Math.cos(angle - (3 * Math.PI) / 4);
    for (const prisms of [
      ring(11, 0.2, 14, 60, 19),
      ring(8, 0.55, 8, 46, 23),
      ring(5, 0.1, 2, 32, 25),
    ])
      for (const prism of prisms.sort((one, other) => depth(one) - depth(other)))
        paintPrism(context, random, prism, false);
    // The one in the middle points at the camera: six faces around its tip.
    const tip = p(-3, 4);
    for (let side = 0; side < 6; side++) {
      const [from, to] = [
        toward(side * (Math.PI / 3) + 0.3),
        toward((side + 1) * (Math.PI / 3) + 0.3),
      ];
      fill(context, hsl(162, 24, faceTone(side * (Math.PI / 3) + 0.82, 62)), () => {
        context.moveTo(tip.x, tip.y);
        context.lineTo(from.x * 17, from.y * 17);
        context.lineTo(to.x * 17, to.y * 17);
        context.closePath();
      });
    }
    fill(
      context,
      glow(context, tip, 0, 26, [
        hsl(150, 40, 90, 0.5),
        hsl(156, 34, 80, 0.16),
        hsl(160, 30, 70, 0),
      ]),
      () => {
        traceOval(context, tip, 26, 26, 0, 0);
      },
    );
  });
}

/** What is left of a broken crystal: short stumps with rough ends, and pieces on the floor. */
export function paintWatchStump(): HTMLCanvasElement {
  const { width, height } = WATCH_CRYSTAL_PICTURE;
  return canvasOf(width, height, CRYSTAL_SCALE, (context) => {
    const random = cosmeticRandom(8123);
    context.scale(1, -1);
    paintFoot(context, random, 74);
    for (let number = 0; number < 11; number++) {
      const angle = (number / 11) * 2 * Math.PI + between(random, -0.2, 0.2);
      const { x, y } = toward(angle);
      const from = number < 6 ? 24 : 8;
      paintPrism(
        context,
        random,
        {
          foot: p(x * from, y * from),
          angle,
          long: between(random, 7, 15),
          wide: between(random, 12, 19),
        },
        true,
      );
    }
    for (let piece = 0; piece < 15; piece++) {
      const { x, y } = toward(random() * 2 * Math.PI);
      const far = between(random, 46, 76);
      const long = between(random, 6, 13);
      paintPrism(
        context,
        random,
        { foot: p(x * far, y * far), angle: random() * 6.3, long, wide: long * 0.42 },
        false,
      );
    }
  });
}
