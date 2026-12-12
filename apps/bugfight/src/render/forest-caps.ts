import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";

/**
 * The brushes of mushrooms that stand on the floor, seen from above: the camera sees only their round caps and the shade
 * that they cast. A higher mushroom casts its shade farther away. Each brush paints in the units of the
 * mushroom: its middle is at (0, 0), and it must not be turned (the light comes from the top left).
 */

type Context = CanvasRenderingContext2D;

/**
 * What lies on the skin of a cap: nothing, "scales" (rings of dark scales, as a parasol has), "flakes" (pale flakes),
 * "stripes" (fine lines to the rim, as a thin cap has), or "funnel" (a hollow middle and a wavy rim).
 */
export type CapSkin = "smooth" | "scales" | "flakes" | "stripes" | "funnel";

/** How a kind of mushroom looks from above: the color of its cap, of its middle and of its rim, and its skin. */
export type CapLook = { cap: Tone; middle: Tone; rim: Tone; skin: CapSkin };

/** Paints one cap of the radius `radius`. `height` is the height of the cap over the floor: how far its shade falls. */
export function paintCap(
  context: Context,
  random: () => number,
  look: CapLook,
  radius: number,
  height: number,
): void {
  const wavy = look.skin === "funnel";
  const shape = blob(
    random,
    { x: 0, y: 0 },
    radius,
    wavy ? 0.11 : 0.035,
    wavy ? 15 : 13,
    between(random, 0.93, 1),
  );
  // The shade on the floor: soft, and farther away for a high mushroom.
  const shade = { x: height * 0.62, y: height * 0.85 };
  fill(
    context,
    glow(context, shade, 0, radius * 1.25, [
      hsl(160, 30, 2, 0.62),
      hsl(160, 30, 2, 0.55),
      hsl(160, 30, 2, 0.36),
      hsl(160, 30, 2, 0),
    ]),
    () => {
      traceOval(context, shade, radius * 1.25, radius * 1.25, 0, 0);
    },
  );
  const body = () => {
    traceBlob(context, shape, 0);
  };
  fill(
    context,
    glow(context, { x: 0, y: 0 }, 0, radius * 1.02, [
      toneColor(look.middle, 0),
      toneColor(look.middle, 5),
      toneColor(look.cap, 0),
      toneColor(look.cap, 1),
      toneColor(look.rim, 0),
    ]),
    body,
  );
  context.save();
  context.beginPath();
  body();
  context.clip();
  paintSkin(context, random, look, radius);
  // The dome: a broad light at the top left, and a deep shade at the bottom right.
  fill(
    context,
    glow(context, { x: -radius * 0.42, y: -radius * 0.46 }, 0, radius * 0.95, [
      toneColor(look.cap, 24, 0.5),
      toneColor(look.cap, 14, 0.2),
      toneColor(look.cap, 10, 0),
    ]),
    body,
  );
  fill(
    context,
    glow(context, { x: -radius * 0.35, y: -radius * 0.4 }, 0, radius * 1.65, [
      hsl(170, 30, 3, 0),
      hsl(170, 30, 3, 0),
      hsl(170, 30, 3, 0.22),
      hsl(170, 30, 3, 0.62),
    ]),
    body,
  );
  // The thin rim catches the light at the top left.
  const lit = glow(context, { x: -radius * 0.75, y: -radius * 0.75 }, 0, radius * 1.1, [
    toneColor(look.rim, 18, 0.7),
    toneColor(look.rim, 14, 0.5),
    toneColor(look.rim, 10, 0),
  ]);
  stroke(context, lit, Math.max(radius * 0.07, 2), body);
  context.restore();
}

