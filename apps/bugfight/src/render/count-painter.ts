import {
  COUNT_ARM,
  COUNT_BACK,
  COUNT_EAR,
  COUNT_FACE,
  COUNT_HAND,
  COUNT_WRAP,
  COUNTBAT_WING,
  COUNTMOTH_WING,
  countPicture,
  type CountFrame,
  type CountLining,
} from "../models/count-wings.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, glow, stroke, traceBlob, traceOval } from "./paint-canvas.ts";
import { between, hsl, type Point } from "./paint-shapes.ts";

// The painted parts of the Count (`models/count.ts`), as a real horseshoe bat dressed as an old nobleman: wings of thin skin
// over long fingers, dusky on their back and wine red inside, the closed cape with its high collar, grey brown fur with a
// silver ruff, big ears with ribs, and a face with the horseshoe on its nose. The edges are soft: no outline, no hard cut.
// The light comes from the top left. Each part is painted in its own frame (`models/count-wings.ts`).

/** Pixels for one unit of the figure. The figure is 4 times as large in the field. */
const SCALE = 4.8;
const FACE_SCALE = 7;

type Side = 1 | -1;

const p = (x: number, y: number): Point => ({ x, y });

/** The colors of the skin of a wing: its ground, its light, its shade, its bones, and the glow at its edge. */
type Skin = {
  ground: string;
  light: string;
  shade: string;
  bone: string;
  boneLit: string;
  rim: string;
};

const SKINS: Record<CountLining, Skin> = {
  back: {
    ground: hsl(338, 22, 33),
    light: hsl(344, 26, 47),
    shade: hsl(318, 26, 15),
    bone: hsl(20, 20, 36),
    boneLit: hsl(30, 26, 62),
    rim: hsl(350, 55, 42),
  },
  cape: {
    ground: hsl(346, 64, 20),
    light: hsl(350, 62, 33),
    shade: hsl(336, 60, 8),
    bone: hsl(342, 46, 15),
    boneLit: hsl(6, 52, 55),
    rim: hsl(8, 58, 48),
  },
};

/** Paints in the frame of a part: `x` out from the body, `y` up to the back. The left side is the mirror picture. */
function inFrame(
  frame: CountFrame,
  side: Side,
  scale: number,
  paint: (context: CanvasRenderingContext2D) => void,
): HTMLCanvasElement {
  const { width, height, x, y } = countPicture(frame);
  return canvasOf(width, height, scale, (context) => {
    context.scale(side, -1);
    context.translate(-x, -y);
    paint(context);
  });
}

/** Paints only inside of a shape. */
function clipped(context: CanvasRenderingContext2D, shape: () => void, paint: () => void): void {
  context.save();
  context.beginPath();
  shape();
  context.clip();
  paint();
  context.restore();
}

/** Softens the edge of a shape: it takes away a little of the color along the outline, more at the outside. */
function softEdge(context: CanvasRenderingContext2D, outline: readonly Point[], wide = 1): void {
  context.save();
  context.globalCompositeOperation = "destination-out";
  for (const [width, alpha] of [
    [3, 0.2],
    [1.7, 0.3],
    [0.8, 0.45],
  ] as const) {
    stroke(context, `rgba(0, 0, 0, ${String(alpha)})`, width * wide, () => {
      traceBlob(context, [...outline], 0);
    });
  }
  context.restore();
}

/** A curve through its control point. */
type Bone = { from: Point; over: Point; to: Point };

const bone = (from: Point, over: Point, to: Point): Bone => ({ from, over, to });

function traceBone(context: CanvasRenderingContext2D, { from, over, to }: Bone): void {
  context.moveTo(from.x, from.y);
  context.quadraticCurveTo(over.x, over.y, to.x, to.y);
}

/** One part of a wing: its outline, its bones, the fan from which its folds run, and its tears in phase 3. */
type WingPlan = {
  frame: CountFrame;
  outline: readonly Point[];
  /** The edge at the back, between the fingers: it hangs as the hem of a cape. */
  hem: readonly Point[];
  bones: readonly Bone[];
  fan: Point;
  seed: number;
  tears: readonly { at: Point; radius: number }[];
};

