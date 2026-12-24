import { CHESTNUTS } from "../content/chestnuts.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, FULL, glow, stroke, traceBlob, traceOval } from "./paint-canvas.ts";
import { blob, hsl } from "./paint-shapes.ts";

/**
 * The painted pictures of "Chestnut Rain" (`chestnuts-view.ts`), from above, on two sheets. The small things: a green
 * husk with its spines, a chestnut that rolls (its pale spot goes around it), an acorn, half an empty husk, a spine, three
 * dry leaves, a soft shade, the ring that closes around the place where a thing lands, and the crumbs of a feast. The large
 * things: a twig, and the giant husk, whole and open. The light comes from the top left.
 */

type Context = CanvasRenderingContext2D;

/** The pictures of a rolling chestnut: the first and the last one show no pale spot. */
export const NUT_ROLL = 8;
export const NUT_FRAMES = {
  ...{ husk: 0, roll: 1, acorn: 9, shell: 10, spine: 11, leaf: 12, shade: 15, ring: 16 },
  ...{ crumbs: 17 },
} as const;
export const NUT_FRAME_COUNT = 18;
export const NUT_LEAVES = 3;
/** Half the side of the picture of a small thing. */
export const NUT_HALF = 64;

export const GIANT_FRAMES = { whole: 0, thin: 1, wide: 2, open: 3, twig: 4 } as const;
export const GIANT_FRAME_COUNT = 5;
export const GIANT_HALF = 200;

/** A sheet with `count` pictures side by side: `at` paints one of them around (0, 0). */
function sheetOf(
  half: number,
  count: number,
  scale: number,
  paint: (at: (frame: number, draw: (context: Context) => void) => void) => void,
): HTMLCanvasElement {
  const side = half * 2;
  return canvasOf(side * count, side, scale, (context) => {
    paint((frame, draw) => {
      context.save();
      context.translate((frame + 0.5 - count / 2) * side, 0);
      context.beginPath();
      context.rect(-half, -half, side, side);
      context.clip();
      draw(context);
      context.restore();
    });
  });
}

/** A round husk with this radius: a soft green body, warts, and spines that stand out to all sides. */
function paintHusk(context: Context, radius: number, spines: number, seed: number): void {
  const random = cosmeticRandom(seed);
  const spine = (angle: number, from: number, to: number, wide: number, color: string) => {
    const across = { x: -Math.sin(angle) * wide, y: Math.cos(angle) * wide };
    const root = { x: Math.cos(angle) * from, y: Math.sin(angle) * from };
    fill(context, color, () => {
      context.moveTo(root.x + across.x, root.y + across.y);
      context.lineTo(Math.cos(angle) * to, Math.sin(angle) * to);
      context.lineTo(root.x - across.x, root.y - across.y);
    });
  };
  // The lit side is the top left: on a canvas, y goes down.
  const lit = (angle: number) => Math.cos(angle - 1.25 * Math.PI);
  for (let index = 0; index < spines; index++) {
    const angle = ((index + (random() - 0.5) * 0.6) / spines) * FULL;
    const tone = 30 + lit(angle) * 10;
    const long = radius * (1.18 + random() * 0.14);
    spine(angle, radius * 0.86, long, radius * 0.055, hsl(56, 28, tone));
  }
  fill(
    context,
    glow(context, { x: -radius * 0.36, y: -radius * 0.4 }, 0, radius * 1.5, [
      hsl(62, 30, 43),
      hsl(66, 32, 31),
      hsl(72, 34, 17),
    ]),
    () => {
      traceBlob(context, blob(random, { x: 0, y: 0 }, radius * 0.97, 0.03, 18), 0);
    },
  );
  // The spines that point to the camera: short in the middle, longer at the edge, each one with its small shade.
  const rings = Math.round(4 + radius / 40);
  for (let ring = 1; ring <= rings; ring++) {
    const far = (ring / (rings + 0.4)) * radius;
    const count = Math.round(ring * (radius > 100 ? 7 : 5.6));
    for (let index = 0; index < count; index++) {
      const angle = ((index + random() * 0.55) / count) * FULL + ring;
      const long = radius * (0.05 + 0.17 * (far / radius));
      const wide = Math.max(radius * 0.028, 1.5);
      context.save();
      context.translate(radius * 0.025, radius * 0.035);
      spine(angle, far * 0.96, far + long, wide * 1.3, "rgba(24, 30, 6, 0.42)");
      context.restore();
      const light = 42 + lit(angle) * 9 * (far / radius) - (far / radius) * 4;
      spine(angle, far * 0.96, far + long, wide, hsl(50 + random() * 8, 28, light));
    }
  }
}

