import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  dropShade,
  HARVESTER_TONES as TONES,
  knob,
  pit,
  softSpot,
  traceBox,
  tube,
  wear,
  type Context,
  type Random,
} from "./harvester-kit.ts";
import { paintSeed } from "./harvester-painter.ts";
import { FULL } from "./paint-canvas.ts";
import { between, hsl, toneColor } from "./paint-shapes.ts";

/**
 * The small pictures of the harvester level, all from above, each painted one time on two sheets: the moving parts of the
 * machine (`paintHarvesterParts()`), and the things of the field and of the air (`paintHarvesterField()`).
 * `harvester-view.ts` draws them as sprites.
 */

/** Half the side of a picture on a sheet, and the pixels for one unit. */
const HALF = 64;
const SCALE = 1.5;

type Frames = Record<string, (context: Context, random: Random) => void>;

/** Paints a sheet: its pictures side by side. */
function sheetOf(frames: Frames, seed: number): HTMLCanvasElement {
  const paints = Object.values(frames);
  const side = HALF * 2;
  return canvasOf(side * paints.length, side, SCALE, (context) => {
    paints.forEach((paint, index) => {
      context.save();
      context.translate((index - (paints.length - 1) / 2) * side, 0);
      context.beginPath();
      context.rect(-HALF, -HALF, side, side);
      context.clip();
      paint(context, cosmeticRandom(seed + index));
      context.restore();
    });
  });
}

function traceGear(context: Context, teeth: number, outer: number, inner: number): void {
  context.beginPath();
  for (let tooth = 0; tooth < teeth; tooth++)
    for (const [part, radius] of [
      [0.08, inner],
      [0.2, outer],
      [0.62, outer],
      [0.78, inner],
    ] as const) {
      const turn = ((tooth + part) / teeth) * FULL;
      context.lineTo(Math.cos(turn) * radius, Math.sin(turn) * radius);
    }
  context.closePath();
}

