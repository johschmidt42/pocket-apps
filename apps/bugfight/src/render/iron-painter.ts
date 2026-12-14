import { paintRivets } from "./cellar-form-kit.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { context2d, fill, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, FULL, hsl, type Point, type Tone } from "./paint-shapes.ts";

/**
 * The painted pictures of the Iron Woodlouse (`models/ironwoodlouse.ts`): its plates as the armor of an old knight (gray
 * blue steel with rivets, flutes and rust at the edges), the same plates pale and soft after the moult, the cracks on
 * them, its belly, the skin of its ball, a plate that flies as a disc, and its old empty shells. All are seen from above,
 * the head is up.
 */

type Context = CanvasRenderingContext2D;

const LINE = "#0f1420";
const FLESH = "#f2c4a6";

/** The stuff of a plate: the old steel, or the soft skin after the moult. */
type Stuff = { base: Tone; dark: number; light: number; rust: boolean };
const STEEL: Stuff = {
  base: { hue: 213, saturation: 26, lightness: 47 },
  dark: 21,
  light: 76,
  rust: true,
};
const PALE: Stuff = {
  base: { hue: 24, saturation: 46, lightness: 82 },
  dark: 62,
  light: 95,
  rust: false,
};

const toneOf = ({ base }: Stuff, lightness: number, alpha = 1) =>
  hsl(base.hue, base.saturation, lightness, alpha);

/** The outlines of the three shapes of a plate, for a picture that is 2 units wide and 1 unit high. */
export type PlateForm = "plate" | "head" | "tail";

/** Adds the outline of a plate to the path. `w` and `h` are the half sizes of the picture. */
function tracePlate(context: Context, form: PlateForm, w: number, h: number): void {
  const a = w * 0.95;
  switch (form) {
    case "plate":
      // A bow from side to side. Its ends are lobes that point to the back.
      context.moveTo(-a * 0.9, -h * 0.16);
      context.quadraticCurveTo(0, -h * 1.08, a * 0.9, -h * 0.16);
      context.quadraticCurveTo(a * 1.02, h * 0.16, a * 0.94, h * 0.84);
      context.quadraticCurveTo(a * 0.82, h * 0.72, a * 0.7, h * 0.5);
      context.quadraticCurveTo(0, h * 0.24, -a * 0.7, h * 0.5);
      context.quadraticCurveTo(-a * 0.82, h * 0.72, -a * 0.94, h * 0.84);
      context.quadraticCurveTo(-a * 1.02, h * 0.16, -a * 0.9, -h * 0.16);
      break;
    case "head":
      // The helmet: a wide brow with two points beside the head.
      context.moveTo(-a * 0.72, -h * 0.62);
      context.quadraticCurveTo(-a * 0.4, -h * 0.34, 0, -h * 0.52);
      context.quadraticCurveTo(a * 0.4, -h * 0.34, a * 0.72, -h * 0.62);
      context.quadraticCurveTo(a * 1.04, -h * 0.2, a * 0.96, h * 0.84);
      context.quadraticCurveTo(a * 0.8, h * 0.6, a * 0.62, h * 0.5);
      context.quadraticCurveTo(0, h * 0.3, -a * 0.62, h * 0.5);
      context.quadraticCurveTo(-a * 0.8, h * 0.6, -a * 0.96, h * 0.84);
      context.quadraticCurveTo(-a * 1.04, -h * 0.2, -a * 0.72, -h * 0.62);
      break;
    case "tail":
      // A round shield with a point at the end.
      context.moveTo(-a * 0.88, -h * 0.3);
      context.quadraticCurveTo(0, -h * 1.12, a * 0.88, -h * 0.3);
      context.quadraticCurveTo(a * 0.86, h * 0.36, a * 0.36, h * 0.58);
      context.quadraticCurveTo(a * 0.14, h * 0.66, 0, h * 0.95);
      context.quadraticCurveTo(-a * 0.14, h * 0.66, -a * 0.36, h * 0.58);
      context.quadraticCurveTo(-a * 0.86, h * 0.36, -a * 0.88, -h * 0.3);
      break;
  }
  context.closePath();
}

