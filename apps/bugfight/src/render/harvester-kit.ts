import { FULL } from "./paint-canvas.ts";
import { between, hsl, toneColor, type Tone } from "./paint-shapes.ts";

// The brushes of the harvester (`harvester-painter.ts`, `harvester-things.ts`): worn plates of sheet metal, pipes, tyres
// and dents, seen from above. The light comes from the top left. No outlines: a soft edge of light and a soft shade give
// each part its volume. All of it is painted one time.

export type Context = CanvasRenderingContext2D;
export type Random = () => number;
export type Box = { x: number; y: number; wide: number; high: number; round?: number };

/** The dull colors of the old machine. */
export const HARVESTER_TONES = {
  red: { hue: 8, saturation: 52, lightness: 30 },
  deepRed: { hue: 6, saturation: 48, lightness: 19 },
  cream: { hue: 42, saturation: 26, lightness: 58 },
  steel: { hue: 35, saturation: 7, lightness: 42 },
  dark: { hue: 25, saturation: 14, lightness: 11 },
  rust: { hue: 20, saturation: 48, lightness: 26 },
  dust: { hue: 40, saturation: 34, lightness: 52 },
  ochre: { hue: 40, saturation: 48, lightness: 44 },
} as const satisfies Record<string, Tone>;

const SHADE = "rgba(18, 9, 4, ";

export function traceBox(context: Context, { x, y, wide, high, round = 14 }: Box): void {
  context.beginPath();
  context.roundRect(x - wide / 2, y - high / 2, wide, high, round);
}

/** A soft dark under a thing: it stands over what is under it. */
export function dropShade(context: Context, trace: () => void, far: number, dark = 0.55): void {
  context.save();
  context.shadowColor = `${SHADE}${String(dark)})`;
  context.shadowBlur = far * 1.6;
  context.shadowOffsetX = far * 0.6;
  context.shadowOffsetY = far * 0.9;
  context.fillStyle = `${SHADE}1)`;
  trace();
  context.fill();
  context.restore();
}

/** Light along the top left edge and shade along the bottom right edge, inside of a shape. */
export function bevel(context: Context, trace: () => void, wide: number, strong = 1): void {
  context.save();
  trace();
  context.clip();
  context.lineWidth = wide;
  for (const [color, by] of [
    [`${SHADE}${String(0.5 * strong)})`, -wide * 0.45],
    [`rgba(255, 236, 196, ${String(0.34 * strong)})`, wide * 0.45],
  ] as const) {
    context.save();
    context.shadowColor = color;
    context.shadowBlur = wide * 1.3;
    context.strokeStyle = color;
    context.translate(by, by);
    trace();
    context.stroke();
    context.restore();
  }
  context.restore();
}

/** The marks of many summers in a shape: dust in soft clouds, rust at the edges, scratches and chips of the paint. */
export function wear(
  context: Context,
  random: Random,
  trace: () => void,
  { x, y, wide, high }: Box,
  strong = 1,
): void {
  const place = () => ({
    x: x + (random() - 0.5) * wide,
    y: y + (random() - 0.5) * high,
  });
  const area = Math.sqrt((wide * high) / 40_000);
  context.save();
  trace();
  context.clip();
  const cloud = (tone: Tone, size: number, alpha: number) => {
    const at = place();
    const soft = context.createRadialGradient(at.x, at.y, 0, at.x, at.y, size);
    soft.addColorStop(0, toneColor(tone, 0, alpha));
    soft.addColorStop(1, toneColor(tone, 0, 0));
    context.fillStyle = soft;
    context.fillRect(at.x - size, at.y - size, size * 2, size * 2);
  };
  for (let index = 0; index < 5 * area; index++)
    cloud(HARVESTER_TONES.dust, between(random, 40, 110), 0.2 * strong);
  for (let index = 0; index < 5 * area; index++)
    cloud(HARVESTER_TONES.dark, between(random, 30, 80), 0.28 * strong);
  for (let index = 0; index < 3 * area; index++)
    cloud(HARVESTER_TONES.rust, between(random, 8, 26), 0.55 * strong);
  // Chips of the paint: small, with bare metal in them.
  for (let index = 0; index < 9 * area; index++) {
    const at = place();
    const size = between(random, 2, 6.5);
    context.fillStyle = toneColor(HARVESTER_TONES.rust, -8, 0.6 * strong);
    context.beginPath();
    context.ellipse(at.x, at.y, size * 1.5, size, random() * FULL, 0, FULL);
    context.fill();
    context.fillStyle = toneColor(HARVESTER_TONES.steel, 14, 0.5 * strong);
    context.beginPath();
    context.ellipse(at.x + 1, at.y + 1, size, size * 0.55, random() * FULL, 0, FULL);
    context.fill();
  }
  context.lineCap = "round";
  for (let index = 0; index < 8 * area; index++) {
    const at = place();
    const turn = random() * FULL;
    const long = between(random, 12, 46);
    context.strokeStyle = random() < 0.5 ? "rgba(255,232,196,0.16)" : `${SHADE}0.2)`;
    context.lineWidth = between(random, 0.8, 2);
    context.beginPath();
    context.moveTo(at.x, at.y);
    context.quadraticCurveTo(
      at.x + Math.cos(turn) * long * 0.5 + 4,
      at.y + Math.sin(turn) * long * 0.5,
      at.x + Math.cos(turn) * long,
      at.y + Math.sin(turn) * long,
    );
    context.stroke();
  }
  context.restore();
}