const PARTS = {
  /** A gear of the reel: it turns. */
  gear: (context, random) => {
    const trace = () => {
      traceGear(context, 11, 59, 46);
    };
    dropShade(context, trace, 5, 0.6);
    const soft = context.createRadialGradient(-18, -20, 6, 0, 0, 60);
    soft.addColorStop(0, toneColor(TONES.ochre, 14));
    soft.addColorStop(0.6, toneColor(TONES.ochre, -4));
    soft.addColorStop(1, toneColor(TONES.rust, -4));
    context.fillStyle = soft;
    trace();
    context.fill();
    wear(context, random, trace, { x: 0, y: 0, wide: 116, high: 116 }, 1.4);
    for (let hole = 0; hole < 5; hole++) {
      const turn = (hole / 5) * FULL;
      pit(context, {
        x: Math.cos(turn) * 28,
        y: Math.sin(turn) * 28,
        wide: 18,
        high: 18,
        round: 9,
      });
    }
    knob(context, 0, 0, 14, TONES.steel, 4);
  },
  /** A gear that a stone jammed: bent, black with oil, and still. */
  jammed: (context, random) => {
    const trace = () => {
      traceGear(context, 11, 57, 44);
    };
    dropShade(context, trace, 5, 0.6);
    context.fillStyle = toneColor(TONES.dark, 7);
    trace();
    context.fill();
    wear(context, random, trace, { x: 0, y: 0, wide: 116, high: 116 }, 1.5);
    softSpot(context, 6, 4, 54, [
      [0, "rgba(10, 5, 2, 0.8)"],
      [1, "rgba(10, 5, 2, 0)"],
    ]);
    stone(context, random, 33);
  },
  /** An arm of the reel, from its shaft (at the bottom) to a bar (at the top). */
  arm: (context) => {
    tube(context, { x: 0, y: 0, wide: 26, high: 124, round: 8 }, TONES.rust, {
      along: "y",
      lift: 5,
    });
  },
  /** A lug of a tyre: a chevron. */
  lug: (context) => {
    context.lineCap = "round";
    context.lineJoin = "round";
    for (const [color, by, wide] of [
      ["rgba(8, 5, 3, 0.6)", 5, 20],
      [hsl(30, 9, 22), 0, 17],
      [hsl(34, 14, 33, 0.8), -4, 5],
    ] as const) {
      context.strokeStyle = color;
      context.lineWidth = wide;
      context.beginPath();
      context.moveTo(-50, 20 + by);
      context.lineTo(0, -14 + by);
      context.lineTo(50, 20 + by);
      context.stroke();
    }
  },
  /** A flight of the screw in the trough. */
  flight: (context) => {
    const soft = context.createLinearGradient(-20, 0, 24, 0);
    soft.addColorStop(0, toneColor(TONES.steel, 12));
    soft.addColorStop(1, toneColor(TONES.dark, 2));
    context.strokeStyle = soft;
    context.lineWidth = 13;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(-18, -54);
    context.quadraticCurveTo(22, 0, -10, 54);
    context.stroke();
  },
  /** A fuse: a red tube with a glass window and brass caps. It glows a little: it is alive. */
  fuse: (context) => {
    softSpot(context, 0, 0, 62, [
      [0, "rgba(255, 196, 90, 0.42)"],
      [1, "rgba(255, 196, 90, 0)"],
    ]);
    tube(
      context,
      { x: 0, y: 0, wide: 46, high: 100, round: 16 },
      { hue: 6, saturation: 66, lightness: 38 },
      { along: "y", lift: 8 },
    );
    for (const y of [-42, 42])
      tube(context, { x: 0, y, wide: 54, high: 20, round: 7 }, TONES.ochre, {
        along: "y",
        lift: 3,
      });
    const glass = context.createLinearGradient(-15, 0, 15, 0);
    glass.addColorStop(0, "rgba(255, 214, 140, 0.95)");
    glass.addColorStop(0.4, "rgba(255, 244, 214, 1)");
    glass.addColorStop(1, "rgba(206, 130, 50, 0.95)");
    context.fillStyle = glass;
    traceBox(context, { x: 0, y: 0, wide: 30, high: 46, round: 9 });
    context.fill();
    context.strokeStyle = hsl(18, 60, 24);
    context.lineWidth = 2.6;
    context.beginPath();
    context.moveTo(0, -22);
    context.bezierCurveTo(12, -10, -12, 10, 0, 22);
    context.stroke();
  },
  /** A blown fuse: burst, black, with splinters of its glass. */
  blown: (context, random) => {
    softSpot(context, 0, 0, 58, [
      [0, "rgba(6, 4, 3, 0.95)"],
      [0.6, "rgba(12, 7, 4, 0.7)"],
      [1, "rgba(12, 7, 4, 0)"],
    ]);
    for (const y of [-44, 43])
      tube(context, { x: y * 0.1, y, wide: 50, high: 18, round: 6 }, TONES.rust, {
        along: "y",
        lift: 3,
      });
    for (let index = 0; index < 9; index++) {
      context.save();
      context.translate((random() - 0.5) * 44, (random() - 0.5) * 60);
      context.rotate(random() * FULL);
      context.fillStyle = index % 2 === 0 ? hsl(12, 40, 20) : "rgba(220, 206, 170, 0.6)";
      context.beginPath();
      context.moveTo(-7, 4);
      context.lineTo(1, -9);
      context.lineTo(6, 5);
      context.fill();
      context.restore();
    }
  },
  /** A loose bolt of brass. */
  bolt: (context) => {
    const trace = () => {
      context.beginPath();
      for (let corner = 0; corner < 6; corner++)
        context.lineTo(Math.cos((corner / 6) * FULL) * 50, Math.sin((corner / 6) * FULL) * 50);
      context.closePath();
    };
    dropShade(context, trace, 7, 0.65);
    const soft = context.createLinearGradient(-40, -40, 40, 40);
    soft.addColorStop(0, hsl(42, 58, 66));
    soft.addColorStop(0.5, hsl(38, 52, 46));
    soft.addColorStop(1, hsl(30, 48, 24));
    context.fillStyle = soft;
    trace();
    context.fill();
    knob(context, 0, 0, 27, { hue: 40, saturation: 52, lightness: 52 }, 0);
    context.strokeStyle = hsl(28, 44, 20, 0.9);
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(-20, 0);
    context.lineTo(20, 0);
    context.stroke();
  },
  /** A disc of the straw spreader with its four paddles. */
  disc: (context, random) => {
    knob(context, 0, 0, 57, TONES.steel, 4);
    context.fillStyle = "rgba(20, 11, 5, 0.32)";
    context.fill();
    for (let paddle = 0; paddle < 4; paddle++) {
      context.save();
      context.rotate((paddle / 4) * FULL);
      tube(context, { x: 0, y: -36, wide: 15, high: 42, round: 5 }, TONES.ochre, {
        along: "y",
        lift: 4,
      });
      context.restore();
    }
    wear(
      context,
      random,
      () => {
        context.beginPath();
        context.ellipse(0, 0, 57, 57, 0, 0, FULL);
      },
      { x: 0, y: 0, wide: 114, high: 114 },
      1,
    );
    knob(context, 0, 0, 16, TONES.red, 5);
  },
  /** A wheel of a belt. */
  pulley: (context) => {
    knob(context, 0, 0, 56, TONES.steel, 5);
    for (let hole = 0; hole < 4; hole++) {
      const turn = (hole / 4) * FULL;
      pit(context, {
        x: Math.cos(turn) * 30,
        y: Math.sin(turn) * 30,
        wide: 24,
        high: 24,
        round: 12,
      });
    }
    knob(context, 0, 0, 13, TONES.rust, 3);
  },
  /** The straw hat of the driver, with a red ribbon, and his shoulders in a checked shirt. */
  driver: (context, random) => {
    context.fillStyle = hsl(210, 14, 34);
    traceBox(context, { x: 0, y: 12, wide: 120, high: 58, round: 28 });
    context.fill();
    context.save();
    traceBox(context, { x: 0, y: 12, wide: 120, high: 58, round: 28 });
    context.clip();
    context.strokeStyle = "rgba(230, 222, 200, 0.25)";
    context.lineWidth = 5;
    for (let x = -56; x < 60; x += 16) {
      context.beginPath();
      context.moveTo(x, -20);
      context.lineTo(x, 44);
      context.stroke();
    }
    context.restore();
    const brim = () => {
      context.beginPath();
      context.ellipse(0, -2, 50, 47, 0, 0, FULL);
    };
    dropShade(context, brim, 8, 0.6);
    const straw = context.createRadialGradient(-16, -18, 4, 0, 0, 52);
    straw.addColorStop(0, hsl(44, 52, 68));
    straw.addColorStop(1, hsl(38, 44, 42));
    context.fillStyle = straw;
    brim();
    context.fill();
    context.lineWidth = 1.6;
    for (let ring = 12; ring < 50; ring += 5) {
      context.strokeStyle = hsl(34, 42, between(random, 28, 40), 0.5);
      context.beginPath();
      context.ellipse(0, -2, ring, ring * 0.94, 0, 0, FULL);
      context.stroke();
    }
    knob(context, 0, -3, 26, { hue: 43, saturation: 48, lightness: 56 }, 5);
    context.strokeStyle = hsl(4, 56, 36);
    context.lineWidth = 6;
    context.beginPath();
    context.ellipse(0, -3, 27, 26, 0, 0, FULL);
    context.stroke();
  },
  /** A fist of the driver in a leather glove. */
  fist: (context) => {
    knob(context, 0, 0, 44, { hue: 28, saturation: 38, lightness: 38 }, 8);
    context.strokeStyle = hsl(24, 40, 20, 0.8);
    context.lineWidth = 6;
    context.lineCap = "round";
    for (const x of [-22, -7, 8, 23]) {
      context.beginPath();
      context.moveTo(x, -36);
      context.quadraticCurveTo(x + 3, -20, x, -8);
      context.stroke();
    }
  },
  /** Soft pink: the lane of a pipe that will blow, or a place that will hurt. It fades at its left and right edges. */
  lane: (context) => {
    const soft = context.createLinearGradient(-HALF, 0, HALF, 0);
    soft.addColorStop(0, "rgba(255, 60, 140, 0)");
    soft.addColorStop(0.14, "rgba(255, 70, 150, 0.75)");
    soft.addColorStop(0.34, "rgba(255, 60, 140, 0.32)");
    soft.addColorStop(0.66, "rgba(255, 60, 140, 0.32)");
    soft.addColorStop(0.86, "rgba(255, 70, 150, 0.75)");
    soft.addColorStop(1, "rgba(255, 60, 140, 0)");
    context.fillStyle = soft;
    context.fillRect(-HALF, -HALF, HALF * 2, HALF * 2);
  },
  /** A soft light: the lamps, the hot mouth of a pipe. */
  glow: (context) => {
    softSpot(context, 0, 0, 62, [
      [0, "rgba(255, 214, 140, 0.95)"],
      [0.3, "rgba(255, 170, 80, 0.5)"],
      [1, "rgba(255, 130, 50, 0)"],
    ]);
  },
} as const satisfies Frames;