/** Paints what lies on the skin of a cap (`CapSkin`). */
function paintSkin(context: Context, random: () => number, look: CapLook, radius: number): void {
  switch (look.skin) {
    case "smooth":
      // Only some dull spots.
      fill(context, toneColor(look.cap, -7, 0.35), () => {
        for (let spot = 0; spot < 7; spot++) {
          const at = away({ x: 0, y: 0 }, random() * FULL, radius * Math.sqrt(random()));
          traceOval(context, at, radius * between(random, 0.05, 0.14), radius * 0.06, random(), 0);
        }
      });
      return;
    case "scales":
      // Rings of scales around a dark middle: they get smaller and fewer to the rim.
      for (let ring = 1; ring <= 5; ring++) {
        const far = radius * (0.2 + ring * 0.145);
        const count = 6 + ring * 4;
        fill(context, toneColor(look.middle, -2, 0.85 - ring * 0.08), () => {
          for (let scale = 0; scale < count; scale++) {
            const turn = ((scale + between(random, -0.3, 0.3) + ring * 0.5) / count) * FULL;
            const at = away({ x: 0, y: 0 }, turn, far * between(random, 0.95, 1.05));
            const size = radius * between(random, 0.05, 0.085) * (1.2 - ring * 0.1);
            traceOval(context, at, size, size * 0.6, turn + Math.PI / 2, 0);
          }
        });
      }
      return;
    case "flakes":
      for (const [by, color] of [
        [1.2, hsl(170, 30, 3, 0.4)],
        [0, hsl(44, 14, 62, 0.95)],
      ] as const) {
        fill(context, color, () => {
          for (let flake = 0; flake < 17; flake++) {
            // Evenly over the cap: the golden angle.
            const turn = flake * 2.4 + 0.5;
            const at = away({ x: by, y: by }, turn, radius * 0.88 * Math.sqrt((flake + 0.5) / 17));
            const size = radius * (0.06 + 0.035 * Math.sin(flake * 5.3) ** 2);
            traceOval(context, at, size, size * 0.8, turn, 0);
          }
        });
      }
      return;
    case "stripes":
      stroke(context, toneColor(look.cap, -12, 0.55), Math.max(radius * 0.035, 0.7), () => {
        const count = Math.round(18 + radius * 0.5);
        for (let line = 0; line < count; line++) {
          const turn = ((line + between(random, -0.2, 0.2)) / count) * FULL;
          const from = away({ x: 0, y: 0 }, turn, radius * between(random, 0.38, 0.55));
          const to = away({ x: 0, y: 0 }, turn, radius);
          context.moveTo(from.x, from.y);
          context.lineTo(to.x, to.y);
        }
      });
      return;
    case "funnel":
      stroke(context, toneColor(look.cap, -9, 0.45), Math.max(radius * 0.04, 0.9), () => {
        for (let line = 0; line < 26; line++) {
          const turn = ((line + between(random, -0.3, 0.3)) / 26) * FULL;
          const from = away({ x: 0, y: 0 }, turn, radius * 0.22);
          const to = away({ x: 0, y: 0 }, turn + between(random, -0.08, 0.08), radius);
          context.moveTo(from.x, from.y);
          context.lineTo(to.x, to.y);
        }
      });
      // The hollow middle: dark at its top left, where its edge keeps the light off.
      fill(
        context,
        glow(context, { x: -radius * 0.08, y: -radius * 0.1 }, 0, radius * 0.5, [
          hsl(170, 30, 4, 0.75),
          hsl(170, 30, 4, 0.45),
          hsl(170, 30, 4, 0),
        ]),
        () => {
          traceOval(context, { x: 0, y: 0 }, radius * 0.5, radius * 0.5, 0, 0);
        },
      );
      return;
  }
}

/**
 * Paints a mushroom that fell over and shows the underside of its cap: thin gills from the stem to the rim, and the
 * broken stem in the middle.
 */
export function paintFallenCap(
  context: Context,
  random: () => number,
  look: CapLook,
  radius: number,
): void {
  const shape = blob(
    random,
    { x: 0, y: 0 },
    radius,
    0.06,
    12,
    between(random, 0.8, 0.92),
    random(),
  );
  fill(context, hsl(160, 30, 2, 0.5), () => {
    traceBlob(
      context,
      shape.map((point) => ({ x: point.x + 5, y: point.y + 7 })),
      0,
    );
  });
  fill(context, toneColor(look.cap, -4), () => {
    traceBlob(context, shape, 0);
  });
  const pale: Tone = { hue: 40, saturation: 14, lightness: 46 };
  fill(
    context,
    glow(context, { x: radius * 0.2, y: radius * 0.25 }, 0, radius * 1.2, [
      toneColor(pale, 8),
      toneColor(pale, 0),
      toneColor(pale, -16),
    ]),
    () => {
      traceBlob(
        context,
        shape.map((point) => ({ x: point.x * 0.93, y: point.y * 0.93 })),
        0,
      );
    },
  );
  stroke(context, toneColor(pale, -20, 0.7), 1, () => {
    for (let gill = 0; gill < 44; gill++) {
      const turn = (gill / 44) * FULL;
      const from: Point = away({ x: 0, y: 0 }, turn, radius * (gill % 2 === 0 ? 0.24 : 0.5));
      const to = away({ x: 0, y: 0 }, turn, radius * 0.84);
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    }
  });
  // The broken stem lies over the rim.
  const turn = random() * FULL;
  const end = away({ x: 0, y: 0 }, turn, radius * 1.35);
  for (const [color, width, by] of [
    [hsl(160, 30, 2, 0.45), radius * 0.42, 4],
    [toneColor(pale, -8), radius * 0.4, 0],
    [toneColor(pale, 6), radius * 0.22, -radius * 0.05],
  ] as const) {
    stroke(context, color, width, () => {
      traceLine(
        context,
        [
          { x: by, y: by },
          { x: end.x + by, y: end.y + by },
        ],
        0,
      );
    });
  }
}