const ARM: WingPlan = {
  frame: COUNT_ARM,
  outline: [
    p(-5, -5),
    p(6, -10),
    p(26, -14.5),
    p(46, -14),
    p(56, -12),
    p(60, -4),
    p(60.5, 12),
    p(59.5, 27),
    p(56.5, 38),
    p(51, 35),
    p(42, 28),
    p(31, 28),
    p(21, 34),
    p(13, 44),
    p(5, 47),
    p(-5, 40),
    p(-7, 22),
  ],
  hem: [p(56.5, 37), p(49, 32), p(40, 27.6), p(31, 28.4), p(21, 34.6), p(12, 44), p(5, 46)],
  bones: [
    bone(p(-2, 0), p(8, 2), p(18, 6)),
    bone(p(18, 6), p(36, -4), p(53, -9)),
    bone(p(53, -9), p(59, 10), p(56.5, 35)),
    bone(p(-3, 8), p(-2, 26), p(5, 43)),
  ],
  fan: p(18, 6),
  seed: 8101,
  tears: [
    { at: p(41, 27), radius: 6.5 },
    { at: p(24, 33), radius: 5 },
    { at: p(33, 12), radius: 3 },
  ],
};

const HAND: WingPlan = {
  frame: COUNT_HAND,
  outline: [
    p(-4, -4),
    p(8, -8.5),
    p(26, -10),
    p(44, -6),
    p(57, 3),
    p(64, 14),
    p(61, 18),
    p(53, 20),
    p(48, 28),
    p(45, 39),
    p(40, 38),
    p(29, 34),
    p(17, 37),
    p(5, 48),
    p(1, 42),
    p(2, 22),
    p(-3, 8),
  ],
  hem: [
    p(63, 15),
    p(54, 19),
    p(48.6, 27),
    p(45, 38),
    p(39, 36.6),
    p(29, 33.6),
    p(17, 37),
    p(5, 46.6),
  ],
  bones: [
    bone(p(0, 0), p(34, -15), p(63, 14)),
    bone(p(0, 0), p(30, 4), p(45, 37)),
    bone(p(0, 0), p(8, 20), p(4.5, 45)),
  ],
  fan: p(0, 0),
  seed: 8117,
  tears: [
    { at: p(53, 20), radius: 5 },
    { at: p(29, 34), radius: 7 },
    { at: p(24, 14), radius: 2.6 },
    { at: p(43, 8), radius: 2.2 },
  ],
};

/** The folds of the skin: soft light and dark strokes that run out of the fan and bend to the hem, as heavy silk. */
function paintFolds(
  context: CanvasRenderingContext2D,
  random: () => number,
  plan: WingPlan,
  skin: Skin,
): void {
  const { fan, hem } = plan;
  hem.forEach((end, index) => {
    const next = hem[index + 1];
    if (next === undefined) return;
    for (let fold = 0; fold < 4; fold++) {
      const part = (fold + 0.5 * random()) / 4;
      const to = p(end.x + (next.x - end.x) * part, end.y + (next.y - end.y) * part);
      const from = p(fan.x + (to.x - fan.x) * 0.16, fan.y + (to.y - fan.y) * 0.16);
      const over = p((from.x + to.x) / 2 + between(random, -3, 3), (from.y + to.y) / 2);
      const color = fold % 2 === 0 ? skin.shade : skin.light;
      context.globalAlpha = fold % 2 === 0 ? 0.24 : 0.2;
      stroke(context, color, between(random, 1.4, 3.4), () => {
        traceBone(context, bone(from, over, to));
      });
    }
  });
  context.globalAlpha = 1;
  // Fine blood vessels in the thin skin.
  context.globalAlpha = 0.2;
  stroke(context, skin.rim, 0.35, () => {
    for (let vein = 0; vein < 16; vein++) {
      let at = p(
        between(random, plan.frame.left + 8, plan.frame.right - 12),
        between(random, -4, plan.frame.high - 16),
      );
      context.moveTo(at.x, at.y);
      for (let part = 0; part < 4; part++) {
        at = p(at.x + between(random, -4, 5), at.y + between(random, 0, 5));
        context.lineTo(at.x, at.y);
      }
    }
  });
  context.globalAlpha = 1;
}