/** A chestnut: dark brown lacquer, and its pale spot at `part` of its way over the front (-1 to 1), or none. */
function paintChestnut(context: Context, radius: number, spot: number | null): void {
  const middle = { x: -radius * 0.34, y: -radius * 0.38 };
  fill(
    context,
    glow(context, middle, 0, radius * 1.5, ["#a4623a", "#743a1e", "#4a2010", "#26100a"]),
    () => {
      context.arc(0, 0, radius, 0, FULL);
    },
  );
  context.save();
  context.beginPath();
  context.arc(0, 0, radius, 0, FULL);
  context.clip();
  // The fine grain of the lacquer lies across its way.
  stroke(context, "rgba(30, 10, 4, 0.2)", 1.4, () => {
    for (const across of [-0.62, -0.3, 0.06, 0.4, 0.72]) {
      context.moveTo(-radius, across * radius);
      context.quadraticCurveTo(0, across * radius * 1.35, radius, across * radius);
    }
  });
  if (spot !== null) {
    const flat = Math.sqrt(Math.max(1 - spot * spot, 0.02));
    const at = { x: spot * radius * 0.94, y: 0 };
    fill(context, "rgba(40, 16, 6, 0.5)", () => {
      traceOval(context, at, radius * 0.56 * flat, radius * 0.6, 0, 0);
    });
    fill(
      context,
      glow(context, { x: at.x - radius * 0.1, y: -radius * 0.2 }, 0, radius * 0.8, [
        "#c9ab80",
        "#a98659",
        "#7d5b38",
      ]),
      () => {
        traceOval(context, at, radius * 0.5 * flat, radius * 0.54, 0, 0);
      },
    );
  }
  context.restore();
}

function paintAcorn(context: Context): void {
  fill(context, glow(context, { x: -8, y: -12 }, 0, 46, ["#b98a4a", "#8a5c2b", "#4e2f14"]), () => {
    context.moveTo(-27, 2);
    context.bezierCurveTo(-26, 34, -10, 48, 0, 56);
    context.bezierCurveTo(10, 48, 26, 34, 27, 2);
  });
  fill(context, glow(context, { x: -10, y: -22 }, 0, 48, ["#94805a", "#665335", "#382a17"]), () => {
    context.moveTo(-32, 4);
    context.bezierCurveTo(-36, -40, 36, -40, 32, 4);
    context.quadraticCurveTo(0, 14, -32, 4);
  });
  fill(context, "rgba(36, 25, 12, 0.42)", () => {
    for (let row = 0; row < 4; row++)
      for (let place = -3; place <= 3; place++)
        traceOval(context, { x: place * 9 + (row % 2) * 4, y: -20 + row * 7 }, 3.4, 2, 0, 0);
  });
  stroke(context, "#4c3a22", 6, () => {
    context.moveTo(0, -28);
    context.quadraticCurveTo(2, -40, 8, -46);
  });
}

