import { withLight } from "./with-light.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";

/**
 * The painted pictures of the fight with the giant centipede (`centipede-marks-view.ts`), all seen from above: its heap
 * of dead leaves, single dead leaves that lie over its body, the bulge of the leaves over it when it crawls under them,
 * the mark of its burst, the hole that it leaves, and the arrow at the gap of its ring.
 */

type Context = CanvasRenderingContext2D;

/** The hot pink of all enemy danger (see `drops-view.ts`). */
const HOT_PINK = "#ff2e88";

/** A kind of dead leaf: its color in the light, in the middle and in the shade, and the color of its veins. */
type DryTone = { lit: string; middle: string; shade: string; vein: string };

/** Brown, red-brown, grey-brown and dark: no golden leaf, because golden is only the pollen. */
const TONES: readonly DryTone[] = [
  { lit: "#b07a4c", middle: "#80502c", shade: "#3c2110", vein: "#d2a67c" },
  { lit: "#a4603c", middle: "#73371f", shade: "#33150b", vein: "#cc906c" },
  { lit: "#94806a", middle: "#66533f", shade: "#2e241a", vein: "#bcaa92" },
  { lit: "#7c4e32", middle: "#533020", shade: "#24120b", vein: "#a87c5c" },
];

/** The outline of a dead leaf along +x, around its middle: pointed, with a wavy edge, a little bent. */
function leafOutline(context: Context, long: number, wide: number, bend: number): void {
  const steps = 18;
  const side = (way: 1 | -1, t: number) => {
    const body = Math.sin(Math.PI * t ** 0.85) ** 0.8;
    const wave = 1 + 0.07 * Math.sin(t * 34 + way);
    return {
      x: (t - 0.5) * long,
      y: way * wide * 0.5 * body * wave + bend * Math.sin(Math.PI * t),
    };
  };
  context.beginPath();
  for (let step = 0; step <= steps; step++) {
    const { x, y } = side(-1, step / steps);
    if (step === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
  for (let step = steps; step >= 0; step--) {
    const { x, y } = side(1, step / steps);
    context.lineTo(x, y);
  }
  context.closePath();
}

/** One dead leaf: where it lies, its turn, its length in pixels, its light (1 is normal), and its random numbers. */
type DryLeaf = { x: number; y: number; angle: number; long: number; light: number };

/** Paints one dead leaf with its own shade on the leaves under it, its light side, its veins and its curled edge. */
function paintDryLeaf(context: Context, random: () => number, leaf: DryLeaf): void {
  const { x, y, angle, long, light } = leaf;
  const tone = TONES[Math.floor(random() * TONES.length)] ?? TONES[0];
  if (tone === undefined) return;
  const wide = long * (0.42 + 0.16 * random());
  const bend = (random() - 0.5) * long * 0.2;
  context.save();
  context.translate(x, y);
  // The shade falls to the bottom right, whatever the turn of the leaf.
  context.save();
  context.translate(long * 0.05, long * 0.07);
  context.rotate(angle);
  leafOutline(context, long * 1.02, wide * 1.05, bend);
  context.fillStyle = "rgba(10, 5, 2, 0.42)";
  context.fill();
  context.restore();

  context.rotate(angle);
  leafOutline(context, long, wide, bend);
  // The light comes from the top left: in the turned leaf, its direction turns back.
  const toLight = { x: Math.cos(-2.3 - angle), y: Math.sin(-2.3 - angle) };
  const reach = wide * 0.75;
  const gradient = context.createLinearGradient(
    toLight.x * reach,
    toLight.y * reach,
    -toLight.x * reach,
    -toLight.y * reach,
  );
  gradient.addColorStop(0, withLight(tone.lit, light));
  gradient.addColorStop(0.5, withLight(tone.middle, light));
  gradient.addColorStop(1, withLight(tone.shade, light));
  context.fillStyle = gradient;
  context.fill();
  context.strokeStyle = "rgba(24, 10, 4, 0.8)";
  context.lineWidth = Math.max(long * 0.018, 1);
  context.stroke();
  // Its veins.
  context.strokeStyle = withLight(tone.vein, light);
  context.globalAlpha = 0.6;
  context.lineWidth = Math.max(long * 0.022, 1);
  context.beginPath();
  context.moveTo(-long * 0.56, bend * 0.1);
  context.quadraticCurveTo(0, bend * 2, long * 0.46, bend * 0.1);
  context.stroke();
  context.lineWidth = Math.max(long * 0.012, 0.7);
  context.globalAlpha = 0.42;
  context.beginPath();
  for (const t of [0.24, 0.38, 0.52, 0.66]) {
    const start = { x: (t - 0.5) * long, y: bend * Math.sin(Math.PI * t) };
    for (const way of [1, -1]) {
      context.moveTo(start.x, start.y);
      context.quadraticCurveTo(
        start.x + long * 0.07,
        start.y + way * wide * 0.2,
        start.x + long * 0.15,
        start.y + way * wide * 0.36 * Math.sin(Math.PI * t) ** 0.6,
      );
    }
  }
  context.stroke();
  context.restore();
}

/** A soft round shade or light: `inner` in the middle, clear at its edge. */
function softDisc(
  context: Context,
  at: { x: number; y: number; radius: number; flat: number },
  stops: readonly [number, string][],
): void {
  context.save();
  context.translate(at.x, at.y);
  context.scale(1, at.flat);
  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, at.radius);
  for (const [place, color] of stops) gradient.addColorStop(place, color);
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(0, 0, at.radius, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

/** The size of the picture of the heap in pixels. */
export const HEAP_PICTURE = { width: 1024, height: 860 };

/**
 * Paints its heap: a ring of dead leaves around a dark hollow, in which it lies curled up. The leaves get smaller,
 * darker and fewer to the outside: the heap has no edge.
 */
export function paintHeap(context: Context): void {
  const { width, height } = HEAP_PICTURE;
  const random = cosmeticRandom(47);
  const middle = { x: width / 2, y: height / 2 };
  const flat = 0.8;
  softDisc(context, { x: middle.x + 12, y: middle.y + 22, radius: 490, flat }, [
    [0, "rgba(14, 7, 3, 0.7)"],
    [0.55, "rgba(14, 7, 3, 0.5)"],
    [1, "rgba(14, 7, 3, 0)"],
  ]);
  const leaves = Array.from({ length: 300 }, () => {
    const around = random() * Math.PI * 2;
    // Most leaves are on the wall around the hollow. To the outside there are fewer and fewer.
    const reach = 0.3 + 0.36 * random() + 0.32 * random() ** 2.2;
    return { around, reach, angle: random() * Math.PI * 2, size: random() };
  }).sort((a, b) => b.reach - a.reach);
  for (const { around, reach, angle, size } of leaves) {
    const wall = 1 - Math.min(Math.abs(reach - 0.46) / 0.4, 1);
    paintDryLeaf(context, random, {
      x: middle.x + Math.cos(around) * reach * 480,
      y: middle.y + Math.sin(around) * reach * 480 * flat,
      angle,
      long: 58 + 34 * size + 34 * wall,
      light: 0.42 + 0.36 * wall - 0.1 * Math.sin(around) * wall,
    });
  }
  // The hollow: small dark leaves, and its shade.
  for (let index = 0; index < 90; index++) {
    const around = random() * Math.PI * 2;
    const reach = Math.sqrt(random()) * 0.34;
    paintDryLeaf(context, random, {
      x: middle.x + Math.cos(around) * reach * 480,
      y: middle.y + Math.sin(around) * reach * 480 * flat,
      angle: random() * Math.PI * 2,
      long: 46 + 26 * random(),
      light: 0.5,
    });
  }
  softDisc(context, { x: middle.x, y: middle.y, radius: 220, flat }, [
    [0, "rgba(10, 5, 2, 0.4)"],
    [0.6, "rgba(10, 5, 2, 0.28)"],
    [1, "rgba(10, 5, 2, 0)"],
  ]);
}

/** The size of the picture of one loose leaf in pixels. */
export const LOOSE_PICTURE = { width: 256, height: 192 };

/** How many different loose leaves there are. */
export const LOOSE_LEAVES = 3;

/** Paints a loose dead leaf that points to the right. */
export function paintLooseLeaf(context: Context, index: number): void {
  const { width, height } = LOOSE_PICTURE;
  paintDryLeaf(context, cosmeticRandom(11 + index * 7), {
    x: width / 2 - 6,
    y: height / 2 - 6,
    angle: 0,
    long: 212,
    light: 1.02,
  });
}

/** The size of the pictures of the bulge, of the mark of the burst, and of the hole in pixels. */
export const ROUND_PICTURE = { width: 384, height: 384 };

/** Paints leaves in rings around the middle: each lies with its tip to the outside. */
function leavesAround(
  context: Context,
  random: () => number,
  rings: readonly { reach: number; count: number; long: number; light: number }[],
): void {
  const middle = ROUND_PICTURE.width / 2;
  for (const { reach, count, long, light } of rings) {
    for (let index = 0; index < count; index++) {
      const around = ((index + random() * 0.7) / count) * Math.PI * 2;
      const far = reach * (0.86 + 0.28 * random());
      paintDryLeaf(context, random, {
        x: middle + Math.cos(around) * far,
        y: middle + Math.sin(around) * far,
        angle: around + (random() - 0.5) * 1.1,
        long: long * (0.8 + 0.4 * random()),
        light: light - 0.16 * Math.sin(around - 0.6),
      });
    }
  }
}

/** Paints the bulge of the leaves over its body while it crawls under them: a small hill of leaves with its shade. */
export function paintBulge(context: Context): void {
  const middle = ROUND_PICTURE.width / 2;
  softDisc(context, { x: middle + 8, y: middle + 12, radius: 170, flat: 1 }, [
    [0, "rgba(12, 6, 2, 0.75)"],
    [0.6, "rgba(12, 6, 2, 0.45)"],
    [1, "rgba(12, 6, 2, 0)"],
  ]);
  leavesAround(context, cosmeticRandom(23), [
    { reach: 108, count: 11, long: 88, light: 0.58 },
    { reach: 62, count: 8, long: 98, light: 0.74 },
    { reach: 20, count: 3, long: 104, light: 0.9 },
  ]);
}

/** Paints the mark of its burst: lifted leaves around a hot pink light that shines through the cracks between them. */
export function paintBurstMark(context: Context): void {
  const middle = ROUND_PICTURE.width / 2;
  const random = cosmeticRandom(61);
  softDisc(context, { x: middle, y: middle, radius: 188, flat: 1 }, [
    [0, "rgba(255, 90, 160, 0.95)"],
    [0.45, "rgba(255, 46, 136, 0.8)"],
    [0.8, "rgba(120, 12, 56, 0.6)"],
    [1, "rgba(74, 10, 28, 0)"],
  ]);
  leavesAround(context, random, [
    { reach: 134, count: 13, long: 88, light: 0.66 },
    { reach: 88, count: 9, long: 92, light: 0.8 },
    { reach: 36, count: 4, long: 84, light: 0.92 },
  ]);
  // Its edge: a broken hot line, as on the marks of the other bosses.
  context.strokeStyle = HOT_PINK;
  context.shadowColor = HOT_PINK;
  context.shadowBlur = 14;
  context.lineWidth = 7;
  context.lineCap = "round";
  context.setLineDash([30, 24]);
  context.beginPath();
  context.arc(middle, middle, 172, 0, Math.PI * 2);
  context.stroke();
  context.shadowBlur = 0;
  context.strokeStyle = "#ffd0e4";
  context.lineWidth = 2;
  context.stroke();
}

/** Paints a hole in the leaves: dark earth, and the leaves that it threw up around it. */
export function paintHole(context: Context): void {
  const middle = ROUND_PICTURE.width / 2;
  const random = cosmeticRandom(83);
  softDisc(context, { x: middle + 4, y: middle + 6, radius: 186, flat: 1 }, [
    [0, "rgba(12, 6, 3, 0.95)"],
    [0.5, "rgba(16, 8, 4, 0.8)"],
    [1, "rgba(16, 8, 4, 0)"],
  ]);
  leavesAround(context, random, [
    { reach: 138, count: 15, long: 60, light: 0.8 },
    { reach: 98, count: 11, long: 62, light: 1 },
  ]);
  softDisc(context, { x: middle, y: middle, radius: 82, flat: 1 }, [
    [0, "rgba(5, 2, 1, 1)"],
    [0.65, "rgba(8, 4, 2, 0.92)"],
    [1, "rgba(8, 4, 2, 0)"],
  ]);
}

/** The size of the picture of the arrow at the gap in pixels. */
export const WAY_OUT_PICTURE = { width: 256, height: 192 };

/** Paints the arrow of the way out of its ring: two pale chevrons that point to the right. White is not danger. */
export function paintWayOut(context: Context): void {
  const { width, height } = WAY_OUT_PICTURE;
  context.translate(width / 2, height / 2);
  context.lineJoin = "round";
  context.lineCap = "round";
  for (const [x, alpha] of [
    [-34, 0.6],
    [30, 1],
  ] as const) {
    const chevron = () => {
      context.beginPath();
      context.moveTo(x - 24, -50);
      context.lineTo(x + 26, 0);
      context.lineTo(x - 24, 50);
      context.stroke();
    };
    context.globalAlpha = alpha;
    context.strokeStyle = "rgba(8, 24, 22, 0.75)";
    context.lineWidth = 30;
    chevron();
    context.strokeStyle = "#e6fff6";
    context.lineWidth = 17;
    chevron();
  }
}