/** Bites and holes in the old skin, with a frayed dark rim. */
function tear(context: CanvasRenderingContext2D, random: () => number, plan: WingPlan): void {
  for (const { at, radius } of plan.tears) {
    const corners = Array.from({ length: 9 }, (_, index) => {
      const around = (2 * Math.PI * index) / 9;
      const far = radius * between(random, 0.5, 1.25);
      return p(at.x + Math.cos(around) * far * 0.8, at.y + Math.sin(around) * far);
    });
    // The rim lies only on the skin, not in the air.
    context.save();
    context.globalCompositeOperation = "source-atop";
    stroke(context, hsl(330, 40, 8, 0.6), 1.5, () => {
      traceBlob(context, corners, 0);
    });
    context.globalCompositeOperation = "destination-out";
    fill(context, "#000000", () => {
      traceBlob(context, corners, 0);
    });
    context.restore();
  }
}

/** A part of a wing: "arm" or "hand", its back or the wine red inside, on the right side (1) or the left side (-1). */
export function paintCountWing(
  part: "arm" | "hand",
  lining: CountLining,
  torn: boolean,
  side: Side,
): HTMLCanvasElement {
  const plan = part === "arm" ? ARM : HAND;
  const skin = SKINS[lining];
  const { frame, outline } = plan;
  return inFrame(frame, side, SCALE, (context) => {
    const random = cosmeticRandom(plan.seed);
    const shape = () => {
      traceBlob(context, [...outline], 0);
    };
    fill(context, skin.ground, shape);
    clipped(context, shape, () => {
      // The skin is thick and dark at the bones, and thin and lighter in the middle between them.
      const middle = p((frame.left + frame.right) * 0.55, frame.high * 0.42);
      fill(
        context,
        glow(context, middle, 0, frame.right * 0.75, [skin.light, skin.ground, skin.shade]),
        shape,
      );
      paintFolds(context, random, plan, skin);
      // The hem: a warm rim, as the light comes through the skin there.
      context.globalAlpha = 0.5;
      stroke(context, skin.rim, 2.6, () => {
        plan.hem.forEach((point, index) => {
          if (index === 0) context.moveTo(point.x, point.y);
          else context.lineTo(point.x, point.y);
        });
      });
      context.globalAlpha = 1;
      // The shade under each bone, then the bone, then its light on the top left.
      for (const each of plan.bones) {
        const sunk = bone(
          p(each.from.x + 0.8, each.from.y - 1.1),
          p(each.over.x + 0.8, each.over.y - 1.1),
          p(each.to.x + 0.5, each.to.y - 0.6),
        );
        context.globalAlpha = 0.45;
        stroke(context, skin.shade, 3.4, () => {
          traceBone(context, sunk);
        });
        context.globalAlpha = 1;
        stroke(context, skin.bone, 2, () => {
          traceBone(context, each);
        });
        context.globalAlpha = 0.75;
        stroke(context, skin.boneLit, 0.8, () => {
          traceBone(
            context,
            bone(
              p(each.from.x - 0.3, each.from.y + 0.5),
              p(each.over.x - 0.3, each.over.y + 0.5),
              p(each.to.x - 0.1, each.to.y + 0.2),
            ),
          );
        });
        context.globalAlpha = 1;
        // A knuckle at its start.
        fill(context, skin.boneLit, () => {
          traceOval(context, each.from, 1.5, 1.4, 0, 0);
        });
      }
    });
    // The small claw of the thumb at the wrist.
    if (part === "hand") {
      stroke(context, hsl(34, 30, 72), 1.2, () => {
        traceBone(context, bone(p(1, -5), p(3, -10), p(7, -11.4)));
      });
    }
    if (torn) tear(context, random, plan);
    softEdge(context, outline);
  });
}

const WRAP_OUTLINE: readonly Point[] = [
  p(-9, -17),
  p(-3, -20),
  p(7, -20),
  p(14, -24),
  p(21, -30),
  p(24, -27),
  p(23, -16),
  p(26.5, -2),
  p(26, 14),
  p(21, 28),
  p(12, 39),
  p(3, 46),
  p(-4, 44),
  p(-8, 30),
  p(-10, 8),
];

