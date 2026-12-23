import type { SeedheadLook } from "../content/seedheads.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  paintBracts,
  paintClock,
  paintFluff,
  paintPaleShine,
  paintParachute,
  paintToothedLeaf,
  paintTube,
} from "./dandelion-head-painter.ts";
import {
  fill,
  FULL,
  glow,
  stroke,
  traceBlade,
  traceBlob,
  traceLine,
  traceOval,
} from "./paint-canvas.ts";
import { away, between, blade, blob, fan, heartLeaf, hsl, leafVeins } from "./paint-shapes.ts";
import { seedSpiral } from "./sunflower-shapes.ts";

/**
 * The painted pictures of the ripe sunflower heads, from above, side by side on one sheet (`seedheads-view.ts`): two crowns
 * of petals and green bracts (some petals are dry), the disc in three steps (empty cells, half full, ripe), the thick
 * stalk along +x, a leaf, a soft shadow, a striped seed, a bit of a husk, and the soft warm light of a ripe head. No
 * outlines: soft volume. The light comes from the top left.
 */

type Context = CanvasRenderingContext2D;

export const SEEDHEAD_FRAMES = {
  crown: 0,
  crownDry: 1,
  /** The disc in three steps: empty, half full, ripe. */
  disc: 2,
  stalk: 5,
  leaf: 6,
  shadow: 7,
  seed: 8,
  husk: 9,
  shine: 10,
} as const;
export const SEEDHEAD_FRAME_COUNT = 11;
/** The number of the steps of the disc. */
export const DISC_STEPS = 3;
/** Half the side of a picture, in field units. */
export const SEEDHEAD_HALF = 100;
const SIDE = SEEDHEAD_HALF * 2;
/** The radius of the disc in its picture. */
const DISC = 49;
const MIDDLE = { x: 0, y: 0 };

/** The petals of a ripe head hang tired: their gold is an ochre, some are brown, and some fell off. */
function paintCrown(context: Context, seed: number, dry: number): void {
  const random = cosmeticRandom(seed);
  // The green bracts under the petals: long and pointed.
  const bracts = fan(random, 17, 0.5).map((angle) =>
    blade(
      away(MIDDLE, angle, DISC * 0.7),
      angle,
      between(random, 28, 40),
      8,
      17,
      between(random, -5, 5),
    ),
  );
  fill(context, glow(context, MIDDLE, 0, 80, [hsl(84, 30, 13), hsl(76, 32, 27)]), () => {
    for (const one of bracts) traceBlade(context, one, 0);
  });
  for (const [count, long, light] of [
    [18, 48, 0],
    [17, 42, 6],
  ] as const) {
    for (const angle of fan(random, count, 0.7)) {
      const chance = random();
      // A gap: this petal fell off.
      if (chance < 0.08 + dry * 0.12) continue;
      const brown = chance > 0.85 - dry * 0.3;
      const length = long * between(random, 0.8, 1.08) * (brown ? 0.78 : 1);
      const base = away(MIDDLE, angle, DISC * 0.86);
      const bend = between(random, -9, 9) * (brown ? 1.7 : 1);
      const petal = blade(base, angle, length, 7, brown ? 12 : 19, bend);
      // The petals at the top left are in the light, the others in the shade.
      const lit = -4.5 * Math.sin(angle + Math.PI / 4) * 1.4;
      const colors = brown
        ? [hsl(24, 42, 15), hsl(28, 40, 25 + lit * 0.6), hsl(32, 36, 31 + lit * 0.6)]
        : [
            hsl(26, 66, 21),
            hsl(35, 66, 34 + light * 0.5 + lit),
            hsl(39, 62, 42 + light * 0.5 + lit),
          ];
      const reach = DISC * 0.86 + length;
      fill(context, "rgba(26, 14, 4, 0.22)", () => {
        const under = blade(
          { x: base.x + 2, y: base.y + 3 },
          angle,
          length,
          7,
          brown ? 11 : 16,
          bend,
        );
        traceBlade(context, under, 0);
      });
      fill(context, glow(context, MIDDLE, 0, reach, [...colors.slice(0, 1), ...colors]), () => {
        traceBlade(context, petal, 0);
      });
      stroke(context, hsl(26, 55, 16, 0.35), 1.1, () => {
        traceLine(context, [base, away(base, angle, length * 0.72)], 0);
      });
    }
  }
  // The fleshy green rim that holds the disc.
  fill(context, glow(context, MIDDLE, 0, DISC * 1.16, ["#4a4a20", "#57572a", "#3b3a1b"]), () => {
    const rim = blob(random, MIDDLE, DISC * 1.12, 0.06, 24);
    traceBlob(context, rim, 0);
  });
}