/** A field stone: gray, with soft planes and lichen. */
function stone(context: Context, random: Random, size: number): void {
  const corners = Array.from({ length: 9 }, (_, index) => {
    const turn = (index / 9) * FULL;
    const far = size * between(random, 0.86, 1.08);
    return { x: Math.cos(turn) * far, y: Math.sin(turn) * far * 0.92 };
  });
  const trace = () => {
    context.beginPath();
    corners.forEach((corner, index) => {
      const next = corners[(index + 1) % corners.length] ?? corner;
      const middle = { x: (corner.x + next.x) / 2, y: (corner.y + next.y) / 2 };
      if (index === 0) context.moveTo(middle.x, middle.y);
      else context.quadraticCurveTo(corner.x, corner.y, middle.x, middle.y);
    });
    const [first] = corners;
    const second = corners[1];
    if (first !== undefined && second !== undefined)
      context.quadraticCurveTo(
        first.x,
        first.y,
        (first.x + second.x) / 2,
        (first.y + second.y) / 2,
      );
  };
  dropShade(context, trace, size * 0.2, 0.6);
  const soft = context.createRadialGradient(-size * 0.4, -size * 0.45, 2, 0, 0, size * 1.1);
  soft.addColorStop(0, hsl(42, 12, 68));
  soft.addColorStop(0.5, hsl(36, 9, 48));
  soft.addColorStop(1, hsl(28, 12, 24));
  context.fillStyle = soft;
  trace();
  context.fill();
  context.save();
  trace();
  context.clip();
  for (let index = 0; index < 26; index++) {
    const x = (random() - 0.5) * size * 2;
    const y = (random() - 0.5) * size * 2;
    const tone =
      index % 5 === 0 ? "168, 160, 90" : index % 2 === 0 ? "30, 22, 14" : "236, 226, 200";
    softSpot(context, x, y, size * between(random, 0.05, 0.24), [
      [0, `rgba(${tone}, 0.4)`],
      [1, `rgba(${tone}, 0)`],
    ]);
  }
  context.restore();
}