/** The rear edge of a plate, as a line from the left to the right: the bevel and the rivets lie along it. */
function rearEdge(form: PlateForm, w: number, h: number, up: number): Point[] {
  const a = w * 0.95;
  return Array.from({ length: 25 }, (_, index) => {
    const t = index / 12 - 1;
    const wide = form === "tail" ? 0.62 : 0.88;
    const bow =
      form === "tail" ? 0.72 - 0.75 * Math.abs(t) ** 1.7 : 0.28 + 0.46 * Math.abs(t) ** 2.4;
    return { x: t * a * wide, y: h * (bow - up) };
  });
}

/** A patch of rust: brown at its rim, orange in its middle, with crumbs around it. */
function paintRust(context: Context, random: () => number, at: Point, size: number): void {
  const spot = (reach: number, color: string) => {
    fill(context, color, () => {
      traceBlob(context, blob(random, at, reach, 0.38, 9, between(random, 0.5, 0.9)), 0);
    });
  };
  spot(size * 1.15, hsl(18, 44, 20, 0.5));
  spot(size, hsl(17, 60, 31, 0.85));
  spot(size * 0.66, hsl(22, 70, 43, 0.85));
  spot(size * 0.3, hsl(28, 78, 56, 0.8));
  for (let crumb = 0; crumb < 7; crumb++) {
    const place = away(at, random() * FULL, size * between(random, 0.9, 1.8));
    fill(context, hsl(18, 60, between(random, 24, 44), 0.75), () => {
      traceOval(context, place, size * 0.09, size * 0.07, 0, 0);
    });
  }
}