/** The disc: a heavy low dome. `ripe` goes from 0 (pale empty cells) to 1 (full of dark striped seeds). */
function paintDisc(context: Context, ripe: number): void {
  const random = cosmeticRandom(5021);
  const edge = blob(random, MIDDLE, DISC, 0.05, 26);
  fill(
    context,
    glow(context, MIDDLE, 0, DISC, [hsl(38, 26, 30), hsl(34, 28, 24), hsl(30, 32, 15)]),
    () => {
      traceBlob(context, edge, 0);
    },
  );
  const cells = seedSpiral(MIDDLE, DISC * 0.94, 168, 0.4);
  for (const { center, angle, part } of cells) {
    // The seeds get ripe from the edge to the middle.
    const own = between(random, -0.14, 0.14);
    const grown = Math.min(Math.max((ripe * 1.5 - (1 - part) * 0.5 + own) * 1.25, 0), 1);
    const long = 3.5 + 1.5 * part;
    const wide = 2.2 + 0.9 * part;
    // The dry cell: pale, with a dark hollow.
    fill(context, hsl(37, 38, 40 + own * 40 + 18 * (1 - ripe)), () => {
      traceOval(context, center, long * 1.02, wide * 1.16, angle, 0);
    });
    fill(context, hsl(28, 42, 20 + own * 20), () => {
      traceOval(context, center, long * 0.66, wide * 0.74, angle, 0);
    });
    if (grown < 0.35) continue;
    // The seed: nearly black, with two cream stripes.
    const size = 0.62 + 0.42 * grown;
    fill(context, hsl(24, 38, 8 + 4 * random()), () => {
      traceOval(context, center, long * size, wide * size, angle, 0);
    });
    const side = { x: -Math.sin(angle) * wide * 0.42, y: Math.cos(angle) * wide * 0.42 };
    stroke(context, hsl(38, 52, 66, 0.8 * grown), 0.6, () => {
      for (const sign of [-1, 1]) {
        const at = { x: center.x + side.x * sign, y: center.y + side.y * sign };
        traceLine(
          context,
          [away(at, angle, -long * 0.5 * size), away(at, angle, long * 0.6 * size)],
          0,
        );
      }
    });
  }
  // The dome: the light at the top left, the shade at the bottom right, and a dark rim.
  const sun = { x: -DISC * 0.38, y: -DISC * 0.4 };
  const dome = ["rgba(255, 214, 150, 0.26)", "rgba(200, 140, 80, 0.05)", "rgba(20, 10, 2, 0.5)"];
  fill(context, glow(context, sun, 0, DISC * 1.5, dome), () => {
    traceBlob(context, edge, 0);
  });
}

/** The thick bent stalk along +x: it is hairy and has ridges. The head hides its right end. */
function paintStalk(context: Context): void {
  const half = SEEDHEAD_HALF;
  const body = context.createLinearGradient(0, -15, 0, 15);
  body.addColorStop(0, hsl(76, 34, 37));
  body.addColorStop(0.45, hsl(80, 36, 26));
  body.addColorStop(1, hsl(88, 38, 12));
  fill(context, body, () => {
    context.moveTo(-half, -15);
    context.quadraticCurveTo(0, -9, half, -13);
    context.lineTo(half, 13);
    context.quadraticCurveTo(0, 9, -half, 15);
    context.closePath();
  });
  stroke(context, "rgba(200, 206, 140, 0.22)", 1.6, () => {
    context.moveTo(-half, -7);
    context.quadraticCurveTo(0, -4, half, -6);
  });
  stroke(context, "rgba(14, 26, 8, 0.3)", 1.8, () => {
    context.moveTo(-half, 4);
    context.quadraticCurveTo(0, 2.5, half, 4);
  });
}

/** A heart-shaped leaf along +x that begins to dry at its edge. */
function paintLeaf(context: Context): void {
  const random = cosmeticRandom(811);
  const base = { x: -86, y: 0 };
  const outline = heartLeaf(random, base, 0, 168, 122, 14, 40);
  fill(
    context,
    glow(context, { x: -30, y: -12 }, 0, 120, [hsl(84, 36, 31), hsl(80, 36, 23), hsl(58, 34, 22)]),
    () => {
      traceLine(context, outline, 0, true);
    },
  );
  const veins = leafVeins(base, 0, 168, 122, 14, 5);
  fill(context, "rgba(14, 26, 8, 0.26)", () => {
    traceLine(context, [...outline.slice(20), ...veins.middle], 0, true);
  });
  stroke(context, hsl(68, 34, 46, 0.6), 3, () => {
    traceLine(context, veins.middle, 0);
  });
  stroke(context, hsl(68, 34, 46, 0.38), 1.7, () => {
    for (const vein of veins.sides) traceLine(context, vein, 0);
  });
}