/**
 * One half of the closed cape: the folded wing lies over his body as a shroud. The collar stands up high beside his head, and
 * its wine red lining shows there and at the seam in the middle.
 */
export function paintCountWrap(side: Side): HTMLCanvasElement {
  const { back, cape } = SKINS;
  return inFrame(COUNT_WRAP, side, SCALE, (context) => {
    const random = cosmeticRandom(8131);
    const shape = () => {
      traceBlob(context, [...WRAP_OUTLINE], 0);
    };
    fill(context, back.ground, shape);
    clipped(context, shape, () => {
      // Round: light at the top left of the shroud, dark at its side.
      fill(
        context,
        glow(context, p(side > 0 ? 3 : 10, 14), 0, 34, [back.light, back.ground, back.shade]),
        shape,
      );
      // The folded fingers run down to the point of the cape.
      for (const [x, lean] of [
        [3, 1],
        [10, 3],
        [17, 5],
        [22.5, 4],
      ] as const) {
        context.globalAlpha = 0.5;
        stroke(context, back.shade, 3.2, () => {
          traceBone(context, bone(p(x + 1, -14), p(x + lean + 1.4, 14), p(x * 0.3 + 1, 44)));
        });
        context.globalAlpha = 0.9;
        stroke(context, back.bone, 1.5, () => {
          traceBone(context, bone(p(x, -14), p(x + lean, 14), p(x * 0.3, 44)));
        });
        context.globalAlpha = 0.55;
        stroke(context, back.boneLit, 0.6, () => {
          traceBone(context, bone(p(x - 0.5, -14), p(x + lean - 0.5, 14), p(x * 0.3 - 0.4, 44)));
        });
      }
      context.globalAlpha = 0.16;
      for (let dab = 0; dab < 60; dab++) {
        const x = between(random, -8, 24);
        const y = between(random, -12, 38);
        stroke(context, dab % 2 === 0 ? back.light : back.shade, between(random, 0.6, 1.8), () => {
          context.moveTo(x, y);
          context.lineTo(x * 0.8, y + between(random, 5, 11));
        });
      }
      context.globalAlpha = 1;
      // The lining turns out at the seam.
      stroke(context, cape.ground, 4.4, () => {
        traceBone(context, bone(p(-8, -16), p(-10, 12), p(-4, 44)));
      });
      stroke(context, cape.light, 1.2, () => {
        traceBone(context, bone(p(-6.4, -14), p(-8, 12), p(-2.6, 42)));
      });
      // The collar: wine red, with a dark fold where it bends.
      const collar = () => {
        traceBlob(
          context,
          [
            p(-9, -17),
            p(7, -20),
            p(14, -24),
            p(21, -30),
            p(25, -28),
            p(23, -17),
            p(13, -10),
            p(0, -11),
          ],
          0,
        );
      };
      fill(
        context,
        glow(context, p(12, -20), 0, 17, [cape.light, cape.ground, cape.shade]),
        collar,
      );
      stroke(context, cape.shade, 1.6, () => {
        traceBone(context, bone(p(-8, -11), p(12, -7), p(24, -16)));
      });
    });
    softEdge(context, WRAP_OUTLINE);
  });
}

/** Fur: short strokes that lie along `towards`, from dark to light, in the shape of an oval. */
function paintFur(
  context: CanvasRenderingContext2D,
  random: () => number,
  {
    middle,
    wide,
    high,
    count,
    colors,
    towards,
    long,
  }: {
    middle: Point;
    wide: number;
    high: number;
    count: number;
    colors: readonly string[];
    towards: (at: Point) => number;
    long: number;
  },
): void {
  colors.forEach((color) => {
    stroke(context, color, 0.75, () => {
      for (let hair = 0; hair < count; hair++) {
        const around = random() * 2 * Math.PI;
        const far = Math.sqrt(random());
        const at = p(
          middle.x + Math.cos(around) * far * wide,
          middle.y + Math.sin(around) * far * high,
        );
        const angle = towards(at) + between(random, -0.35, 0.35);
        const length = long * between(random, 0.6, 1.2);
        context.moveTo(at.x, at.y);
        context.quadraticCurveTo(
          at.x + Math.cos(angle) * length * 0.6 + 0.4,
          at.y + Math.sin(angle) * length * 0.6,
          at.x + Math.cos(angle) * length,
          at.y + Math.sin(angle) * length,
        );
      }
    });
  });
}