/** Half an empty husk: the pale soft inside, and the spines around it. It is open to the right. */
function paintShell(context: Context, radius: number): void {
  fill(context, hsl(70, 34, 26), () => {
    for (let index = 0; index < 17; index++) {
      const angle = Math.PI / 2 + ((index + 0.3) / 17) * Math.PI;
      const at = (far: number, turn: number): [number, number] => [
        Math.cos(angle + turn) * far,
        Math.sin(angle + turn) * far,
      ];
      context.moveTo(...at(radius * 0.9, -0.07));
      context.lineTo(...at(radius * 1.2, 0));
      context.lineTo(...at(radius * 0.9, 0.07));
    }
  });
  const half = (size: number) => () => {
    context.moveTo(radius * 0.12, -radius * size);
    context.bezierCurveTo(
      ...([-radius * size * 1.25, -radius * size, -radius * size * 1.25, radius * size] as const),
      ...([radius * 0.12, radius * size] as const),
    );
    context.quadraticCurveTo(-radius * 0.1, 0, radius * 0.12, -radius * size);
  };
  const outer = glow(context, { x: -radius * 0.6, y: -radius * 0.5 }, 0, radius * 1.6, [
    hsl(60, 30, 37),
    hsl(68, 32, 19),
  ]);
  fill(context, outer, half(1));
  const inner = glow(context, { x: -radius * 0.1, y: radius * 0.3 }, 0, radius, [
    "#b3a583",
    "#8c7c58",
    "#544729",
  ]);
  fill(context, inner, half(0.78));
}

function paintLeaf(context: Context, hue: number, light: number, wide: number): void {
  const color = glow(context, { x: -18, y: -22 }, 0, 82, [
    hsl(hue, 44, light + 9),
    hsl(hue, 46, light),
    hsl(hue - 6, 48, light - 13),
  ]);
  fill(context, color, () => {
    context.moveTo(-56, 0);
    context.bezierCurveTo(-26, -wide * 0.7, 18, -wide * 1.3, 56, 4);
    context.bezierCurveTo(16, wide * 1.2, -24, wide * 0.8, -56, 0);
  });
  // The far half lies in its own shade.
  fill(context, "rgba(34, 14, 4, 0.2)", () => {
    context.moveTo(-56, 0);
    context.quadraticCurveTo(0, 4, 56, 4);
    context.bezierCurveTo(16, wide * 1.2, -24, wide * 0.8, -56, 0);
  });
  stroke(context, hsl(hue + 6, 34, light + 12, 0.6), 2, () => {
    context.moveTo(-62, 0);
    context.quadraticCurveTo(0, 3, 52, 4);
    for (const place of [-30, -10, 10, 28]) {
      context.moveTo(place, 2);
      context.lineTo(place + 13, -wide * 0.62);
      context.moveTo(place, 2);
      context.lineTo(place + 13, wide * 0.6);
    }
  });
}

/** The crumbs that the pests eat: broken pieces of nuts and a trodden leaf. */
function paintCrumbs(context: Context): void {
  const random = cosmeticRandom(91);
  fill(
    context,
    glow(context, { x: 3, y: 5 }, 0, 60, ["rgba(20,12,4,.5)", "rgba(20,12,4,0)"]),
    () => {
      context.arc(3, 5, 60, 0, FULL);
    },
  );
  for (let index = 0; index < 34; index++) {
    const angle = random() * FULL;
    const far = Math.sqrt(random()) * 42;
    const size = 4 + random() * 8;
    const at = { x: Math.cos(angle) * far, y: Math.sin(angle) * far };
    fill(context, "rgba(20, 10, 3, 0.4)", () => {
      traceBlob(context, blob(random, { x: at.x + 2, y: at.y + 3 }, size, 0.3, 6), 0);
    });
    fill(context, hsl(30 + random() * 10, 30, 27 + random() * 20), () => {
      traceBlob(context, blob(random, at, size, 0.3, 6), 0);
    });
  }
}