/** A clod of dry earth with the top of a stone in it. `cracked`: how far it broke, from 0 to 1. */
function clod(context: Context, random: Random, cracked: number): void {
  const lumps = Array.from({ length: 15 }, (_, index) => {
    const turn = (index / 15) * FULL + (random() - 0.5) * 0.3;
    const far = between(random, 32, 42) + cracked * 4;
    return { x: Math.cos(turn) * far, y: Math.sin(turn) * far, size: between(random, 11, 17) };
  });
  softSpot(context, 6, 9, 62, [
    [0, "rgba(14, 7, 2, 0.8)"],
    [0.75, "rgba(14, 7, 2, 0.5)"],
    [1, "rgba(14, 7, 2, 0)"],
  ]);
  knob(context, 0, 0, 44, { hue: 28, saturation: 36, lightness: 22 }, 0);
  for (const { x, y, size } of lumps) {
    if (cracked > 0 && random() < cracked * 0.45) continue;
    knob(
      context,
      x,
      y,
      size,
      { hue: between(random, 24, 32), saturation: 38, lightness: between(random, 20, 31) },
      4,
    );
  }
  stone(context, random, 27 + cracked * 5);
  if (cracked === 0) return;
  context.strokeStyle = `rgba(12, 6, 2, ${String(0.75 * cracked)})`;
  context.lineCap = "round";
  for (let index = 0; index < 7; index++) {
    const turn = (index / 7) * FULL + random() * 0.5;
    context.lineWidth = between(random, 3, 6);
    context.beginPath();
    context.moveTo(Math.cos(turn) * 29, Math.sin(turn) * 29);
    context.lineTo(Math.cos(turn + 0.2) * 40, Math.sin(turn + 0.2) * 40);
    context.lineTo(Math.cos(turn + 0.05) * 54, Math.sin(turn + 0.05) * 54);
    context.stroke();
  }
}