/** His back: long grey brown fur, darker in the middle, and a silver ruff around his neck. */
export function paintCountBack(): HTMLCanvasElement {
  return inFrame(COUNT_BACK, 1, SCALE, (context) => {
    const random = cosmeticRandom(8147);
    const body = () => {
      traceOval(context, p(0, 4), 17, 22, 0, 0);
    };
    fill(
      context,
      glow(context, p(-5, 9), 0, 26, [hsl(26, 20, 44), hsl(20, 20, 30), hsl(330, 20, 16)]),
      body,
    );
    const down = (at: Point) => Math.atan2(at.y + 26, at.x * 1.1);
    paintFur(context, random, {
      ...{ middle: p(0, 4), wide: 17, high: 22, count: 190, towards: down, long: 5 },
      colors: [hsl(335, 22, 13, 0.6), hsl(22, 22, 34, 0.7), hsl(28, 22, 48, 0.55)],
    });
    paintFur(context, random, {
      ...{ middle: p(-5, 10), wide: 9, high: 13, count: 90, towards: down, long: 4 },
      colors: [hsl(32, 26, 62, 0.5)],
    });
    // The ruff: silver, in two rows. It lies as a round collar.
    const out = (at: Point) => Math.atan2(at.y + 17, at.x);
    fill(context, hsl(330, 20, 10, 0.5), () => {
      traceOval(context, p(0.6, -10), 18, 10.6, 0, 0);
    });
    paintFur(context, random, {
      ...{ middle: p(0, -10), wide: 15, high: 8, count: 240, towards: out, long: 7 },
      colors: [hsl(260, 6, 46), hsl(30, 8, 66), hsl(36, 14, 82, 0.9)],
    });
  });
}

/** A big ear: the back edge has a point, the inside is dusky pink with ribs. */
export function paintCountEar(side: Side): HTMLCanvasElement {
  const outline = [
    p(-6, -1),
    p(-9, 8),
    p(-7.6, 18),
    p(-1, 26),
    p(7, 30),
    p(9, 27),
    p(11, 17),
    p(9.6, 6),
    p(5, -2),
  ];
  return inFrame(COUNT_EAR, side, SCALE + 1, (context) => {
    const random = cosmeticRandom(8161);
    const shape = () => {
      traceBlob(context, outline, 0);
    };
    fill(context, hsl(18, 20, 34), shape);
    clipped(context, shape, () => {
      const inside = () => {
        traceBlob(
          context,
          [p(-3, 0), p(-6, 9), p(-4.4, 18), p(1.4, 24), p(6.4, 27), p(8, 17), p(7, 6), p(3, 0)],
          0,
        );
      };
      fill(
        context,
        glow(context, p(1, 8), 0, 20, [hsl(338, 40, 20), hsl(350, 34, 40), hsl(12, 32, 58)]),
        inside,
      );
      // The ribs across the ear.
      for (let rib = 0; rib < 7; rib++) {
        const y = 5 + rib * 2.9;
        context.globalAlpha = 0.4;
        stroke(context, hsl(340, 40, 16), 0.9, () => {
          traceBone(context, bone(p(-4.6 + rib * 0.6, y), p(2, y - 1.8), p(7, y + 1.4)));
        });
        context.globalAlpha = 0.5;
        stroke(context, hsl(14, 46, 70), 0.5, () => {
          traceBone(context, bone(p(-4.6 + rib * 0.6, y + 0.9), p(2, y - 0.9), p(7, y + 2.2)));
        });
      }
      context.globalAlpha = 1;
      // Light on the edge at the top left, and soft hair at the root.
      stroke(context, hsl(30, 26, 62, 0.8), 1.3, () => {
        traceBone(context, bone(p(-7.4, 6), p(-7.6, 19), p(6.6, 29)));
      });
      paintFur(context, random, {
        ...{ middle: p(0, 0), wide: 6, high: 4, count: 50, long: 5 },
        towards: () => Math.PI / 2,
        colors: [hsl(24, 20, 30, 0.8), hsl(30, 20, 56, 0.6)],
      });
    });
    softEdge(context, outline);
  });
}