/** Paints a plate around the origin. `w` and `h` are the half sizes of its picture. */
function paintPlateShape(
  context: Context,
  form: PlateForm,
  stuff: Stuff,
  w: number,
  h: number,
  seed: number,
): void {
  const random = cosmeticRandom(seed);
  const trace = () => {
    tracePlate(context, form, w, h);
  };
  context.save();
  stroke(context, LINE, w * 0.045, trace);
  context.beginPath();
  trace();
  context.clip();
  // The bow of the plate: dark where it goes under the next one, light on its back, dark at its sides.
  const along = context.createLinearGradient(0, -h * 0.85, 0, h * 0.7);
  along.addColorStop(0, toneOf(stuff, stuff.dark));
  along.addColorStop(0.28, toneOf(stuff, stuff.base.lightness - 6));
  along.addColorStop(0.52, toneOf(stuff, stuff.base.lightness + 13));
  along.addColorStop(0.8, toneOf(stuff, stuff.base.lightness));
  along.addColorStop(1, toneOf(stuff, stuff.dark + 8));
  context.fillStyle = along;
  context.fillRect(-w, -h, 2 * w, 2 * h);
  const across = context.createLinearGradient(-w, 0, w, 0);
  const deep = toneOf(stuff, stuff.dark - 8, 0.75);
  const clear = toneOf(stuff, stuff.dark, 0);
  across.addColorStop(0, deep);
  across.addColorStop(0.2, clear);
  across.addColorStop(0.68, clear);
  across.addColorStop(1, deep);
  context.fillStyle = across;
  context.fillRect(-w, -h, 2 * w, 2 * h);
  // The strokes of the hammer, or the folds of the fresh skin.
  for (let mark = 0; mark < 90; mark++) {
    const x = between(random, -w, w);
    const y = between(random, -h * 0.8, h * 0.7);
    const bow = (x / w) ** 2 * h * 0.35;
    const long = between(random, w * 0.02, w * 0.09);
    const light = random() < 0.5 ? stuff.light : stuff.dark;
    stroke(context, toneOf(stuff, light, 0.11), h * between(random, 0.02, 0.07), () => {
      context.moveTo(x - long, y + bow);
      context.quadraticCurveTo(x, y + bow - h * 0.04, x + long, y + bow);
    });
  }
  // The flutes: grooves that run from the middle to the sides, each with its lit edge.
  if (stuff.rust) {
    for (const side of [-1, 1])
      for (const part of [0.24, 0.46, 0.66]) {
        const groove = (by: number) => () => {
          context.moveTo(side * w * part * 0.8 + by, -h * 0.62);
          context.quadraticCurveTo(
            side * w * part * 1.05 + by,
            0,
            side * w * part * 1.16 + by,
            h * 0.3,
          );
        };
        stroke(context, toneOf(stuff, stuff.dark - 6, 0.6), w * 0.014, groove(0));
        stroke(context, toneOf(stuff, stuff.light, 0.5), w * 0.007, groove(w * 0.012));
      }
    // The sign on its back: a drop of water in a diamond.
    if (form === "plate") {
      const sign = (size: number) => () => {
        context.moveTo(0, -h * 0.34 - size);
        context.quadraticCurveTo(size * 0.95, -h * 0.12, 0, -h * 0.02 + size * 0.5);
        context.quadraticCurveTo(-size * 0.95, -h * 0.12, 0, -h * 0.34 - size);
      };
      stroke(context, toneOf(stuff, stuff.dark - 6, 0.75), w * 0.018, sign(h * 0.16));
      stroke(context, toneOf(stuff, stuff.light, 0.55), w * 0.007, sign(h * 0.12));
    }
  }
  // The bevel of the rear edge, with a dark groove over it.
  const line = (up: number) => () => {
    traceLine(context, rearEdge(form, w, h, up), 0);
  };
  stroke(context, toneOf(stuff, stuff.dark - 4, 0.65), h * 0.05, line(0.3));
  stroke(context, toneOf(stuff, stuff.base.lightness + 9, 0.85), h * 0.12, line(0.12));
  stroke(context, toneOf(stuff, stuff.light, 0.9), h * 0.04, line(0.07));
  if (stuff.rust) {
    const places = rearEdge(form, w * 0.92, h, 0.17).filter((_, index) => index % 3 === 0);
    paintRivets(context, places, h * 0.07, { hue: 208, saturation: 16, lightness: 58 });
    // Rust grows where the water stands: at the sides and along the rear edge.
    for (const side of [-1, 1]) {
      paintRust(context, random, { x: side * w * 0.86, y: h * 0.42 }, w * 0.1);
      paintRust(context, random, { x: side * w * 0.9, y: -h * 0.02 }, w * 0.055);
    }
    for (let spot = 0; spot < 4; spot++) {
      const places2 = rearEdge(form, w, h, between(random, 0.05, 0.24));
      const at = places2[Math.floor(between(random, 3, 21))];
      if (at !== undefined) paintRust(context, random, at, w * between(random, 0.02, 0.045));
    }
  }
  // The light from the top left: a soft one, and a hard glint as on polished iron.
  const shine = context.createRadialGradient(-w * 0.3, -h * 0.28, 2, -w * 0.3, -h * 0.28, w * 0.42);
  shine.addColorStop(0, hsl(205, 60, 96, stuff.rust ? 0.6 : 0.5));
  shine.addColorStop(1, hsl(205, 60, 96, 0));
  context.save();
  context.scale(1, 0.55);
  context.fillStyle = shine;
  context.fillRect(-w, -2 * h, 2 * w, 4 * h);
  context.restore();
  stroke(context, hsl(200, 80, 98, 0.9), h * 0.07, () => {
    context.moveTo(-w * 0.5, -h * 0.3);
    context.quadraticCurveTo(-w * 0.36, -h * 0.46, -w * 0.16, -h * 0.53);
  });
  fill(context, hsl(200, 80, 98, 0.9), () => {
    traceOval(context, { x: -w * 0.07, y: -h * 0.55 }, h * 0.06, h * 0.045, 0, 0);
  });
  context.restore();
}

function sheetOf(width: number, height: number): { canvas: HTMLCanvasElement; context: Context } {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { canvas, context: context2d(canvas) };
}

/** The size of the picture of a plate: 2.1 times as wide as high. */
const PLATE = { width: 504, height: 240 };

/** Paints one plate: of steel, or pale and soft after the moult. */
export function paintIronPlate(form: PlateForm, pale: boolean): HTMLCanvasElement {
  const { canvas, context } = sheetOf(PLATE.width, PLATE.height);
  context.translate(PLATE.width / 2, PLATE.height / 2);
  const seed = { plate: 4101, head: 4133, tail: 4159 }[form];
  const stuff = pale ? PALE : STEEL;
  paintPlateShape(context, form, stuff, PLATE.width / 2 - 8, PLATE.height / 2 - 6, seed);
  return canvas;
}