/** One striped seed along +x, large: a drop with a point, dark, with cream stripes. */
function paintSeed(context: Context): void {
  const trace = () => {
    context.moveTo(86, 0);
    context.bezierCurveTo(50, -30, -20, -46, -64, -30);
    context.bezierCurveTo(-90, -18, -90, 18, -64, 30);
    context.bezierCurveTo(-20, 46, 50, 30, 86, 0);
    context.closePath();
  };
  fill(context, hsl(26, 24, 11), trace);
  context.save();
  context.beginPath();
  trace();
  context.clip();
  stroke(context, hsl(38, 66, 78), 7, () => {
    for (const side of [-1, 0, 1]) {
      context.moveTo(-84, side * 17);
      context.quadraticCurveTo(-10, side * 27, 82, side * 3);
    }
  });
  // A cream rim: the seed reads on dark ground too.
  stroke(context, hsl(36, 62, 70), 8, trace);
  const shade = context.createLinearGradient(0, -40, 0, 42);
  shade.addColorStop(0, "rgba(255, 246, 220, 0.3)");
  shade.addColorStop(0.4, "rgba(255, 246, 220, 0)");
  shade.addColorStop(1, "rgba(20, 8, 0, 0.42)");
  fill(context, shade, trace);
  context.restore();
}

function paintHusk(context: Context): void {
  fill(context, glow(context, { x: -14, y: -14 }, 0, 80, ["#e6d3a6", "#b79d6c", "#7d6540"]), () => {
    context.moveTo(-70, 10);
    context.quadraticCurveTo(-10, -58, 72, -12);
    context.quadraticCurveTo(0, -8, -30, 40);
    context.closePath();
  });
}

/** The soft warm light of a ripe sunflower. */
function paintShine(context: Context): void {
  const colors = [0.6, 0.6, 0.5, 0.3, 0.12, 0.03, 0].map(
    (part) => `rgba(255, 186, 88, ${String(part)})`,
  );
  fill(context, glow(context, MIDDLE, 0, 98, colors), () => {
    context.arc(0, 0, 98, 0, FULL);
  });
}

/** The painters of the pictures of one kind of heads. All kinds share the shadow. */
type HeadPictures = {
  /** What is around the disc: `dry` is 1 for the second picture of it. */
  crown: (context: Context, dry: 0 | 1) => void;
  /** The disc: `ripe` goes from 0 (empty) to 1. */
  disc: (context: Context, ripe: number) => void;
} & Record<"stalk" | "leaf" | "seed" | "husk" | "shine", (context: Context) => void>;

const PICTURES: Record<SeedheadLook, HeadPictures> = {
  sunflower: {
    crown: (context, dry) => {
      paintCrown(context, dry === 1 ? 58 : 31, dry);
    },
    disc: paintDisc,
    stalk: paintStalk,
    leaf: paintLeaf,
    seed: paintSeed,
    husk: paintHusk,
    shine: paintShine,
  },
  dandelion: {
    crown: (context, dry) => {
      paintBracts(context, 17 + dry);
    },
    disc: paintClock,
    stalk: (context) => {
      paintTube(context, SEEDHEAD_HALF);
    },
    leaf: paintToothedLeaf,
    seed: paintParachute,
    husk: paintFluff,
    shine: paintPaleShine,
  },
};

/** Paints all pictures of one kind of heads side by side. */
export function paintSeedheads(look: SeedheadLook): HTMLCanvasElement {
  const pictures = PICTURES[look];
  return canvasOf(SIDE * SEEDHEAD_FRAME_COUNT, SIDE, 1.7, (context) => {
    const at = (frame: number, paint: () => void) => {
      context.save();
      context.translate((frame + 0.5 - SEEDHEAD_FRAME_COUNT / 2) * SIDE, 0);
      context.beginPath();
      context.rect(-SEEDHEAD_HALF, -SEEDHEAD_HALF, SIDE, SIDE);
      context.clip();
      paint();
      context.restore();
    };
    at(SEEDHEAD_FRAMES.crown, () => {
      pictures.crown(context, 0);
    });
    at(SEEDHEAD_FRAMES.crownDry, () => {
      pictures.crown(context, 1);
    });
    for (let step = 0; step < DISC_STEPS; step++) {
      at(SEEDHEAD_FRAMES.disc + step, () => {
        pictures.disc(context, step / (DISC_STEPS - 1));
      });
    }
    at(SEEDHEAD_FRAMES.stalk, () => {
      pictures.stalk(context);
    });
    at(SEEDHEAD_FRAMES.leaf, () => {
      pictures.leaf(context);
    });
    at(SEEDHEAD_FRAMES.shadow, () => {
      const colors = ["rgba(12, 8, 2, 0.6)", "rgba(12, 8, 2, 0.5)", "rgba(12, 8, 2, 0)"];
      fill(context, glow(context, MIDDLE, 0, 96, colors), () => {
        traceOval(context, MIDDLE, 96, 96, 0, 0);
      });
    });
    at(SEEDHEAD_FRAMES.seed, () => {
      pictures.seed(context);
    });
    at(SEEDHEAD_FRAMES.husk, () => {
      pictures.husk(context);
    });
    at(SEEDHEAD_FRAMES.shine, () => {
      pictures.shine(context);
    });
  });
}