/**
 * His face: silver temples and cheeks, a dark brow, the horseshoe on his nose with the lancet over it, and thin lips that he
 * pulls up at one side: he looks down on everyone. The figure adds his eyes, his lids, his fangs and his open mouth.
 */
export function paintCountFace(): HTMLCanvasElement {
  return inFrame(COUNT_FACE, 1, FACE_SCALE, (context) => {
    const random = cosmeticRandom(8179);
    const head = () => {
      traceBlob(
        context,
        [
          p(-13, 9),
          p(-6, 14),
          p(6, 14),
          p(13, 9),
          p(14.6, 0),
          p(11, -9),
          p(5.4, -15),
          p(-5.4, -15),
          p(-11, -9),
          p(-14.6, 0),
        ],
        0,
      );
    };
    fill(
      context,
      glow(context, p(-4, 5), 0, 20, [hsl(24, 20, 44), hsl(18, 20, 32), hsl(330, 20, 18)]),
      head,
    );
    const out = (at: Point) => Math.atan2(at.y + 2, at.x);
    paintFur(context, random, {
      ...{ middle: p(0, 1), wide: 13, high: 13, count: 200, towards: out, long: 3.6 },
      colors: [hsl(330, 22, 16, 0.5), hsl(24, 20, 38, 0.7), hsl(30, 20, 54, 0.5)],
    });
    // The silver temples and whiskers of an old man.
    for (const side of [-1, 1])
      paintFur(context, random, {
        ...{ middle: p(side * 11.4, -3), wide: 3, high: 8.4, count: 90, long: 5 },
        towards: (at) => Math.atan2(-6, at.x),
        colors: [hsl(280, 8, 40), hsl(20, 8, 60), hsl(36, 12, 78, 0.8)],
      });
    // The horseshoe: a thick round leaf of skin around his nostrils, open at its lower side.
    const shoe = () => {
      traceBlob(
        context,
        [
          p(-7, -4),
          p(-5.6, 1),
          p(0, 3),
          p(5.6, 1),
          p(7, -4),
          p(5.6, -8.6),
          p(0, -10),
          p(-5.6, -8.6),
        ],
        0,
      );
    };
    fill(context, hsl(330, 40, 10, 0.55), () => {
      traceOval(context, p(0.7, -5), 7.6, 7, 0, 0);
    });
    fill(
      context,
      glow(context, p(-2, -1), 0, 10, [hsl(350, 34, 66), hsl(345, 32, 48), hsl(335, 36, 28)]),
      shoe,
    );
    stroke(context, hsl(335, 40, 22, 0.8), 1.1, () => {
      context.moveTo(-3.6, -8);
      context.bezierCurveTo(-7, -1.4, 7, -1.4, 3.6, -8);
    });
    stroke(context, hsl(10, 50, 80, 0.6), 0.6, () => {
      context.moveTo(-5.6, -5);
      context.quadraticCurveTo(-4.6, 1, 0, 1.6);
    });
    for (const x of [-1.7, 1.7])
      fill(context, hsl(335, 50, 8), () => {
        traceOval(context, p(x, -4.6), 0.9, 1.3, x * 0.2, 0);
      });
    // The saddle between the nostrils and the lancet: a pointed leaf up to his brow.
    fill(
      context,
      glow(context, p(-1, 6), 0, 10, [hsl(354, 36, 68), hsl(345, 32, 46), hsl(338, 34, 30)]),
      () => {
        context.moveTo(-3, 0.6);
        context.quadraticCurveTo(-3.4, 6, 0, 12.6);
        context.quadraticCurveTo(3.4, 6, 3, 0.6);
        context.quadraticCurveTo(0, 2.2, -3, 0.6);
        context.closePath();
      },
    );
    stroke(context, hsl(335, 40, 24, 0.7), 0.8, () => {
      context.moveTo(0, 1.6);
      context.lineTo(0, 11);
      context.moveTo(-2.2, 4);
      context.quadraticCurveTo(0, 5.4, 2.2, 4);
      context.moveTo(-1.6, 7);
      context.quadraticCurveTo(0, 8.2, 1.6, 7);
    });
    // The lips: thin, one corner higher than the other.
    stroke(context, hsl(335, 50, 9, 0.9), 1, () => {
      context.moveTo(-6.4, -11.4);
      context.quadraticCurveTo(0, -14.4, 7.4, -10.2);
    });
    softEdge(
      context,
      [
        p(-13, 9),
        p(-6, 14),
        p(6, 14),
        p(13, 9),
        p(14.6, 0),
        p(11, -9),
        p(5.4, -15),
        p(-5.4, -15),
        p(-11, -9),
        p(-14.6, 0),
      ],
      0.6,
    );
  });
}