/** A crack that runs from a point: a dark jagged line with a light edge, and some branches. */
function paintCrack(
  context: Context,
  random: () => number,
  from: Point,
  angle: number,
  long: number,
  wide: number,
): void {
  const points: Point[] = [from];
  let at = from;
  for (let step = 0; step < 6; step++) {
    const now = angle + between(random, -0.7, 0.7);
    at = away(at, now, long / 6);
    points.push(at);
    if (wide > 4 && random() < 0.5)
      paintCrack(context, random, at, now + (random() < 0.5 ? 0.9 : -0.9), long * 0.4, wide * 0.5);
  }
  stroke(context, hsl(205, 50, 88, 0.6), wide * 0.6, () => {
    traceLine(
      context,
      points.map(({ x, y }) => ({ x: x + wide * 0.5, y: y + wide * 0.6 })),
      0,
    );
  });
  stroke(context, LINE, wide, () => {
    traceLine(context, points, 0);
  });
}

/** Paints the cracks on a plate: more and wider with each stage (1 to 3). At the last one the skin shows through. */
export function paintIronCracks(stage: number): HTMLCanvasElement {
  const { canvas, context } = sheetOf(PLATE.width, PLATE.height);
  const w = PLATE.width / 2;
  const h = PLATE.height / 2;
  context.translate(w, h);
  context.beginPath();
  tracePlate(context, "plate", w - 12, h - 10);
  context.clip();
  const random = cosmeticRandom(515);
  for (let hit = 0; hit < stage; hit++) {
    const at = { x: w * ([-0.12, 0.42, -0.55][hit] ?? 0), y: h * ([-0.1, 0.02, 0.06][hit] ?? 0) };
    const wide = 3 + 2.4 * stage;
    for (let ray = 0; ray < 5; ray++)
      paintCrack(context, random, at, (ray / 5) * FULL + random(), w * (0.2 + 0.09 * stage), wide);
    if (stage < 2) continue;
    // A piece is gone: the soft skin shows.
    const hole = blob(random, at, w * (0.02 + 0.028 * stage), 0.5, 8, 0.8);
    stroke(context, LINE, wide, () => {
      traceBlob(context, hole, 0);
    });
    fill(context, FLESH, () => {
      traceBlob(context, hole, 0);
    });
  }
  return canvas;
}

/** Paints its belly, as it lies dizzy on its back: the rim of its armor, and in it the pale soft belly with its gills. */
export function paintIronBelly(): HTMLCanvasElement {
  const { canvas, context } = sheetOf(420, 660);
  const random = cosmeticRandom(733);
  context.translate(210, 330);
  const rim = (part: number): Point[] =>
    Array.from({ length: 56 }, (_, index) => {
      const angle = (index / 56) * FULL;
      // The ends of the seven plates stick out at the sides.
      const teeth = 1 + 0.045 * Math.max(Math.cos(angle * 2) * -1 + 0.8, 0) * Math.sin(angle * 22);
      return {
        x: Math.sin(angle) * 190 * part * teeth,
        y: -Math.cos(angle) * 308 * part * (1 + 0.02 * Math.sin(angle * 9)),
      };
    });
  const shape = (part: number) => () => {
    traceBlob(context, rim(part), 0);
  };
  stroke(context, LINE, 16, shape(1));
  const steel = context.createLinearGradient(-190, -300, 190, 300);
  steel.addColorStop(0, hsl(212, 28, 64));
  steel.addColorStop(0.5, hsl(213, 26, 40));
  steel.addColorStop(1, hsl(216, 28, 26));
  fill(context, steel, shape(1));
  stroke(context, hsl(205, 50, 88, 0.7), 5, shape(0.965));
  for (const [x, y] of [
    [-168, 120],
    [160, -130],
    [172, 170],
    [-150, -190],
    [-60, 288],
  ] as const)
    paintRust(context, random, { x, y }, 24);
  stroke(context, LINE, 12, shape(0.86));
  const skin = context.createRadialGradient(-40, -90, 20, 0, 0, 290);
  skin.addColorStop(0, "#ffe9d6");
  skin.addColorStop(0.55, FLESH);
  skin.addColorStop(1, "#b98083");
  fill(context, skin, shape(0.86));
  context.save();
  context.beginPath();
  shape(0.85)();
  context.clip();
  // The segments of the belly.
  for (let segment = 0; segment < 7; segment++) {
    const y = -190 + segment * 56;
    const bow = (by: number) => () => {
      context.moveTo(-170, y + by - 10);
      context.quadraticCurveTo(0, y + by + 30, 170, y + by - 10);
    };
    stroke(context, "rgba(150, 84, 92, 0.6)", 7, bow(0));
    stroke(context, "rgba(255, 244, 230, 0.65)", 5, bow(8));
  }
  // The gills at the back: pairs of white leaves, as a woodlouse has them.
  for (let gill = 0; gill < 4; gill++)
    for (const side of [-1, 1]) {
      const at = { x: side * 40, y: 120 + gill * 34 };
      fill(context, "rgba(130, 70, 84, 0.5)", () => {
        traceOval(context, { x: at.x, y: at.y + 5 }, 42, 20, side * -0.35, 0);
      });
      fill(context, gill % 2 === 0 ? "#fff6ea" : "#f6e0d6", () => {
        traceOval(context, at, 40, 18, side * -0.35, 0);
      });
    }
  context.restore();
  return canvas;
}

