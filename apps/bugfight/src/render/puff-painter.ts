import { CanvasTexture, SRGBColorSpace } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";

/** The tones of a painted cloud: its shade below, the folds between its lumps, its body, and its
 * light at the top left. */
export type PuffColors = { shade: string; fold: string; body: string; light: string };

const SIDE = 256;

/**
 * A painted cloud of round lumps with the radius of the picture: opaque, with a shade at its lower right and light at its
 * upper left, as the light of the scene. The foam of the cork, the smoke of the bark doll and the air of the vortex use it.
 * `bubbles`: that many small bubbles with a rim and a glint lie on it.
 */
export function createPuffTexture(
  seed: number,
  { shade, fold, body, light }: PuffColors,
  bubbles = 0,
): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = SIDE;
  canvas.height = SIDE;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("The browser has no 2D canvas.");
  const random = cosmeticRandom(seed);
  const middle = SIDE / 2;
  const disc = (x: number, y: number, radius: number, color: string) => {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  };
  // The outer lumps are uneven: the edge is no even ring. The inner ones fill the middle.
  const lumps = Array.from({ length: 24 }, (_, index) => {
    const outer = index < 13;
    const angle = ((index + 0.5 * random()) / (outer ? 13 : 11)) * Math.PI * 2;
    const radius = middle * (outer ? 0.2 + 0.13 * random() : 0.24 + 0.14 * random());
    const out = outer ? (middle - radius - 6) * (0.86 + 0.14 * random()) : middle * 0.4 * random();
    return { x: middle + Math.cos(angle) * out, y: middle + Math.sin(angle) * out, radius };
  });
  for (const { x, y, radius } of lumps) disc(x + 3, y + 4, radius + 1.5, shade);
  disc(middle, middle, middle * 0.62, body);
  for (const { x, y, radius } of lumps) {
    const round = context.createRadialGradient(
      x - radius * 0.35,
      y - radius * 0.4,
      radius * 0.1,
      x,
      y,
      radius,
    );
    round.addColorStop(0, light);
    round.addColorStop(0.6, body);
    round.addColorStop(1, fold);
    context.fillStyle = round;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }
  for (let index = 0; index < bubbles; index++) {
    const angle = random() * Math.PI * 2;
    const out = middle * 0.8 * Math.sqrt(random());
    const radius = middle * (0.025 + 0.095 * random() ** 3);
    const x = middle + Math.cos(angle) * out;
    const y = middle + Math.sin(angle) * out;
    context.globalAlpha = 0.55;
    disc(x, y, radius, shade);
    context.globalAlpha = 1;
    disc(x - radius * 0.06, y - radius * 0.08, radius * 0.86, light);
    context.globalAlpha = 0.6;
    disc(x + radius * 0.12, y + radius * 0.14, radius * 0.6, body);
    context.globalAlpha = 1;
    disc(x - radius * 0.32, y - radius * 0.36, radius * 0.26, "#ffffff");
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** The colors of the champagne foam. */
export const FOAM_COLORS: PuffColors = {
  shade: "#cf9f4c",
  fold: "#e6c98a",
  body: "#f6e3b6",
  light: "#fffaea",
};