export function paintNuts(): HTMLCanvasElement {
  return sheetOf(NUT_HALF, NUT_FRAME_COUNT, 1.7, (at) => {
    at(NUT_FRAMES.husk, (context) => {
      paintHusk(context, 48, 40, 5);
    });
    for (let index = 0; index < NUT_ROLL; index++) {
      const part = (index / (NUT_ROLL / 2)) * Math.PI - Math.PI / 2;
      // One half of the turn shows the pale spot, the other half hides it.
      const spot = index <= NUT_ROLL / 2 ? Math.sin(part) : null;
      at(NUT_FRAMES.roll + index, (context) => {
        paintChestnut(context, 58, spot);
      });
    }
    at(NUT_FRAMES.acorn, paintAcorn);
    at(NUT_FRAMES.shell, (context) => {
      paintShell(context, 50);
    });
    at(NUT_FRAMES.spine, (context) => {
      fill(context, "rgba(30, 36, 8, 0.5)", () => {
        traceOval(context, { x: 0, y: 3 }, 60, 13, 0, 0);
      });
      fill(context, hsl(60, 38, 60), () => {
        context.moveTo(-56, -12);
        context.quadraticCurveTo(10, -9, 62, 0);
        context.quadraticCurveTo(10, 9, -56, 12);
      });
    });
    for (const [index, [hue, light, wide]] of (
      [
        [16, 31, 27],
        [27, 34, 22],
        [35, 36, 31],
      ] as const
    ).entries())
      at(NUT_FRAMES.leaf + index, (context) => {
        paintLeaf(context, hue, light, wide);
      });
    at(NUT_FRAMES.shade, (context) => {
      const colors = [0.8, 0.78, 0.68, 0.44, 0.15, 0].map(
        (part) => `rgba(16, 8, 4, ${String(part)})`,
      );
      fill(context, glow(context, { x: 0, y: 0 }, 0, 62, colors), () => {
        context.arc(0, 0, 62, 0, FULL);
      });
    });
    at(NUT_FRAMES.ring, (context) => {
      for (const [width, clear] of [
        [9, 0.1],
        [5, 0.2],
        [1.8, 0.7],
      ] as const)
        stroke(context, `rgba(238, 146, 96, ${String(clear)})`, width, () => {
          context.arc(0, 0, 54, 0, FULL);
        });
    });
    at(NUT_FRAMES.crumbs, paintCrumbs);
  });
}

/** A whole twig: crooked wood with its bark, two short side twigs, dry leaves and an acorn at each end. */
function paintTwig(context: Context): void {
  const half = CHESTNUTS.twigHalf;
  const wood = (color: string, width: number, shift: number) => {
    stroke(context, color, width, () => {
      context.moveTo(-half, 8 + shift);
      context.quadraticCurveTo(-60, -16 + shift, 0, shift);
      context.quadraticCurveTo(70, 18 + shift, half, -6 + shift);
    });
    stroke(context, color, width * 0.55, () => {
      context.moveTo(-70, -6 + shift);
      context.quadraticCurveTo(-34, -34 + shift, -14, -46 + shift);
      context.moveTo(60, 10 + shift);
      context.quadraticCurveTo(88, 36 + shift, 116, 44 + shift);
    });
  };
  const leafAt = (x: number, y: number, turn: number, size: number, hue: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    context.scale(size, size);
    paintLeaf(context, hue, 34, 26);
    context.restore();
  };
  leafAt(-128, -26, -0.9, 0.8, 18);
  leafAt(20, -34, -0.5, 0.72, 30);
  wood("#2e1d10", 27, 3);
  wood("#5b3d24", 22, 0);
  wood("#866041", 9, -5);
  stroke(context, "rgba(34, 20, 10, 0.5)", 2, () => {
    for (let place = -140; place < 150; place += 22) {
      context.moveTo(place, place * 0.05 - 5);
      context.quadraticCurveTo(place + 9, place * 0.05 - 1, place + 6, place * 0.05 + 8);
    }
  });
  leafAt(126, 58, 0.5, 0.8, 24);
  leafAt(-26, -58, -0.7, 0.66, 14);
  for (const [x, turn] of [
    [-half, 1.5],
    [half, -1.6],
  ] as const) {
    context.save();
    context.translate(x + Math.sign(x) * 4, 4);
    context.rotate(turn);
    context.scale(0.5, 0.5);
    paintAcorn(context);
    context.restore();
  }
}

