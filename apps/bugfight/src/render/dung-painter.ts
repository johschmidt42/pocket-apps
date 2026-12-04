import {
  DUNG_TONE,
  PELLET_TONE,
  GLINT_TONE,
  HEDGEHOG_DROPPING,
  dungSpot,
  glints,
  hedgehogOutline,
  pelletHeap,
  turned,
  type Dung,
} from "./dung-shapes.ts";
import { drawTurned, fill, paintLump, stroke, traceOval, type Sheet } from "./paint-canvas.ts";
import { blob, hsl, toneColor } from "./paint-shapes.ts";

/**
 * Paints a small pile of dung on the ground (see `dung-shapes.ts`): a little funny, as in a cartoon, and not
 * disgusting. Each part has volume (a light at the top left, a shade at the bottom right, a short soft shade on the
 * ground around its foot) and no dark outline. The light does not turn with the pile: the pile is drawn unturned, and
 * its shape is turned.
 */
export function paintDung(sheet: Sheet, random: () => number, dung: Dung): void {
  drawTurned(sheet, random, dung.center, 0, dungSpot(dung).radius * 1.4, (context, own) => {
    switch (dung.kind) {
      case "hedgehog":
        paintHedgehogDropping(context, own, dung.angle);
        return;
      case "pellets":
        paintPellets(context, own, Math.floor(4 + own() * 3));
        return;
    }
  });
}

/**
 * Paints a small heap of pellets: nearly black, each a little longer than wide (the shape of an olive) and turned its
 * own way, with a small wet gloss at its top left. The back pellets first.
 */
function paintPellets(
  context: CanvasRenderingContext2D,
  random: () => number,
  count: number,
): void {
  const pellets = pelletHeap(random, count).sort((one, other) => one.center.y - other.center.y);
  for (const { center, radius } of pellets) {
    context.save();
    context.translate(center.x, center.y);
    const shape = blob(random, { x: 0, y: 0 }, radius, 0.06, 10, 0.72, random() * Math.PI);
    paintLump(context, shape, radius, PELLET_TONE, 0.8);
    // The wet gloss at the top left: a soft sheen and a small sharp light in it.
    fill(context, hsl(30, 10, 60, 0.25), () => {
      traceOval(
        context,
        { x: -radius * 0.3, y: -radius * 0.34 },
        radius * 0.3,
        radius * 0.18,
        -0.7,
        0,
      );
    });
    fill(context, hsl(40, 12, 82, 0.6), () => {
      traceOval(
        context,
        { x: -radius * 0.36, y: -radius * 0.38 },
        radius * 0.11,
        radius * 0.07,
        -0.7,
        0,
      );
    });
    context.restore();
  }
}

/**
 * Paints the dropping of a hedgehog: a short, dark, bent piece, thicker at its back end, with a few dull glints of the
 * shells of the beetles that the hedgehog ate.
 */
function paintHedgehogDropping(
  context: CanvasRenderingContext2D,
  random: () => number,
  angle: number,
): void {
  const bend = (random() < 0.5 ? -1 : 1) * (14 + random() * 6);
  const shape = hedgehogOutline(bend).map((point) => turned(point, angle));
  paintLump(context, shape, 40, DUNG_TONE, 1);
  // A wet gloss along its top: it catches the light, and the dropping shows on the dark lawn.
  const { length: long } = HEDGEHOG_DROPPING;
  stroke(context, hsl(36, 14, 66, 0.3), 3, () => {
    for (let step = 0; step <= 8; step++) {
      const part = 0.18 + (step / 8) * 0.64;
      const at = turned({ x: (part - 0.5) * long, y: bend * Math.sin(Math.PI * part) - 7 }, angle);
      if (step === 0) context.moveTo(at.x, at.y);
      else context.lineTo(at.x, at.y);
    }
  });
  // Two soft creases across it: it looks like a short sausage in a cartoon, not like a stick or a hole.
  const { length, radius } = HEDGEHOG_DROPPING;
  stroke(context, toneColor(DUNG_TONE, -8, 0.7), 2.2, () => {
    for (const part of [0.36, 0.64]) {
      const middle = { x: (part - 0.5) * length, y: bend * Math.sin(Math.PI * part) };
      const from = turned({ x: middle.x - 3, y: middle.y - radius * 0.8 }, angle);
      const over = turned({ x: middle.x + 3, y: middle.y }, angle);
      const to = turned({ x: middle.x - 3, y: middle.y + radius * 0.8 }, angle);
      context.moveTo(from.x, from.y);
      context.quadraticCurveTo(over.x, over.y, to.x, to.y);
    }
  });
  for (const glint of glints(random, 4 + Math.floor(random() * 3))) {
    const at = turned(glint, angle);
    fill(context, toneColor(GLINT_TONE, 0, 0.8), () => {
      traceOval(context, at, 2.6, 1.5, angle + random(), 0);
    });
    fill(context, toneColor(GLINT_TONE, 26, 0.6), () => {
      traceOval(context, { x: at.x - 0.8, y: at.y - 0.6 }, 0.8, 0.6, 0, 0);
    });
  }
}