/** A ripe head of a sunflower from above: dull gold petals around a dark disc with its seeds in spirals. */
function sunflower(context: Context, random: Random, dull: number): void {
  for (const [count, long, light] of [
    [19, 60, -7],
    [17, 54, 2],
  ] as const)
    for (let index = 0; index < count; index++) {
      const turn = ((index + (light > 0 ? 0.5 : 0)) / count) * FULL + (random() - 0.5) * 0.12;
      context.save();
      context.rotate(turn);
      const far = long * between(random, 0.86, 1);
      const soft = context.createLinearGradient(0, -24, 0, -far);
      const shade = 7 * Math.cos(turn + 0.8);
      soft.addColorStop(0, hsl(28, 56, 26 + light - dull));
      soft.addColorStop(0.5, hsl(38, 62, 41 + light + shade - dull));
      soft.addColorStop(1, hsl(41, 60, 48 + light + shade - dull));
      context.fillStyle = soft;
      context.beginPath();
      context.moveTo(-6, -24);
      context.quadraticCurveTo(-12, -far * 0.7, 0, -far);
      context.quadraticCurveTo(12, -far * 0.7, 6, -24);
      context.fill();
      context.restore();
    }
  knob(context, 0, 0, 33, { hue: 26, saturation: 44, lightness: 17 - dull * 0.4 }, 5);
  for (let index = 1; index < 90; index++) {
    const turn = index * 2.39996;
    const far = 3.3 * Math.sqrt(index);
    context.save();
    context.translate(Math.cos(turn) * far, Math.sin(turn) * far);
    paintSeed(context, 3.6, turn + Math.PI / 2, far > 20 ? 8 : 0);
    context.restore();
  }
}