/** The three seams of the giant husk, open by `gap`: the brown lacquer of the chestnuts shines out of them. */
function paintSeams(context: Context, gap: number, far: number): void {
  const random = cosmeticRandom(28);
  const seam = (wide: number, reach: number) => () => {
    for (let part = 0; part < 3; part++) {
      const angle = -Math.PI / 2 + (part * FULL) / 3;
      const way = { x: Math.cos(angle), y: Math.sin(angle) };
      const side: { x: number; y: number }[] = [];
      for (let step = 0; step <= 6; step++) {
        const at = (step / 6) * reach;
        const half = wide * Math.sin(((step / 6) * 0.9 + 0.1) * Math.PI) * (0.8 + random() * 0.4);
        side.push({ x: at, y: half + (step % 2) * wide * 0.3 });
      }
      const line = [...side, ...side.toReversed().map(({ x, y }) => ({ x, y: -y * 0.8 }))];
      line.forEach(({ x, y }, index) => {
        const to = [x * way.x - y * way.y, x * way.y + y * way.x] as const;
        if (index === 0) context.moveTo(...to);
        else context.lineTo(...to);
      });
      context.closePath();
    }
  };
  fill(context, "rgba(18, 20, 6, 0.55)", seam(gap * 1.5, far * 1.05));
  fill(context, "#a8976b", seam(gap * 1.2, far));
  fill(
    context,
    glow(context, { x: -30, y: -34 }, 0, 130, ["#9a5a34", "#5c2b15", "#2c130a"]),
    seam(gap * 0.85, far * 0.94),
  );
}

export function paintGiantHusk(): HTMLCanvasElement {
  return sheetOf(GIANT_HALF, GIANT_FRAME_COUNT, 1.3, (at) => {
    at(GIANT_FRAMES.whole, (context) => {
      paintHusk(context, 146, 64, 17);
    });
    at(GIANT_FRAMES.thin, (context) => {
      paintSeams(context, 8, 92);
    });
    at(GIANT_FRAMES.wide, (context) => {
      paintSeams(context, 21, 128);
    });
    at(GIANT_FRAMES.open, (context) => {
      // Three parts, opened as a flower, with the pale inside.
      const hollow = ["rgba(16, 9, 4, 0.55)", "rgba(16, 9, 4, 0.45)", "rgba(16, 9, 4, 0)"];
      fill(context, glow(context, { x: 0, y: 0 }, 0, 150, hollow), () => {
        context.arc(0, 0, 150, 0, FULL);
      });
      for (let part = 0; part < 3; part++) {
        context.save();
        context.rotate(Math.PI / 6 + (part * FULL) / 3 + part * 0.09);
        context.translate(-88, 0);
        paintShell(context, 82);
        context.restore();
      }
    });
    at(GIANT_FRAMES.twig, paintTwig);
  });
}

/** The size of the sign with the count of the struck pests, in field units. */
export const CHESTNUT_SIGN = { wide: 200, high: 92 };

/** The painted sign with the count: a small board with a chestnut on it. */
export function paintChestnutSign(struck: number, goal: number): HTMLCanvasElement {
  const { wide, high } = CHESTNUT_SIGN;
  return canvasOf(wide, high, 1.6, (context) => {
    const done = struck >= goal;
    const board = () => {
      context.roundRect(-94, -40, 188, 80, 14);
    };
    context.save();
    context.translate(3, 5);
    fill(context, "rgba(20, 12, 4, 0.35)", board);
    context.restore();
    const card = context.createLinearGradient(-60, -40, 60, 40);
    card.addColorStop(0, done ? "#fff3c2" : "#e9dcc0");
    card.addColorStop(1, done ? "#e9c96a" : "#bfa985");
    fill(context, card, board);
    context.save();
    context.translate(-60, 0);
    paintChestnut(context, 26, 0.35);
    context.restore();
    context.font = "italic 32px Impact, Haettenschweiler, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = done ? "#6a4a08" : "#4a2c18";
    context.fillText(`${String(Math.min(struck, goal))}/${String(goal)}`, 26, 3);
  });
}