/** The skins of its ball: cold steel, warm, and red hot (red, not golden: golden things are good for the player). */
export const IRON_HEATS = ["cold", "warm", "hot"] as const;
export type IronHeat = (typeof IRON_HEATS)[number];

/** Paints the skin of its ball, around the ball as a map of the earth: its seven plates from pole to pole. */
export function paintIronBall(heat: IronHeat): HTMLCanvasElement {
  const wide = 1024;
  const high = 512;
  const { canvas, context } = sheetOf(wide, high);
  const random = cosmeticRandom(977);
  const step = wide / 8;
  const iron = (lightness: number, alpha = 1): string => {
    switch (heat) {
      case "cold":
        return hsl(213, 26, lightness, alpha);
      case "warm":
        return hsl(4, 62, lightness * 0.85, alpha);
      case "hot":
        return hsl(1 + lightness * 0.33, 96, 25 + lightness * 0.56, alpha);
    }
  };
  for (let plate = 0; plate < 8; plate++) {
    const x = plate * step;
    // The eighth one is the place where its head and its tail meet.
    const face = plate === 7;
    const band = context.createLinearGradient(x, 0, x + step, 0);
    const low = face ? 12 : 22;
    band.addColorStop(0, iron(low));
    band.addColorStop(0.3, iron(face ? 24 : 44));
    band.addColorStop(0.62, iron(face ? 32 : 62));
    band.addColorStop(0.86, iron(face ? 24 : 48));
    band.addColorStop(1, iron(low + 6));
    context.fillStyle = band;
    context.fillRect(x, 0, step + 1, high);
    for (let mark = 0; mark < 60; mark++) {
      const at = { x: x + random() * step, y: random() * high };
      stroke(context, iron(random() < 0.5 ? 80 : 16, 0.12), between(random, 2, 6), () => {
        context.moveTo(at.x, at.y - 14);
        context.lineTo(at.x + between(random, -4, 4), at.y + 14);
      });
    }
    // The flutes, the seam and the bevel beside it, with its rivets.
    for (const part of [0.2, 0.8]) {
      stroke(context, iron(14, 0.5), 5, () => {
        context.moveTo(x + 14, high * part);
        context.lineTo(x + step - 26, high * (part + (part < 0.5 ? 0.06 : -0.06)));
      });
    }
    stroke(context, iron(72, 0.85), 9, () => {
      context.moveTo(x + step - 15, 0);
      context.lineTo(x + step - 15, high);
    });
    if (heat === "cold")
      paintRivets(
        context,
        Array.from({ length: 11 }, (_, index) => ({ x: x + step - 27, y: 36 + index * 44 })),
        5.5,
        { hue: 208, saturation: 16, lightness: 58 },
      );
    stroke(context, heat === "cold" ? LINE : heat === "warm" ? "#ff8a2a" : "#fff3b8", 11, () => {
      context.moveTo(x + step, 0);
      context.lineTo(x + step, high);
    });
    if (heat !== "cold") continue;
    for (const y of [70, 108, 400, 448])
      paintRust(
        context,
        random,
        { x: x + between(random, 20, step - 30), y: y + between(random, -14, 14) },
        between(random, 12, 26),
      );
  }
  // The seam at the left edge is the one at the right edge.
  stroke(context, heat === "cold" ? LINE : heat === "warm" ? "#ff8a2a" : "#fff3b8", 11, () => {
    context.moveTo(0, 0);
    context.lineTo(0, high);
  });
  return canvas;
}

