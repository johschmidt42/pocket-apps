import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { context2d } from "./paint-canvas.ts";

/**
 * The pictures of the flood (`flood-view.ts`), painted one time on canvases: the net of light on the water, the stream of
 * a jet, its foam, and the wet crack in the wall.
 */

type Context = CanvasRenderingContext2D;

function textureOf(width: number, height: number, paint: (context: Context) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(context2d(canvas));
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** The size of a tile of the water in pixels. */
const WATER = 256;

/** The net of light has this many cells in a row of its tile. */
const CELLS = 5;
/** The middle of each cell, away from the grid: else the net is regular. */
const MIDDLES = (() => {
  const random = cosmeticRandom(53);
  return Array.from({ length: CELLS * CELLS }, () => ({ x: random(), y: random() }));
})();

/**
 * The light on the water at a point of its tile (0 to 1 in both directions), from 0 to 1: a net of bright soft lines, as
 * the sun draws it on the ground of a pool. The lines run between the cells: where the two nearest middles of cells are
 * equally far. The cells go on over the edges of the tile: it repeats without a seam.
 */
export function lightOnWater(u: number, v: number): number {
  // Small waves bend the lines.
  const x = u * CELLS + 0.22 * Math.sin(v * 4 * Math.PI + 1);
  const y = v * CELLS + 0.22 * Math.sin(u * 4 * Math.PI + 2);
  let first = Infinity;
  let second = Infinity;
  for (let row = Math.floor(y) - 1; row <= Math.floor(y) + 1; row++) {
    for (let column = Math.floor(x) - 1; column <= Math.floor(x) + 1; column++) {
      const wrapped = (number: number) => ((number % CELLS) + CELLS) % CELLS;
      const middle = MIDDLES[wrapped(row) * CELLS + wrapped(column)] ?? { x: 0.5, y: 0.5 };
      const far = Math.hypot(column + middle.x - x, row + middle.y - y);
      if (far < first) {
        second = first;
        first = far;
      } else if (far < second) second = far;
    }
  }
  return Math.max(1 - (second - first) * 1.9, 0) ** 4;
}

/** The water on the floor: the net of light on a clear blue green. It repeats in both directions. */
export function paintWater(): CanvasTexture {
  const texture = textureOf(WATER, WATER, (context) => {
    const image = context.createImageData(WATER, WATER);
    for (let row = 0; row < WATER; row++) {
      for (let column = 0; column < WATER; column++) {
        const light = lightOnWater(column / WATER, row / WATER);
        const at = (row * WATER + column) * 4;
        image.data[at] = 24 + 170 * light;
        image.data[at + 1] = 82 + 160 * light;
        image.data[at + 2] = 104 + 148 * light;
        image.data[at + 3] = 120 + 100 * light;
      }
    }
    context.putImageData(image, 0, 0);
  });
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  return texture;
}

/** The way of a jet that comes: a soft band with arrows in its direction (to the right). It repeats along the jet. */
export function paintWay(): CanvasTexture {
  const texture = textureOf(128, 64, (context) => {
    const band = context.createLinearGradient(0, 0, 0, 64);
    band.addColorStop(0, "rgba(150, 222, 250, 0)");
    band.addColorStop(0.2, "rgba(150, 222, 250, 0.45)");
    band.addColorStop(0.8, "rgba(150, 222, 250, 0.45)");
    band.addColorStop(1, "rgba(150, 222, 250, 0)");
    context.fillStyle = band;
    context.fillRect(0, 0, 128, 64);
    context.strokeStyle = "rgba(235, 251, 255, 0.95)";
    context.lineWidth = 7;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(50, 18);
    context.lineTo(72, 32);
    context.lineTo(50, 46);
    context.stroke();
  });
  texture.wrapS = RepeatWrapping;
  return texture;
}

/**
 * The mask over the whole way of a jet: its far end is round and soft. The arrows repeat along the way, the mask does
 * not. `aspect` is the length of the way in widths of the way.
 */
export function paintWayEnd(aspect: number): CanvasTexture {
  const height = 64;
  const width = Math.round(height * aspect);
  return textureOf(width, height, (context) => {
    context.fillStyle = "#000000";
    context.fillRect(0, 0, width, height);
    const radius = height / 2;
    const middle = width - radius;
    /** The light falls off from the middle line to the rim: the same steps along the way and around its end. */
    const fallOff = (light: CanvasGradient) => {
      light.addColorStop(0, "#ffffff");
      light.addColorStop(0.55, "#f0f0f0");
      light.addColorStop(1, "#000000");
      return light;
    };
    // The two halves of the way, then its round end. (A fall-off that began only at the end showed as a hard edge.)
    for (const rim of [0, height]) {
      context.fillStyle = fallOff(context.createLinearGradient(0, radius, 0, rim));
      context.fillRect(0, Math.min(rim, radius), middle, radius);
    }
    context.fillStyle = fallOff(
      context.createRadialGradient(middle, radius, 0, middle, radius, radius),
    );
    context.fillRect(middle, 0, radius, height);
  });
}

/** The size of the picture of the stream in pixels. It repeats along the jet. */
const STREAM = { width: 512, height: 128 };

/** The stream of a jet: deep blue at its edges, bright in its middle, with long streaks of foam and a torn rim. */
export function paintStream(): CanvasTexture {
  const { width, height } = STREAM;
  const texture = textureOf(width, height, (context) => {
    const random = cosmeticRandom(41);
    const body = context.createLinearGradient(0, 0, 0, height);
    body.addColorStop(0.1, "rgba(60, 130, 170, 0)");
    body.addColorStop(0.2, "rgba(70, 150, 190, 0.9)");
    body.addColorStop(0.5, "rgba(150, 215, 235, 0.95)");
    body.addColorStop(0.8, "rgba(60, 135, 175, 0.9)");
    body.addColorStop(0.9, "rgba(50, 115, 155, 0)");
    context.fillStyle = body;
    context.fillRect(0, 0, width, height);
    /** A long soft stroke along the jet. It goes on over the seam. */
    const streak = (y: number, length: number, thick: number, color: string) => {
      const x = random() * width;
      context.fillStyle = color;
      for (const shift of [0, -width]) {
        context.beginPath();
        context.ellipse(x + shift, y, length, thick, (random() - 0.5) * 0.03, 0, Math.PI * 2);
        context.fill();
      }
    };
    for (let index = 0; index < 26; index++) {
      streak(
        26 + random() * 76,
        40 + random() * 110,
        1.5 + random() * 3,
        "rgba(40, 105, 150, 0.4)",
      );
    }
    for (let index = 0; index < 46; index++) {
      streak(
        24 + random() * 80,
        30 + random() * 120,
        1 + random() * 2.6,
        "rgba(240, 252, 255, 0.6)",
      );
    }
    // The foam at both rims: many small bubbles.
    for (let index = 0; index < 260; index++) {
      const side = index % 2 === 0 ? 20 : height - 20;
      const x = random() * width;
      const y = side + (random() - 0.5) * 22;
      const radius = 2 + random() * 6;
      context.fillStyle = random() < 0.7 ? "rgba(246, 253, 255, 0.85)" : "rgba(170, 220, 238, 0.8)";
      for (const shift of [0, width, -width]) {
        context.beginPath();
        context.arc(x + shift, y, radius, 0, Math.PI * 2);
        context.fill();
      }
    }
  });
  texture.wrapS = RepeatWrapping;
  return texture;
}

/** A ball of foam: many bubbles, dense in the middle. */
export function paintFoam(): CanvasTexture {
  return textureOf(128, 128, (context) => {
    const random = cosmeticRandom(43);
    for (let index = 0; index < 120; index++) {
      const angle = random() * Math.PI * 2;
      const far = Math.sqrt(random()) * 48;
      context.fillStyle =
        index % 4 === 0 ? "rgba(140, 200, 225, 0.75)" : "rgba(248, 254, 255, 0.85)";
      context.beginPath();
      context.arc(
        64 + Math.cos(angle) * far,
        64 + Math.sin(angle) * far,
        3 + random() * 9 * (1 - far / 70),
        0,
        Math.PI * 2,
      );
      context.fill();
    }
  });
}

/**
 * The wall where a jet will come out of it, for the left wall: a dark wet spot at the left edge, with cracks that run out
 * of it and drops on it.
 */
export function paintCrack(): CanvasTexture {
  return textureOf(256, 256, (context) => {
    const random = cosmeticRandom(47);
    const wet = context.createRadialGradient(20, 128, 6, 20, 128, 125);
    wet.addColorStop(0, "rgba(6, 22, 32, 0.95)");
    wet.addColorStop(0.45, "rgba(14, 42, 56, 0.7)");
    wet.addColorStop(1, "rgba(20, 60, 80, 0)");
    context.fillStyle = wet;
    context.fillRect(0, 0, 256, 256);
    context.lineCap = "round";
    context.lineJoin = "round";
    for (let index = 0; index < 9; index++) {
      let angle = -1.35 + (index / 8) * 2.7;
      let x = 10;
      let y = 128;
      const points: [number, number][] = [[x, y]];
      for (let joint = 0; joint < 5; joint++) {
        angle += (random() - 0.5) * 0.9;
        const length = 14 + random() * 22;
        x += Math.cos(angle) * length;
        y += Math.sin(angle) * length;
        points.push([x, y]);
      }
      for (const [color, thick] of [
        ["rgba(3, 8, 12, 0.95)", 7],
        ["rgba(120, 205, 235, 0.9)", 2.2],
      ] as const) {
        context.strokeStyle = color;
        context.lineWidth = thick * (1 - Math.abs(index - 4) * 0.1);
        context.beginPath();
        points.forEach(([px, py], at) => {
          if (at === 0) context.moveTo(px, py);
          else context.lineTo(px, py);
        });
        context.stroke();
      }
    }
  });
}
