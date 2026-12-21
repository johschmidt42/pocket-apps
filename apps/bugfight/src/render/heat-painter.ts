import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FULL } from "./paint-canvas.ts";

/**
 * The painted pictures of the midday heat (`sim/heat.ts`), from above, on one sheet: a drop of water on the glass of the
 * roof and its wet trail, the light of a spot (soft and pale, and the bright burning core), the ring of the warning,
 * smoke, an ember, the splash of a drop that bursts, a small drop, and the soft shade of a cloud. The light of the drop
 * comes from the top left. `heat-view.ts` draws them.
 */

type Context = CanvasRenderingContext2D;

export const HEAT_FRAMES = {
  drop: 0,
  trail: 1,
  glow: 2,
  core: 3,
  ring: 4,
  smoke: 5,
  ember: 6,
  splash: 7,
  droplet: 8,
  shade: 9,
} as const;
export const HEAT_FRAME_COUNT = 10;
/** Half the side of a picture on the sheet, in field units. */
export const HEAT_HALF = 64;
const SIDE = HEAT_HALF * 2;

function oval(context: Context, x: number, y: number, wide: number, high = wide, turn = 0): void {
  context.beginPath();
  context.ellipse(x, y, wide, high, turn, 0, FULL);
}

/** A disc that fades from its middle to its edge. */
function softDisc(
  context: Context,
  stops: readonly (readonly [number, string])[],
  radius = 62,
): void {
  const soft = context.createRadialGradient(0, 0, 0, 0, 0, radius);
  for (const [at, color] of stops) soft.addColorStop(at, color);
  context.fillStyle = soft;
  oval(context, 0, 0, radius);
  context.fill();
}

/**
 * A drop of water on the glass, seen from above: a clear lens. Its rim is dark at the bottom right, where it bends the
 * light, and it has a bright fleck of focused light in it and a white glint at the top left.
 */
function drop(context: Context): void {
  // The dark of the glass under the drop, a little to the bottom right.
  context.save();
  context.translate(4, 5);
  softDisc(
    context,
    [
      [0, "rgba(20,40,52,0.3)"],
      [0.75, "rgba(20,40,52,0.22)"],
      [1, "rgba(20,40,52,0)"],
    ],
    50,
  );
  context.restore();
  const lens = context.createRadialGradient(-12, -14, 4, 4, 6, 46);
  lens.addColorStop(0, "rgba(236,250,255,0.55)");
  lens.addColorStop(0.5, "rgba(170,214,226,0.42)");
  lens.addColorStop(0.85, "rgba(90,140,160,0.6)");
  lens.addColorStop(1, "rgba(60,100,120,0)");
  context.fillStyle = lens;
  oval(context, 0, 0, 46, 44);
  context.fill();
  // The bent light: a soft bright patch at the bottom right, where the drop focuses the sun.
  const bent = context.createRadialGradient(13, 15, 0, 13, 15, 20);
  bent.addColorStop(0, "rgba(255,246,206,0.75)");
  bent.addColorStop(1, "rgba(255,246,206,0)");
  context.fillStyle = bent;
  oval(context, 13, 15, 22, 16, -0.7);
  context.fill();
  oval(context, -16, -17, 9, 6, -0.6);
  context.fillStyle = "rgba(255,255,255,0.95)";
  context.fill();
  oval(context, -4, -26, 3.4, 2.4, -0.4);
  context.fill();
}

/** The wet trail of a drop on the glass: a faint stripe, pointing up, that fades at its top. */
function trail(context: Context): void {
  context.save();
  context.scale(0.32, 1);
  softDisc(context, [
    [0, "rgba(210,236,244,0.5)"],
    [0.6, "rgba(210,236,244,0.25)"],
    [1, "rgba(210,236,244,0)"],
  ]);
  context.restore();
  // It fades to its top.
  context.globalCompositeOperation = "destination-in";
  const fade = context.createLinearGradient(0, 64, 0, -64);
  fade.addColorStop(0, "rgba(0,0,0,1)");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = fade;
  context.fillRect(-64, -64, 128, 128);
  context.globalCompositeOperation = "source-over";
}

/** The soft light of a spot: pale and warm, without an edge. It adds light to the floor. */
function glow(context: Context): void {
  softDisc(context, [
    [0, "rgba(255,236,170,0.95)"],
    [0.45, "rgba(255,214,130,0.55)"],
    [1, "rgba(255,190,100,0)"],
  ]);
}