/** Paints a plate that flies: a round shield with blades at its rim. The rim has the pink of all danger. */
export function paintIronDisc(): HTMLCanvasElement {
  const { canvas, context } = sheetOf(224, 224);
  const random = cosmeticRandom(611);
  context.translate(112, 112);
  const blades = (reach: number): Point[] =>
    Array.from({ length: 32 }, (_, index) => {
      const part = index % 4;
      const far = [1, 0.95, 0.84, 0.82][part] ?? 1;
      return away({ x: 0, y: 0 }, (index / 32) * FULL, reach * far);
    });
  context.shadowColor = "#ff2e88";
  context.shadowBlur = 14;
  stroke(context, "#ff2e88", 9, () => {
    traceLine(context, blades(95), 0, true);
  });
  context.shadowBlur = 0;
  fill(context, LINE, () => {
    traceLine(context, blades(95), 0, true);
  });
  const steel = context.createRadialGradient(-26, -30, 6, 0, 0, 92);
  steel.addColorStop(0, hsl(208, 40, 84));
  steel.addColorStop(0.45, hsl(213, 28, 56));
  steel.addColorStop(1, hsl(216, 30, 28));
  fill(context, steel, () => {
    traceLine(context, blades(88), 0, true);
  });
  stroke(context, hsl(216, 30, 18, 0.8), 6, () => {
    traceOval(context, { x: 0, y: 0 }, 52, 52, 0, 0);
  });
  stroke(context, hsl(205, 50, 86, 0.6), 3, () => {
    traceOval(context, { x: 1, y: 2 }, 48, 48, 0, 0);
  });
  for (let spot = 0; spot < 5; spot++)
    paintRust(context, random, away({ x: 0, y: 0 }, spot * 1.4, 68), between(random, 7, 14));
  paintRivets(
    context,
    Array.from({ length: 8 }, (_, index) => away({ x: 0, y: 0 }, (index / 8) * FULL, 52)),
    6,
    { hue: 208, saturation: 16, lightness: 62 },
  );
  fill(context, LINE, () => {
    traceOval(context, { x: 0, y: 0 }, 24, 24, 0, 0);
  });
  const knob = context.createRadialGradient(-7, -8, 2, 0, 0, 22);
  knob.addColorStop(0, "#f4fbff");
  knob.addColorStop(0.5, hsl(212, 30, 62));
  knob.addColorStop(1, hsl(216, 30, 30));
  fill(context, knob, () => {
    traceOval(context, { x: 0, y: 0 }, 20, 20, 0, 0);
  });
  return canvas;
}

/** Paints the empty shell of one half, as it lies on the floor: the plates are dull and thin, and it is hollow. */
export function paintIronHusk(back: boolean): HTMLCanvasElement {
  const { canvas, context } = sheetOf(384, 384);
  context.translate(192, 192);
  context.rotate(back ? 0.18 : -0.22);
  const plates: [PlateForm, number, number][] = back
    ? [
        ["plate", -92, 1],
        ["plate", -30, 0.97],
        ["plate", 32, 0.88],
        ["tail", 94, 0.7],
      ]
    : [
        ["head", -84, 0.82],
        ["plate", -12, 0.94],
        ["plate", 62, 1],
      ];
  // Its shade, and the dark hollow at the open end.
  fill(context, "rgba(4, 6, 14, 0.45)", () => {
    traceOval(context, { x: 14, y: 20 }, 176, 150, 0, 0);
  });
  const open = back ? -118 : 108;
  fill(context, LINE, () => {
    traceOval(context, { x: 0, y: open }, 150, 46, 0, 0);
  });
  fill(context, hsl(22, 30, 32), () => {
    traceOval(context, { x: 0, y: open + (back ? 6 : -6) }, 138, 34, 0, 0);
  });
  const dull: Stuff = {
    base: { hue: 32, saturation: 15, lightness: 50 },
    dark: 24,
    light: 76,
    rust: true,
  };
  [...plates].reverse().forEach(([form, y, size], index) => {
    context.save();
    context.translate(0, y);
    paintPlateShape(context, form, dull, 172 * size, 82 * size, 5200 + index);
    context.restore();
  });
  // The split along which it slipped off.
  const random = cosmeticRandom(88);
  paintCrack(context, random, { x: 0, y: -130 }, Math.PI / 2, 250, 9);
  return canvas;
}