const FIELD_THINGS = {
  clod: (context, random) => {
    clod(context, random, 0);
  },
  cracked: (context, random) => {
    clod(context, random, 0.5);
  },
  broken: (context, random) => {
    clod(context, random, 1);
  },
  stone: (context, random) => {
    stone(context, random, 50);
  },
  /** The head that the reel throws. */
  flower: (context, random) => {
    sunflower(context, random, 0);
  },
  /** A flower that still stands in the row before the reel: with its leaves, darker, it lies deeper. */
  plant: (context, random) => {
    for (const turn of [0.5, 2.3, 4.2]) {
      context.save();
      context.rotate(turn);
      context.translate(0, -34);
      const soft = context.createLinearGradient(-20, -10, 20, 20);
      soft.addColorStop(0, hsl(82, 30, 31));
      soft.addColorStop(1, hsl(90, 34, 15));
      context.fillStyle = soft;
      context.beginPath();
      context.moveTo(0, 20);
      context.bezierCurveTo(-34, 8, -20, -20, 0, -29);
      context.bezierCurveTo(20, -20, 34, 8, 0, 20);
      context.fill();
      context.restore();
    }
    context.scale(0.72, 0.72);
    sunflower(context, random, 9);
  },
  petal: (context) => {
    const soft = context.createLinearGradient(-10, -50, 10, 50);
    soft.addColorStop(0, hsl(42, 62, 52));
    soft.addColorStop(1, hsl(30, 58, 30));
    context.fillStyle = soft;
    context.beginPath();
    context.moveTo(0, -56);
    context.quadraticCurveTo(26, -8, 7, 56);
    context.quadraticCurveTo(-26, 4, 0, -56);
    context.fill();
  },
  straw: (context) => {
    context.fillStyle = hsl(43, 44, 54);
    traceBox(context, { x: 0, y: 0, wide: 12, high: 118, round: 5 });
    context.fill();
    context.fillStyle = "rgba(255, 244, 206, 0.45)";
    traceBox(context, { x: -3, y: 0, wide: 4, high: 112, round: 2 });
    context.fill();
  },
  seed: (context) => {
    paintSeed(context, 50, 0, 6);
  },
  /** A puff of dust: soft, with a few lumps. */
  dust: (context, random) => {
    for (let index = 0; index < 9; index++) {
      const turn = (index / 9) * FULL;
      const far = index === 0 ? 0 : between(random, 10, 26);
      softSpot(context, Math.cos(turn) * far, Math.sin(turn) * far, between(random, 22, 36), [
        [0, hsl(38, 32, between(random, 50, 62), 0.34)],
        [1, hsl(38, 30, 52, 0)],
      ]);
    }
  },
  steam: (context, random) => {
    // Many small lumps, light at the top left: a round puff looked like a ball.
    for (let index = 0; index < 26; index++) {
      const turn = random() * FULL;
      const far = between(random, 2, 38);
      const x = Math.cos(turn) * far;
      const y = Math.sin(turn) * far * 0.8;
      const light = 78 - (x + y) * 0.22;
      softSpot(context, x, y, between(random, 11, 24), [
        [0, hsl(38, 14, light, 0.26)],
        [1, hsl(38, 14, light, 0)],
      ]);
    }
  },
  /** The soft pink rim around a thrown head: it hurts. */
  peril: (context) => {
    const soft = context.createRadialGradient(0, 0, 26, 0, 0, 62);
    soft.addColorStop(0, "rgba(255, 70, 150, 0)");
    soft.addColorStop(0.45, "rgba(255, 80, 156, 0.95)");
    soft.addColorStop(1, "rgba(255, 70, 150, 0)");
    context.fillStyle = soft;
    context.fillRect(-63, -63, 126, 126);
  },
  /** The hot smoke of the exhaust: dark, with fire in it. */
  smoke: (context, random) => {
    for (let index = 0; index < 11; index++) {
      const turn = (index / 11) * FULL;
      const far = index < 2 ? 4 : between(random, 12, 27);
      softSpot(context, Math.cos(turn) * far, Math.sin(turn) * far, between(random, 22, 36), [
        [0, hsl(18, 14, between(random, 13, 26), 0.62)],
        [1, hsl(18, 12, 18, 0)],
      ]);
    }
    softSpot(context, 0, 0, 34, [
      [0, "rgba(255, 120, 60, 0.5)"],
      [1, "rgba(220, 70, 40, 0)"],
    ]);
  },
  /** A field mouse that runs up: brown, with round ears. Its tail is at the bottom. */
  mouse: (context, random) => {
    context.strokeStyle = hsl(18, 24, 40);
    context.lineWidth = 4;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(0, 32);
    context.bezierCurveTo(12, 44, -12, 52, 2, 62);
    context.stroke();
    const body = () => {
      context.beginPath();
      context.ellipse(0, 10, 20, 29, 0, 0, FULL);
      context.ellipse(0, -27, 13.5, 19, 0, 0, FULL);
    };
    dropShade(context, body, 6, 0.5);
    const fur = context.createLinearGradient(-20, -20, 22, 24);
    fur.addColorStop(0, hsl(28, 34, 44));
    fur.addColorStop(1, hsl(22, 34, 20));
    context.fillStyle = fur;
    body();
    context.fill();
    for (let index = 0; index < 90; index++) {
      const x = (random() - 0.5) * 34;
      const y = between(random, -36, 36);
      if ((x / 18) ** 2 + ((y - 6) / 34) ** 2 > 0.9) continue;
      context.strokeStyle = random() < 0.5 ? hsl(30, 36, 56, 0.35) : hsl(22, 34, 14, 0.35);
      context.lineWidth = 1.6;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + x * 0.08, y + 7);
      context.stroke();
    }
    for (const side of [-1, 1]) {
      knob(context, side * 13, -24, 9.5, { hue: 26, saturation: 32, lightness: 32 }, 3);
      softSpot(context, side * 13, -23, 6.5, [
        [0, "rgba(206, 140, 120, 0.9)"],
        [1, "rgba(206, 140, 120, 0)"],
      ]);
      context.fillStyle = "#120a06";
      context.beginPath();
      context.ellipse(side * 6.5, -36, 2.2, 2.6, 0, 0, FULL);
      context.fill();
    }
  },
  /** The shade of a bird that flies over the field. */
  bird: (context) => {
    context.shadowColor = "rgba(10, 6, 3, 1)";
    context.shadowBlur = 10;
    context.fillStyle = "rgba(10, 6, 3, 0.9)";
    context.beginPath();
    context.moveTo(0, -34);
    context.quadraticCurveTo(7, -20, 10, -14);
    context.quadraticCurveTo(36, -20, 58, 6);
    context.quadraticCurveTo(30, 0, 9, 10);
    context.lineTo(12, 40);
    context.lineTo(0, 32);
    context.lineTo(-12, 40);
    context.lineTo(-9, 10);
    context.quadraticCurveTo(-30, 0, -58, 6);
    context.quadraticCurveTo(-36, -20, -10, -14);
    context.quadraticCurveTo(-7, -20, 0, -34);
    context.fill();
  },
} as const satisfies Frames;

function numbersOf<Name extends string>(names: Name[]): (name: Name) => number {
  return (name) => names.indexOf(name);
}
const namesOf = <Name extends string>(frames: Record<Name, unknown>): Name[] =>
  Object.keys(frames).filter((name): name is Name => name in frames);

const PART_NAMES = namesOf(PARTS);
const FIELD_NAMES = namesOf(FIELD_THINGS);
export const PART_COUNT = PART_NAMES.length;
export const FIELD_COUNT = FIELD_NAMES.length;
/** The number of a picture on its sheet. */
export const partFrame = numbersOf(PART_NAMES);
export const fieldFrame = numbersOf(FIELD_NAMES);
export type FieldThing = (typeof FIELD_NAMES)[number];

export function paintHarvesterParts(): HTMLCanvasElement {
  return sheetOf(PARTS, 41);
}

export function paintHarvesterField(): HTMLCanvasElement {
  return sheetOf(FIELD_THINGS, 141);
}
