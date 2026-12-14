import { cosmeticRandom } from "./cosmetic-random.ts";
import { between, FULL, hsl } from "./paint-shapes.ts";

/**
 * The painted giant cream cake of the Lord of the Flies (`cream-cake-view.ts`), seen from above: a plate, the cake with
 * its smooth cream, a ring of piped cream roses with dark cherries, flakes of chocolate, and the hole in the middle where
 * he eats. At each new phase, a big piece of it is gone: the layers of sponge and jam show at the cut.
 * The cream is a dull, warm grey: the pink shots and the figures stay clear on it.
 */

type Context = CanvasRenderingContext2D;

/** The size of the picture in pixels, and its size in the field. */
export const CAKE_PICTURE = { width: 1024, height: 1024, units: 700 };

/** The state of the cake: whole, one piece gone (phase 2), or a ruin (phase 3). */
export type CakeStage = 0 | 1 | 2;

/** The radius of the cake and of the plate in field units. */
const CAKE = 275;
const PLATE = 338;

/** The pieces that are gone at each stage: the two angles (0 is to the right, more is down in the picture). */
const CUTS: readonly (readonly { from: number; to: number; stage: CakeStage }[])[] = [
  [],
  [{ from: 0.18, to: 0.92, stage: 1 }],
  [
    { from: 0.18, to: 0.92, stage: 1 },
    { from: 2.02, to: 2.98, stage: 2 },
  ],
];

const CREAM = { light: hsl(38, 30, 72), main: hsl(36, 25, 63), shade: hsl(30, 20, 49) };
const SPONGE = { light: hsl(36, 40, 56), dark: hsl(30, 38, 40) };
const JAM = hsl(352, 52, 27);
const CHOCOLATE = hsl(18, 36, 20);