/** A wing of a small bat of the colony: one hand with three fingers. A pink edge shows in the dark that it hurts. */
export function paintCountBatWing(side: Side): HTMLCanvasElement {
  const outline = [
    p(-1, -3),
    p(8, -7),
    p(19, -6),
    p(27.6, 1),
    p(24, 5),
    p(21.6, 12),
    p(16, 9.4),
    p(11, 15),
    p(6, 9),
    p(0, 12),
  ];
  return inFrame(COUNTBAT_WING, side, 5, (context) => {
    const shape = () => {
      traceBlob(context, outline, 0);
    };
    fill(
      context,
      glow(context, p(10, 2), 0, 22, [hsl(336, 32, 42), hsl(330, 34, 30), hsl(322, 36, 18)]),
      shape,
    );
    stroke(context, hsl(338, 96, 64, 0.95), 1.9, shape);
    stroke(context, hsl(24, 26, 60, 0.8), 0.8, () => {
      traceBone(context, bone(p(0, 0), p(14, -8), p(26.6, 1.6)));
      traceBone(context, bone(p(8, -4), p(17, 0), p(21, 10.6)));
      traceBone(context, bone(p(8, -4), p(11, 4), p(11, 13.4)));
    });
    softEdge(context, outline, 0.5);
  });
}

/**
 * A wing of the herald moth: brown and grey with rust red fields, a pale double line and a jagged edge, as the real one. It
 * glows warm: it is a friend of the player.
 */
export function paintCountMothWing(side: Side): HTMLCanvasElement {
  const outline = [
    p(-1, -6),
    p(10, -10),
    p(20, -10),
    p(23, -7),
    p(21, -2),
    p(21.6, 3),
    p(18, 8),
    p(12, 9),
    p(10, 15),
    p(4, 18),
    p(-1, 12),
  ];
  return inFrame(COUNTMOTH_WING, side, 5.5, (context) => {
    const random = cosmeticRandom(8191);
    const shape = () => {
      traceBlob(context, outline, 0);
    };
    fill(
      context,
      glow(context, p(3, 0), 0, 25, [hsl(22, 62, 50), hsl(26, 36, 52), hsl(24, 28, 38)]),
      shape,
    );
    clipped(context, shape, () => {
      // The rust red fields at the root and in the middle.
      fill(context, hsl(14, 78, 50, 0.75), () => {
        traceOval(context, p(5, -3), 6, 3.6, -0.2, 0);
        traceOval(context, p(13, -3), 3, 2.2, 0.3, 0);
      });
      fill(context, hsl(28, 22, 60, 0.5), () => {
        traceOval(context, p(4, 11), 6, 5, 0.6, 0);
      });
      for (const [x, color] of [
        [9.4, hsl(36, 50, 86, 0.9)],
        [11, hsl(20, 40, 24, 0.7)],
        [16.6, hsl(36, 50, 84, 0.7)],
      ] as const)
        stroke(context, color, 0.8, () => {
          traceBone(context, bone(p(x + 2.4, -10), p(x, -2), p(x - 1, 8)));
        });
      for (let dab = 0; dab < 130; dab++)
        fill(context, dab % 2 === 0 ? hsl(34, 50, 84, 0.16) : hsl(16, 40, 20, 0.16), () => {
          traceOval(
            context,
            p(between(random, -1, 23), between(random, -10, 18)),
            between(random, 0.5, 1.2),
            0.35,
            between(random, -0.4, 0.4),
            0,
          );
        });
    });
    fill(context, hsl(36, 60, 92), () => {
      traceOval(context, p(7.4, -3.4), 0.7, 0.7, 0, 0);
    });
    softEdge(context, outline, 0.5);
  });
}