/** A plate of sheet metal: shade under it, a soft arch of light over it, its edges, and its wear. */
export function plate(
  context: Context,
  random: Random,
  box: Box,
  tone: Tone,
  { lift = 14, edge = 10, worn = 1, arch = 7 } = {},
): void {
  const trace = () => {
    traceBox(context, box);
  };
  const { x, y, wide, high } = box;
  if (lift > 0) dropShade(context, trace, lift);
  const soft = context.createLinearGradient(x - wide / 2, y - high / 2, x + wide / 2, y + high / 2);
  soft.addColorStop(0, toneColor(tone, arch));
  soft.addColorStop(0.45, toneColor(tone, arch * 0.25));
  soft.addColorStop(1, toneColor(tone, -arch));
  context.fillStyle = soft;
  trace();
  context.fill();
  if (worn > 0) wear(context, random, trace, box, worn);
  bevel(context, trace, edge);
}

/** A round bar or a pipe that lies there: light along its upper left side, shade along the other one. */
export function tube(
  context: Context,
  box: Box,
  tone: Tone,
  { along = "x", lift = 8 }: { along?: "x" | "y"; lift?: number } = {},
): void {
  const { x, y, wide, high } = box;
  const trace = () => {
    traceBox(context, box);
  };
  if (lift > 0) dropShade(context, trace, lift);
  const soft =
    along === "x"
      ? context.createLinearGradient(0, y - high / 2, 0, y + high / 2)
      : context.createLinearGradient(x - wide / 2, 0, x + wide / 2, 0);
  soft.addColorStop(0, toneColor(tone, -7));
  soft.addColorStop(0.28, toneColor(tone, 15));
  soft.addColorStop(0.5, toneColor(tone, 2));
  soft.addColorStop(1, toneColor(tone, -20));
  context.fillStyle = soft;
  trace();
  context.fill();
}

/** A dome or a knob: a round thing with its light at the top left. */
export function knob(
  context: Context,
  x: number,
  y: number,
  radius: number,
  tone: Tone,
  lift = 6,
): void {
  const trace = () => {
    context.beginPath();
    context.ellipse(x, y, radius, radius, 0, 0, FULL);
  };
  if (lift > 0) dropShade(context, trace, lift);
  const soft = context.createRadialGradient(
    ...([x - radius * 0.4, y - radius * 0.45, radius * 0.1] as const),
    ...([x, y, radius] as const),
  );
  soft.addColorStop(0, toneColor(tone, 22));
  soft.addColorStop(0.5, toneColor(tone, 2));
  soft.addColorStop(1, toneColor(tone, -18));
  context.fillStyle = soft;
  trace();
  context.fill();
}

/** A deep opening: dark, with a soft light on its far edge. */
export function pit(context: Context, box: Box, dark = 0.9): void {
  const trace = () => {
    traceBox(context, box);
  };
  context.fillStyle = hsl(22, 30, 5, dark);
  trace();
  context.fill();
  context.save();
  trace();
  context.clip();
  context.lineWidth = 12;
  context.strokeStyle = `${SHADE}0.75)`;
  context.shadowColor = `${SHADE}0.9)`;
  context.shadowBlur = 18;
  context.translate(6, 7);
  trace();
  context.stroke();
  context.restore();
}

/** A disc of soft color that fades to its edge. */
export function softSpot(
  context: Context,
  x: number,
  y: number,
  radius: number,
  stops: readonly (readonly [number, string])[],
): void {
  const soft = context.createRadialGradient(x, y, 0, x, y, radius);
  for (const [at, color] of stops) soft.addColorStop(at, color);
  context.fillStyle = soft;
  context.beginPath();
  context.ellipse(x, y, radius, radius, 0, 0, FULL);
  context.fill();
}