/** A round shape with a wavy edge: `waves` bumps of the size `high`. */
function traceWavy(
  context: Context,
  x: number,
  y: number,
  radius: number,
  waves: number,
  high: number,
  turn = 0,
): void {
  context.beginPath();
  const steps = Math.max(waves * 6, 48);
  for (let index = 0; index <= steps; index++) {
    const angle = (index / steps) * FULL;
    const far = radius + high * Math.cos(angle * waves + turn);
    const px = x + Math.cos(angle) * far;
    const py = y + Math.sin(angle) * far;
    if (index === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
}

/** A rose of piped cream: a wavy heap with a swirl. */
function rose(context: Context, x: number, y: number, radius: number, turn: number): void {
  traceWavy(context, x + 3, y + 5, radius, 8, radius * 0.1, turn);
  context.fillStyle = "rgba(48, 30, 20, 0.35)";
  context.fill();
  traceWavy(context, x, y, radius, 8, radius * 0.12, turn);
  context.fillStyle = CREAM.main;
  context.fill();
  context.lineWidth = 3;
  context.strokeStyle = hsl(28, 22, 34);
  context.stroke();
  traceWavy(context, x - radius * 0.06, y - radius * 0.1, radius * 0.7, 8, radius * 0.09, turn + 1);
  context.fillStyle = CREAM.light;
  context.fill();
  context.beginPath();
  for (let step = 0; step <= 26; step++) {
    const part = step / 26;
    const angle = turn + part * FULL * 1.6;
    const far = radius * 0.66 * (1 - part);
    const px = x + Math.cos(angle) * far;
    const py = y + Math.sin(angle) * far;
    if (step === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.lineWidth = 2.5;
  context.strokeStyle = CREAM.shade;
  context.stroke();
}

/** A dark cherry with a stem and a glint. */
function cherry(context: Context, x: number, y: number, radius: number, stem: number): void {
  context.beginPath();
  context.moveTo(x, y);
  context.quadraticCurveTo(
    x + Math.cos(stem) * radius * 1.4,
    y + Math.sin(stem) * radius * 1.4 - 8,
    x + Math.cos(stem) * radius * 2.4,
    y + Math.sin(stem) * radius * 2.4,
  );
  context.lineWidth = 4;
  context.strokeStyle = hsl(80, 30, 24);
  context.stroke();
  const round = context.createRadialGradient(
    x - radius * 0.3,
    y - radius * 0.4,
    radius * 0.1,
    x,
    y,
    radius,
  );
  round.addColorStop(0, hsl(354, 62, 44));
  round.addColorStop(0.55, hsl(352, 66, 29));
  round.addColorStop(1, hsl(350, 66, 14));
  context.beginPath();
  context.arc(x, y, radius, 0, FULL);
  context.fillStyle = round;
  context.fill();
  context.lineWidth = 3;
  context.strokeStyle = hsl(350, 60, 10);
  context.stroke();
  context.beginPath();
  context.ellipse(
    x - radius * 0.35,
    y - radius * 0.42,
    radius * 0.24,
    radius * 0.14,
    -0.7,
    0,
    FULL,
  );
  context.fillStyle = "rgba(255, 236, 230, 0.75)";
  context.fill();
}

/** The plate under the cake: dull blue china with a double ring at its edge. */
function plate(context: Context, unit: number): void {
  const shade = context.createRadialGradient(0, 14, PLATE * unit * 0.8, 0, 14, PLATE * unit * 1.03);
  shade.addColorStop(0, "rgba(10, 12, 18, 0.55)");
  shade.addColorStop(1, "rgba(10, 12, 18, 0)");
  context.fillStyle = shade;
  context.fillRect(-512, -512, 1024, 1024);
  const china = context.createRadialGradient(-120, -160, 20, 0, 0, PLATE * unit);
  china.addColorStop(0, hsl(210, 12, 66));
  china.addColorStop(1, hsl(212, 14, 50));
  context.beginPath();
  context.arc(0, 0, PLATE * unit * 0.985, 0, FULL);
  context.fillStyle = china;
  context.fill();
  context.lineWidth = 5;
  context.strokeStyle = hsl(214, 24, 24);
  context.stroke();
  for (const [part, width] of [
    [0.945, 5],
    [0.915, 2.5],
  ] as const) {
    context.beginPath();
    context.arc(0, 0, PLATE * unit * part, 0, FULL);
    context.lineWidth = width;
    context.strokeStyle = hsl(214, 38, 38);
    context.stroke();
  }
}

/** The cream on the top of the cake: smooth, with the rings of the knife that spread it. */
function top(context: Context, radius: number, random: () => number): void {
  const light = context.createRadialGradient(
    -radius * 0.35,
    -radius * 0.45,
    radius * 0.1,
    0,
    0,
    radius,
  );
  light.addColorStop(0, CREAM.light);
  light.addColorStop(0.7, CREAM.main);
  light.addColorStop(1, CREAM.shade);
  traceWavy(context, 0, 0, radius, 24, 5);
  context.fillStyle = light;
  context.fill();
  context.lineWidth = 6;
  context.strokeStyle = hsl(26, 26, 26);
  context.stroke();
  for (let ring = 0; ring < 9; ring++) {
    const far = radius * (0.2 + ring * 0.075);
    const from = random() * FULL;
    context.beginPath();
    context.arc(between(random, -4, 4), between(random, -4, 4), far, from, from + 1 + random() * 2);
    context.lineWidth = between(random, 3, 8);
    context.strokeStyle = ring % 2 === 0 ? "rgba(255, 246, 226, 0.28)" : "rgba(96, 70, 48, 0.2)";
    context.stroke();
  }
  // Flakes of chocolate.
  for (let flake = 0; flake < 58; flake++) {
    const angle = random() * FULL;
    const far = radius * Math.sqrt(between(random, 0.06, 0.5));
    context.save();
    context.translate(Math.cos(angle) * far, Math.sin(angle) * far);
    context.rotate(random() * FULL);
    context.beginPath();
    context.ellipse(0, 0, between(random, 5, 15), between(random, 2, 4.5), 0, 0, FULL);
    context.fillStyle = flake % 3 === 0 ? hsl(20, 34, 32) : CHOCOLATE;
    context.fill();
    context.restore();
  }
}

/** The hole that he ate into the cream: sponge and jam at its ground, a torn edge of cream. */
function hole(context: Context, x: number, y: number, radius: number, random: () => number): void {
  traceWavy(context, x, y, radius, 9, radius * 0.07, random() * 6);
  context.fillStyle = SPONGE.dark;
  context.fill();
  context.lineWidth = 9;
  context.strokeStyle = CREAM.light;
  context.stroke();
  traceWavy(context, x + 3, y + 6, radius * 0.82, 7, radius * 0.08, random() * 6);
  context.fillStyle = SPONGE.light;
  context.fill();
  for (let crumb = 0; crumb < radius * 0.7; crumb++) {
    const angle = random() * FULL;
    const far = radius * 0.8 * Math.sqrt(random());
    context.beginPath();
    context.arc(
      x + Math.cos(angle) * far,
      y + Math.sin(angle) * far,
      between(random, 1.5, 5),
      0,
      FULL,
    );
    context.fillStyle = crumb % 4 === 0 ? JAM : crumb % 2 === 0 ? SPONGE.dark : hsl(38, 42, 64);
    context.fill();
  }
}

/** A piece of the cake that is gone: the plate with crumbs, and the layers of the cake at the two cuts. */
function cut(
  context: Context,
  from: number,
  to: number,
  radius: number,
  random: () => number,
): void {
  const wide = radius * 1.14;
  context.beginPath();
  context.moveTo(0, 0);
  context.arc(0, 0, wide, from, to);
  context.closePath();
  const china = context.createRadialGradient(0, 0, 20, 0, 0, wide);
  china.addColorStop(0, hsl(212, 14, 34));
  china.addColorStop(1, hsl(212, 13, 50));
  context.fillStyle = china;
  context.fill();
  // The layers of the cake at each cut: cream, sponge, jam, sponge. They get wider to the edge of the cake.
  for (const [angle, side] of [
    [from, 1],
    [to, -1],
  ] as const) {
    const layers = [CREAM.light, SPONGE.light, JAM, SPONGE.dark, hsl(26, 30, 22)];
    layers.forEach((color, index) => {
      const near = index * 0.026 * side;
      const far = (index + 1) * 0.026 * side;
      context.beginPath();
      context.moveTo(0, 0);
      const steps = 10;
      for (let step = 0; step <= steps; step++) {
        const reach = (step / steps) * radius * 0.99;
        const bump = between(random, -0.006, 0.006);
        context.lineTo(
          Math.cos(angle + near + bump) * reach,
          Math.sin(angle + near + bump) * reach,
        );
      }
      for (let step = steps; step >= 0; step--) {
        const reach = (step / steps) * radius * 0.99;
        context.lineTo(Math.cos(angle + far) * reach, Math.sin(angle + far) * reach);
      }
      context.closePath();
      context.fillStyle = color;
      context.fill();
    });
  }
  // Crumbs and smears of cream on the plate.
  const middle = (from + to) / 2;
  for (let crumb = 0; crumb < 46; crumb++) {
    const angle = middle + (random() - 0.5) * (to - from) * 0.62;
    const far = radius * between(random, 0.3, 1.16);
    context.beginPath();
    context.arc(Math.cos(angle) * far, Math.sin(angle) * far, between(random, 2, 9), 0, FULL);
    context.fillStyle = crumb % 5 === 0 ? CREAM.main : crumb % 3 === 0 ? SPONGE.dark : SPONGE.light;
    context.fill();
  }
}

/** Paints the cake at a stage. Its middle is the middle of the picture. */
export function paintCreamCake(context: Context, stage: CakeStage): void {
  const random = cosmeticRandom(411);
  const { width, units } = CAKE_PICTURE;
  const unit = width / units;
  const radius = CAKE * unit;
  context.save();
  context.translate(width / 2, width / 2);
  context.lineJoin = "round";
  context.lineCap = "round";
  plate(context, unit);
  // The side of the cake: its shadow on the plate.
  context.beginPath();
  context.arc(6, 14, radius * 1.03, 0, FULL);
  context.fillStyle = "rgba(20, 16, 20, 0.5)";
  context.fill();
  top(context, radius, random);
  const roses = 22;
  for (let index = 0; index < roses; index++) {
    const angle = (index / roses) * FULL;
    const x = Math.cos(angle) * radius * 0.87;
    const y = Math.sin(angle) * radius * 0.87;
    rose(context, x, y, 33, angle);
    if (index % 2 === 0) cherry(context, x, y - 2, 17, angle + 2.2);
  }
  // He sits under the middle: there he began to eat (`FLYLORD.cake.eatY`).
  hole(context, 4, 150, 92 + stage * 22, random);
  if (stage > 0) hole(context, -190, 40, 52, random);
  if (stage > 1) {
    hole(context, 150, -60, 66, random);
    hole(context, -60, -70, 46, random);
  }
  for (const { from, to } of CUTS[stage] ?? []) cut(context, from, to, radius, random);
  context.restore();
}
