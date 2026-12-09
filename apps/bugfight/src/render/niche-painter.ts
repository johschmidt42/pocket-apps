import { VISIT } from "../sim/lesson.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { paintCrumbs } from "./hall-painter.ts";
import { fill, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";

/**
 * The picture of the workshop of the ant nest, from above (see "The workshops of the ant nest" in CAMPAIGN.md): a
 * sister of the mechanic has her workshop in a niche in the right wall of the tunnels, which stood in the cave-in.
 * The light comes from the top left, as in all of the nest.
 *
 * - The wall juts out into the tunnel: a mass of earth from the right edge, lighter at its top.
 * - The niche is a hollow in its left side. Warm light falls out of it onto the floor.
 * - In the niche: her workbench, half the shell of a sunflower seed.
 * - On the floor in front: a bottle cap as the place where Seven lands, with the mark of the first workshop on it; a
 *   lantern (a glass bead with a glowworm in it), the sign of the workshop (a gear and a wrench), pins and a thimble.
 *
 * It is painted in field units, with y down. Its origin is the middle of the mouth of the niche: there she stands.
 */

/** The picture reaches this far from the mouth of the niche, in field units: to the left, the right, up and down. */
export const NICHE_REACH = { left: 260, right: 420, up: 300, down: 260 };

/** The bottle cap: its middle is the place where Seven lands (`VISIT.spot` from her, y down here). */
export const CAP = { x: VISIT.spot.x, y: -VISIT.spot.y, radius: 60 };

/** The lantern on the floor, at the top left of the mouth. The view adds its flickering light there. */
export const LANTERN = { x: -46, y: -70, radius: 13 };

const FULL = 2 * Math.PI;

/** The earth of the wall: a little lighter and warmer than the floor of the tunnels. */
const EARTH: Tone = { hue: 26, saturation: 24, lightness: 17 };

/** The mass of the wall: its middle, its half width and its half height. Its right part is out of the field. */
const WALL = { x: 210, y: -10, wide: 230, high: 260 };

/** The mouth of the niche in the left side of the wall: its middle, its half width and its half height. */
const MOUTH = { x: 46, y: 0, wide: 34, high: 62 };

/** Paints the workshop. `context` has its origin at the middle of the mouth, in field units, y down. */
export function paintNiche(context: CanvasRenderingContext2D): void {
  const random = cosmeticRandom(9157);
  paintWall(context, random);
  paintLightOnFloor(context);
  paintMouth(context);
  paintBench(context);
  paintCrumbs(context, random, { x: -40, y: 10 }, 220, 140, [0.8, 2.4], 90);
  paintClods(context, random);
  paintCap(context);
  paintPins(context);
  paintThimble(context, { x: -96, y: -40 });
  paintLantern(context);
  paintSign(context, { x: -8, y: -118 });
}

/** The outline (its radius is 1) at this center, with this half width and half height. */
function stretched(outline: Point[], center: Point, wide: number, high: number): Point[] {
  return outline.map((corner) => ({
    x: center.x + corner.x * wide,
    y: center.y + corner.y * high,
  }));
}

/**
 * The wall that juts out: layers of earth, each smaller and lighter, nearer to its top left: it is high, and the light
 * falls on its top. It throws a soft shade at its bottom. Crumbs lie at its foot.
 */
function paintWall(context: CanvasRenderingContext2D, random: () => number): void {
  const outline = blob(random, { x: 0, y: 0 }, 1, 0.1, 11);
  context.filter = "blur(16px)";
  fill(context, hsl(20, 30, 3, 0.55), () => {
    traceBlob(
      context,
      stretched(outline, { x: WALL.x + 14, y: WALL.y + 30 }, WALL.wide, WALL.high),
      0,
    );
  });
  const layers = 12;
  for (let layer = 0; layer < layers; layer++) {
    const part = layer / layers;
    const shrink = (1 - part) ** 0.8;
    context.filter = layer === 0 ? "blur(9px)" : "blur(6px)";
    fill(context, toneColor(EARTH, part * 22), () => {
      traceBlob(
        context,
        stretched(
          outline,
          { x: WALL.x + 60 * part, y: WALL.y - 40 * part },
          WALL.wide * shrink,
          WALL.high * shrink,
        ),
        0,
      );
    });
  }
  context.filter = "none";
  paintCrumbs(context, random, { x: WALL.x, y: WALL.y }, WALL.wide * 0.9, 360, [0.8, 2]);
}

/** The warm light of the workshop falls out of the niche onto the floor in front of it. */
function paintLightOnFloor(context: CanvasRenderingContext2D): void {
  fill(
    context,
    glow(context, { x: MOUTH.x - 20, y: MOUTH.y + 10 }, 0, 230, [
      hsl(36, 80, 55, 0.22),
      hsl(32, 70, 45, 0.1),
      hsl(30, 60, 40, 0),
    ]),
    () => {
      traceOval(context, { x: MOUTH.x - 20, y: MOUTH.y + 10 }, 230, 230, 0, 0);
    },
  );
}

/** The niche: a deep hollow in the wall, dark at its back, with a warm light in it. Its edge catches the light. */
function paintMouth(context: CanvasRenderingContext2D): void {
  const hollow = () => {
    traceOval(context, { x: MOUTH.x + 40, y: MOUTH.y }, MOUTH.wide + 40, MOUTH.high, 0, 0);
  };
  context.filter = "blur(4px)";
  fill(context, hsl(22, 30, 4, 0.6), () => {
    traceOval(context, { x: MOUTH.x + 40, y: MOUTH.y + 4 }, MOUTH.wide + 48, MOUTH.high + 8, 0, 0);
  });
  context.filter = "none";
  fill(
    context,
    glow(context, { x: MOUTH.x + 10, y: MOUTH.y }, 0, MOUTH.wide + 70, [
      hsl(34, 70, 34),
      hsl(28, 50, 16),
      hsl(22, 30, 4),
    ]),
    hollow,
  );
  // The edge of the niche at its top, in the light.
  context.filter = "blur(1px)";
  stroke(context, toneColor(EARTH, 26, 0.7), 3, () => {
    context.ellipse(
      MOUTH.x + 40,
      MOUTH.y,
      MOUTH.wide + 41,
      MOUTH.high + 1,
      0,
      1.05 * Math.PI,
      1.6 * Math.PI,
    );
  });
  context.filter = "none";
}

/** Her workbench in the niche: half the shell of a sunflower seed, with its dark and light stripes. */
function paintBench(context: CanvasRenderingContext2D): void {
  const center = { x: MOUTH.x + 52, y: MOUTH.y - 6 };
  const shell = () => {
    traceOval(context, center, 22, 44, 0.12, 0);
  };
  fill(context, hsl(30, 20, 8), shell);
  context.save();
  context.beginPath();
  traceOval(context, center, 20, 42, 0.12, 0);
  context.clip();
  for (let stripe = -3; stripe <= 3; stripe++) {
    fill(context, stripe % 2 === 0 ? hsl(40, 12, 62) : hsl(30, 14, 18), () => {
      traceOval(context, { x: center.x + stripe * 6, y: center.y }, 2.6, 44, 0.12, 0);
    });
  }
  // Its inside is lit by the lamp of the workshop.
  fill(context, hsl(38, 60, 60, 0.25), shell);
  context.restore();
  // A tool lies on the bench: a small file.
  stroke(context, hsl(210, 8, 70), 2, () => {
    traceLine(
      context,
      [
        { x: center.x - 6, y: center.y - 20 },
        { x: center.x + 4, y: center.y + 14 },
      ],
      0,
    );
  });
}

/** Clods of earth from the cave-in that lie on the floor: the niche stood, the roof of the tunnel did not. */
function paintClods(context: CanvasRenderingContext2D, random: () => number): void {
  for (let index = 0; index < 6; index++) {
    const at = away({ x: -60, y: 40 }, between(random, 0, FULL), between(random, 150, 230));
    const size = between(random, 9, 18);
    const outline = blob(random, at, size, 0.25, 7);
    fill(context, hsl(20, 30, 4, 0.45), () => {
      traceBlob(
        context,
        outline.map((point) => ({ x: point.x + 4, y: point.y + 5 })),
        0,
      );
    });
    fill(
      context,
      glow(context, { x: at.x - size * 0.3, y: at.y - size * 0.3 }, 0, size * 1.4, [
        toneColor(EARTH, 22),
        toneColor(EARTH, 8),
      ]),
      () => {
        traceBlob(context, outline, 0);
      },
    );
  }
}

/**
 * The bottle cap, from above: the place where Seven lands. A teal top with a cream ring, a rim of crimps around it,
 * and the mark of the first workshop on it (a light ring of dashes and a dot).
 */
function paintCap(context: CanvasRenderingContext2D): void {
  const { radius } = CAP;
  const center = { x: CAP.x, y: CAP.y };
  // Its shade on the floor, at its bottom right.
  context.filter = "blur(5px)";
  fill(context, hsl(20, 30, 3, 0.6), () => {
    traceOval(context, { x: center.x + 7, y: center.y + 9 }, radius * 1.08, radius * 1.08, 0, 0);
  });
  context.filter = "none";
  // The crimps of the rim: 21 small folds around it.
  const crimps = 21;
  const rim = Array.from({ length: crimps * 2 }, (_, index) =>
    away(center, (FULL * index) / (crimps * 2), index % 2 === 0 ? radius * 1.08 : radius * 0.98),
  );
  fill(
    context,
    glow(context, { x: center.x - radius * 0.4, y: center.y - radius * 0.4 }, 0, radius * 1.8, [
      hsl(200, 8, 82),
      hsl(205, 10, 52),
      hsl(210, 12, 28),
    ]),
    () => {
      traceBlob(context, rim, 0);
    },
  );
  // The painted top.
  fill(
    context,
    glow(context, { x: center.x - radius * 0.3, y: center.y - radius * 0.3 }, 0, radius * 1.2, [
      hsl(176, 62, 46),
      hsl(178, 70, 30),
    ]),
    () => {
      traceOval(context, center, radius * 0.86, radius * 0.86, 0, 0);
    },
  );
  stroke(context, hsl(44, 60, 86, 0.9), 4, () => {
    traceOval(context, center, radius * 0.72, radius * 0.72, 0, 0);
  });
  // The mark: twelve dashes and a dot.
  for (let dash = 0; dash < 12; dash++) {
    const from = (dash / 12) * FULL;
    stroke(context, hsl(44, 70, 92, 0.95), 4, () => {
      context.arc(center.x, center.y, radius * 0.5, from, from + Math.PI * 0.11);
    });
  }
  fill(context, hsl(44, 70, 92, 0.95), () => {
    traceOval(context, center, 6, 6, 0, 0);
  });
  // A glint on the metal at its top left.
  stroke(context, hsl(0, 0, 100, 0.5), 3, () => {
    context.arc(center.x, center.y, radius * 0.95, 1.1 * Math.PI, 1.4 * Math.PI);
  });
}

/** Pins on the floor: long silver lines with round heads, as the stakes of her tools. */
function paintPins(context: CanvasRenderingContext2D): void {
  const pins = [
    { from: { x: -150, y: -10 }, to: { x: -78, y: 24 }, head: hsl(352, 70, 52) },
    { from: { x: -140, y: 4 }, to: { x: -62, y: 6 }, head: hsl(48, 80, 56) },
  ];
  for (const pin of pins) {
    stroke(context, hsl(20, 30, 3, 0.5), 3, () => {
      traceLine(context, [pin.from, pin.to], 4);
    });
    stroke(context, hsl(210, 10, 78), 2, () => {
      traceLine(context, [pin.from, pin.to], 0);
    });
    fill(
      context,
      glow(context, { x: pin.from.x - 2, y: pin.from.y - 2 }, 0, 9, [hsl(0, 0, 100), pin.head]),
      () => {
        traceOval(context, pin.from, 6, 6, 0, 0);
      },
    );
  }
}

/** A thimble from above: a grey circle with small pits. */
function paintThimble(context: CanvasRenderingContext2D, center: Point): void {
  context.filter = "blur(3px)";
  fill(context, hsl(20, 30, 3, 0.5), () => {
    traceOval(context, { x: center.x + 5, y: center.y + 6 }, 20, 20, 0, 0);
  });
  context.filter = "none";
  fill(
    context,
    glow(context, { x: center.x - 6, y: center.y - 6 }, 0, 26, [hsl(40, 10, 88), hsl(35, 8, 48)]),
    () => {
      traceOval(context, center, 18, 18, 0, 0);
    },
  );
  fill(context, hsl(30, 8, 30, 0.55), () => {
    for (let ring = 1; ring <= 2; ring++) {
      for (let pit = 0; pit < 6 * ring; pit++) {
        traceOval(context, away(center, (FULL * pit) / (6 * ring), ring * 6), 1.3, 1.3, 0, 0);
      }
    }
  });
}

/** The lantern: a clear glass bead with a glowworm in it, which glows green-yellow. */
function paintLantern(context: CanvasRenderingContext2D): void {
  const center = { x: LANTERN.x, y: LANTERN.y };
  const { radius } = LANTERN;
  fill(context, hsl(20, 30, 3, 0.45), () => {
    traceOval(context, { x: center.x + 5, y: center.y + 6 }, radius, radius, 0, 0);
  });
  fill(
    context,
    glow(context, center, 0, radius, [
      hsl(70, 90, 80),
      hsl(80, 70, 50, 0.7),
      hsl(190, 30, 60, 0.35),
    ]),
    () => {
      traceOval(context, center, radius, radius, 0, 0);
    },
  );
  // The glowworm in it: a small curved body.
  stroke(context, hsl(64, 100, 88), 3, () => {
    context.arc(center.x, center.y + 2, 4.5, 1.1 * Math.PI, 2 * Math.PI);
  });
  stroke(context, hsl(0, 0, 100, 0.7), 2, () => {
    context.arc(center.x, center.y, radius * 0.78, 1.15 * Math.PI, 1.45 * Math.PI);
  });
}

/**
 * The sign of the workshop: a round board on a stake, as the sign of the first workshop, with a gear and a wrench and
 * no words. From above, the board leans a little: it is a flat oval, and its stake throws a shade.
 */
function paintSign(context: CanvasRenderingContext2D, center: Point): void {
  stroke(context, hsl(20, 30, 3, 0.45), 4, () => {
    traceLine(context, [center, { x: center.x + 18, y: center.y + 24 }], 0);
  });
  context.filter = "blur(3px)";
  fill(context, hsl(20, 30, 3, 0.5), () => {
    traceOval(context, { x: center.x + 8, y: center.y + 10 }, 28, 22, 0, 0);
  });
  context.filter = "none";
  fill(
    context,
    glow(context, { x: center.x - 8, y: center.y - 8 }, 0, 34, [hsl(34, 50, 52), hsl(28, 46, 30)]),
    () => {
      traceOval(context, center, 26, 21, 0, 0);
    },
  );
  stroke(context, hsl(26, 40, 18), 2.5, () => {
    traceOval(context, center, 26, 21, 0, 0);
  });
  // The gear: a ring with teeth.
  const gear = { x: center.x - 7, y: center.y };
  const teeth = Array.from({ length: 16 }, (_, index) =>
    away(gear, (FULL * index) / 16, index % 2 === 0 ? 11 : 8.5),
  );
  fill(context, hsl(40, 30, 84), () => {
    traceLine(context, teeth, 0, true);
  });
  fill(context, hsl(28, 46, 34), () => {
    traceOval(context, gear, 4, 4, 0, 0);
  });
  // The wrench across it.
  stroke(context, hsl(210, 10, 80), 3.5, () => {
    traceLine(
      context,
      [
        { x: center.x - 2, y: center.y + 9 },
        { x: center.x + 13, y: center.y - 8 },
      ],
      0,
    );
  });
  stroke(context, hsl(210, 10, 80), 3, () => {
    context.arc(center.x + 14, center.y - 9, 4, 0.6 * Math.PI, 2.2 * Math.PI);
  });
}