/** The core of a burning spot: pale amber in the middle, then orange. Not white: it must not blind. */
function core(context: Context): void {
  softDisc(context, [
    [0, "rgba(255,226,150,1)"],
    [0.3, "rgba(255,192,96,0.95)"],
    [0.62, "rgba(236,132,52,0.7)"],
    [1, "rgba(200,80,30,0)"],
  ]);
}

/** The ring of the warning: soft at both edges. The view gives it its pink. */
function ring(context: Context): void {
  softDisc(context, [
    [0.7, "rgba(255,190,130,0)"],
    [0.86, "rgba(255,214,160,0.85)"],
    [0.97, "rgba(255,190,130,0)"],
  ]);
}

/** A curl of gray smoke that rises. */
function smoke(context: Context): void {
  const random = cosmeticRandom(7);
  for (let puff = 0; puff < 6; puff++) {
    const y = 40 - puff * 16;
    const x = Math.sin(puff * 1.3) * 12 + (random() - 0.5) * 6;
    const size = 14 + puff * 3;
    const soft = context.createRadialGradient(x - 3, y - 3, 0, x, y, size);
    soft.addColorStop(0, `rgba(176,170,160,${String(0.7 - puff * 0.08)})`);
    soft.addColorStop(1, "rgba(120,112,104,0)");
    context.fillStyle = soft;
    oval(context, x, y, size);
    context.fill();
  }
}

/** An ember: a small glowing fleck. */
function ember(context: Context): void {
  softDisc(
    context,
    [
      [0, "rgba(255,250,210,1)"],
      [0.35, "rgba(255,170,60,0.9)"],
      [1, "rgba(230,80,20,0)"],
    ],
    40,
  );
}

/** The splash of a drop that bursts: a ring of small drops around a wet middle. */
function splash(context: Context): void {
  softDisc(
    context,
    [
      [0, "rgba(210,238,248,0.35)"],
      [0.6, "rgba(210,238,248,0.2)"],
      [1, "rgba(210,238,248,0)"],
    ],
    48,
  );
  for (let drop = 0; drop < 10; drop++) {
    const turn = (drop / 10) * FULL + 0.2;
    const far = 44 + (drop % 3) * 6;
    const x = Math.cos(turn) * far;
    const y = Math.sin(turn) * far;
    const wet = context.createRadialGradient(x - 2, y - 2, 0, x, y, 8);
    wet.addColorStop(0, "rgba(250,255,255,0.95)");
    wet.addColorStop(1, "rgba(120,180,200,0.1)");
    context.fillStyle = wet;
    oval(context, x, y, 7 - (drop % 3), 5, turn);
    context.fill();
  }
}

/** A small drop of water. */
function droplet(context: Context): void {
  const wet = context.createRadialGradient(-10, -10, 2, 0, 0, 36);
  wet.addColorStop(0, "rgba(255,255,255,0.95)");
  wet.addColorStop(0.5, "rgba(170,216,232,0.75)");
  wet.addColorStop(1, "rgba(80,130,150,0)");
  context.fillStyle = wet;
  oval(context, 0, 0, 36);
  context.fill();
}

/** The soft shade of a cloud that passes in front of the sun. */
function shade(context: Context): void {
  softDisc(context, [
    [0, "rgba(30,44,52,0.55)"],
    [0.6, "rgba(30,44,52,0.35)"],
    [1, "rgba(30,44,52,0)"],
  ]);
}

/** All pictures side by side. */
export function paintHeat(): HTMLCanvasElement {
  const paints: ((context: Context) => void)[] = [
    drop,
    trail,
    glow,
    core,
    ring,
    smoke,
    ember,
    splash,
    droplet,
    shade,
  ];
  return canvasOf(SIDE * HEAT_FRAME_COUNT, SIDE, 2, (context) => {
    paints.forEach((paint, index) => {
      context.save();
      context.translate((index - (HEAT_FRAME_COUNT - 1) / 2) * SIDE, 0);
      context.beginPath();
      context.rect(-HEAT_HALF, -HEAT_HALF, SIDE, SIDE);
      context.clip();
      paint(context);
      context.restore();
    });
  });
}
