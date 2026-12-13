import { FIELD } from "../sim/field.ts";
import type { BenchMat } from "./bench-places.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";

/**
 * The painted workbench of the mechanic, seen from above (`workbench-view.ts`): planks of warm wood with grain and
 * knots, nail heads at their ends, a spool of thread, pins, curls of shavings and a little spilled pollen. The middle
 * stays calm: the weapon of Seven lies there. A soft dark falls at the edges.
 */

/** The size of the picture in pixels: the shape of the field. */
export const WORKBENCH_PICTURE = { width: 1600, height: 900 };
/** The bench is this many field units wider and higher than the field: no edge shows. */
export const BENCH_MARGIN = 40;

/** The colors of the planks: each plank has its own tone. */
const PLANKS = ["#9a6a3c", "#8c5e33", "#a5744a", "#93653a", "#9f6f42"];

/** One plank: a band across the picture, with grain lines along it and a knot or two. */
function paintPlank(
  context: CanvasRenderingContext2D,
  random: () => number,
  top: number,
  height: number,
  color: string,
): void {
  const { width } = WORKBENCH_PICTURE;
  const gradient = context.createLinearGradient(0, top, 0, top + height);
  gradient.addColorStop(0, "rgba(255, 230, 190, 0.18)");
  gradient.addColorStop(0.5, "rgba(0, 0, 0, 0)");
  gradient.addColorStop(1, "rgba(40, 20, 5, 0.25)");
  context.fillStyle = color;
  context.fillRect(0, top, width, height);
  context.fillStyle = gradient;
  context.fillRect(0, top, width, height);
  // The grain: long thin lines with a slow wave.
  context.lineCap = "round";
  for (let line = 0; line < 18; line++) {
    const y = top + random() * height;
    const amplitude = 2 + random() * 6;
    const length = 300 + random() * 900;
    const start = random() * width - 200;
    context.strokeStyle = `rgba(60, 30, 10, ${(0.12 + random() * 0.18).toFixed(2)})`;
    context.lineWidth = 1 + random() * 2;
    context.beginPath();
    for (let step = 0; step <= 40; step++) {
      const x = start + (length * step) / 40;
      const wobble = Math.sin((step / 40) * Math.PI * (1 + random() * 0.02) * 3) * amplitude;
      if (step === 0) context.moveTo(x, y + wobble);
      else context.lineTo(x, y + wobble);
    }
    context.stroke();
  }
  // A knot with rings of grain around it.
  const knots = random() < 0.6 ? 1 : 2;
  for (let knot = 0; knot < knots; knot++) {
    const x = 120 + random() * (width - 240);
    const y = top + height * (0.3 + random() * 0.4);
    for (let ring = 4; ring >= 0; ring--) {
      context.strokeStyle = `rgba(55, 28, 8, ${(0.25 - ring * 0.035).toFixed(2)})`;
      context.lineWidth = 2;
      context.beginPath();
      context.ellipse(x, y, 10 + ring * 9, 5 + ring * 4, 0, 0, Math.PI * 2);
      context.stroke();
    }
    context.fillStyle = "rgba(50, 24, 6, 0.6)";
    context.beginPath();
    context.ellipse(x, y, 8, 4, 0, 0, Math.PI * 2);
    context.fill();
  }
  // The gap to the next plank.
  context.fillStyle = "rgba(25, 12, 3, 0.75)";
  context.fillRect(0, top + height - 3, width, 3);
  // Nail heads at the ends of the plank.
  for (const x of [40, width - 40]) {
    context.fillStyle = "#4a4640";
    context.beginPath();
    context.arc(x, top + height / 2, 7, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "rgba(255, 255, 255, 0.35)";
    context.beginPath();
    context.arc(x - 2, top + height / 2 - 2, 2.5, 0, Math.PI * 2);
    context.fill();
  }
}

/** A spool of thread: its two rims and the thread wound on it, and a loose end. */
function paintSpool(context: CanvasRenderingContext2D, x: number, y: number): void {
  context.save();
  context.translate(x, y);
  context.fillStyle = "rgba(20, 10, 2, 0.35)";
  context.beginPath();
  context.ellipse(10, 12, 70, 70, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#c9a26a";
  context.beginPath();
  context.arc(0, 0, 66, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#c8323a";
  context.beginPath();
  context.arc(0, 0, 52, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "rgba(90, 10, 15, 0.5)";
  context.lineWidth = 1.5;
  for (let ring = 20; ring < 52; ring += 4) {
    context.beginPath();
    context.arc(0, 0, ring, 0, Math.PI * 2);
    context.stroke();
  }
  context.fillStyle = "#3a2410";
  context.beginPath();
  context.arc(0, 0, 12, 0, Math.PI * 2);
  context.fill();
  // The loose end of the thread.
  context.strokeStyle = "#c8323a";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(45, 25);
  context.bezierCurveTo(120, 60, 90, 150, 180, 170);
  context.stroke();
  context.restore();
}

/** A pin: a thin shaft and a round colored head. */
function paintPin(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  head: string,
): void {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.strokeStyle = "rgba(20, 10, 2, 0.35)";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(4, 4);
  context.lineTo(124, 4);
  context.stroke();
  context.strokeStyle = "#cfd3d6";
  context.lineWidth = 2.5;
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(120, 0);
  context.stroke();
  context.fillStyle = head;
  context.beginPath();
  context.arc(0, 0, 9, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "rgba(255, 255, 255, 0.5)";
  context.beginPath();
  context.arc(-3, -3, 3, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

/** A curl of a shaving: a pale ribbon that rolls up. */
function paintShaving(context: CanvasRenderingContext2D, random: () => number): void {
  const { width, height } = WORKBENCH_PICTURE;
  const x = random() * width;
  const y = random() * height;
  const size = 14 + random() * 22;
  context.strokeStyle = "rgba(232, 196, 140, 0.85)";
  context.lineWidth = 4 + random() * 3;
  context.beginPath();
  context.arc(x, y, size, random() * Math.PI, random() * Math.PI + Math.PI * 1.4);
  context.stroke();
}

/**
 * A mat of felt under the things of a zone: a soft shade under it, the cloth with a fine weave and a light from the top
 * left, and a seam of stitches along its edge.
 */
function paintMat(context: CanvasRenderingContext2D, mat: BenchMat): void {
  // The picture is a little larger than the field (`BENCH_MARGIN`): a field unit is a little less than a pixel.
  const scaleX = WORKBENCH_PICTURE.width / (FIELD.width + BENCH_MARGIN);
  const scaleY = WORKBENCH_PICTURE.height / (FIELD.height + BENCH_MARGIN);
  const width = mat.width * scaleX;
  const height = mat.height * scaleY;
  const left = WORKBENCH_PICTURE.width / 2 + mat.x * scaleX - width / 2;
  const top = WORKBENCH_PICTURE.height / 2 - mat.y * scaleY - height / 2;
  context.save();
  context.fillStyle = "rgba(15, 6, 0, 0.45)";
  context.beginPath();
  context.roundRect(left + 6, top + 9, width, height, 26);
  context.fill();
  context.fillStyle = mat.color;
  context.beginPath();
  context.roundRect(left, top, width, height, 26);
  context.fill();
  context.clip();
  context.lineWidth = 1;
  for (let line = -height; line < width; line += 7) {
    context.strokeStyle = "rgba(255, 255, 255, 0.045)";
    context.beginPath();
    context.moveTo(left + line, top);
    context.lineTo(left + line + height, top + height);
    context.stroke();
    context.strokeStyle = "rgba(0, 0, 0, 0.08)";
    context.beginPath();
    context.moveTo(left + line + height, top);
    context.lineTo(left + line, top + height);
    context.stroke();
  }
  const light = context.createLinearGradient(left, top, left + width, top + height);
  light.addColorStop(0, "rgba(255, 235, 200, 0.16)");
  light.addColorStop(1, "rgba(0, 0, 0, 0.22)");
  context.fillStyle = light;
  context.fillRect(left, top, width, height);
  context.strokeStyle = "rgba(255, 226, 160, 0.55)";
  context.lineWidth = 2.5;
  context.setLineDash([11, 8]);
  context.beginPath();
  context.roundRect(left + 10, top + 10, width - 20, height - 20, 18);
  context.stroke();
  context.restore();
}

/** Paints the whole workbench with the mats of its zones into a canvas of `WORKBENCH_PICTURE`. */
export function paintWorkbench(context: CanvasRenderingContext2D, mats: readonly BenchMat[]): void {
  const { width, height } = WORKBENCH_PICTURE;
  const random = cosmeticRandom(91);
  const plankHeight = height / 6;
  for (let plank = 0; plank < 6; plank++) {
    paintPlank(
      context,
      random,
      plank * plankHeight,
      plankHeight,
      PLANKS[plank % PLANKS.length] ?? "#9a6a3c",
    );
  }
  for (let shaving = 0; shaving < 14; shaving++) paintShaving(context, random);
  paintSpool(context, 690, 770);
  paintPin(context, 480, 760, -0.3, "#2e7bd6");
  paintPin(context, 460, 820, -0.45, "#f2c230");
  paintPin(context, 90, 140, 0.4, "#2fa04a");
  // A little pollen, spilled from a jar.
  for (let grain = 0; grain < 60; grain++) {
    const x = 1350 + (random() - 0.5) * 260;
    const y = 120 + (random() - 0.5) * 140;
    context.fillStyle = `rgba(255, 210, 70, ${(0.5 + random() * 0.5).toFixed(2)})`;
    context.beginPath();
    context.arc(x, y, 2 + random() * 3, 0, Math.PI * 2);
    context.fill();
  }
  for (const mat of mats) paintMat(context, mat);
  // The soft dark at the edges: the light of the lantern falls on the middle.
  const dark = context.createRadialGradient(
    width / 2,
    height / 2,
    height * 0.35,
    width / 2,
    height / 2,
    width * 0.65,
  );
  dark.addColorStop(0, "rgba(0, 0, 0, 0)");
  dark.addColorStop(1, "rgba(10, 4, 0, 0.6)");
  context.fillStyle = dark;
  context.fillRect(0, 0, width, height);
}
