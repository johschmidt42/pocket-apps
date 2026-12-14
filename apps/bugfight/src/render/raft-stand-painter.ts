import { cosmeticRandom } from "./cosmetic-random.ts";
import { branch } from "./forest-form-shapes.ts";
import { paintMossOnWood, paintWood } from "./forest-kit.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { at, outlineShade, within, type Context } from "./picnic-form-kit.ts";
import { paintMussel } from "./pond-form-kit.ts";
import { paintLilyPad, paintWaterPearl } from "./pond-plants.ts";

/**
 * The pictures of the raft of the workshops in chapter 4 (the kind "raft" of `mound-painter.ts`): sticks with their bark,
 * side by side, tied to two cross sticks with blades of grass. A piece of birch bark is the deck. The raft lies on lily
 * pads. Her workshop is the empty shell of a pond snail. All is seen from above, with the light from the top left.
 * Each painter has its origin at the middle of the raft (y down), in field units.
 */

const BARK: Tone = { hue: 26, saturation: 22, lightness: 30 };
const CROSS: Tone = { hue: 32, saturation: 20, lightness: 38 };
const BIRCH: Tone = { hue: 34, saturation: 12, lightness: 60 };
const GRASS: Tone = { hue: 88, saturation: 30, lightness: 36 };
const SHELL: Tone = { hue: 26, saturation: 30, lightness: 42 };
const STEEL: Tone = { hue: 212, saturation: 9, lightness: 56 };
const PAD: Tone = { hue: 146, saturation: 30, lightness: 27 };
const SHADE = (alpha: number) => hsl(200, 40, 3, alpha);
const ORIGIN: Point = { x: 0, y: 0 };

/** The raft is turned a little: nothing in the pond lies straight. */
const TURN = -0.07;
/** Half the width and half the height of the part of the raft where things can stand. */
const DECK = { wide: 166, high: 172 };
/** The sticks of the raft: how many, and how thick each is. */
const STICKS = { count: 9, thick: 43, apart: 38.5 };
/** The two cross sticks: their place along the raft. */
const CROSSES = [-133, 128];

/**
 * How far the edge of the raft is from its middle in the direction `angle`, as a part of `radius`: a turned rectangle.
 * The ends of the sticks stick out a little over it. `angle` is in the picture (y down).
 */
export function raftEdge(angle: number, radius: number): number {
  const turned = angle - TURN;
  const far = Math.min(
    DECK.wide / Math.max(Math.abs(Math.cos(turned)), 1e-6),
    DECK.high / Math.max(Math.abs(Math.sin(turned)), 1e-6),
  );
  return far / radius;
}

/** The sticks of the raft, from the top to the bottom. The picture of the top and the dark picture under it share them. */
function sticksOf() {
  const random = cosmeticRandom(9181);
  return Array.from({ length: STICKS.count }, (_, index) => {
    const y = (index - (STICKS.count - 1) / 2) * STICKS.apart;
    const [left, right] = [-between(random, 168, 197), between(random, 168, 197)];
    const points = Array.from({ length: 6 }, (__, step) => ({
      x: left + ((right - left) * step) / 5,
      y: y + between(random, -2.6, 2.6),
    }));
    return branch(random, points, STICKS.thick, STICKS.thick * between(random, 0.82, 1), 0.2);
  });
}

/** The lower side of the raft: the same sticks, dark and wet. It shows at the edges, under the top. */
export function paintRaftUnderside(context: Context): void {
  at(context, ORIGIN, TURN, () => {
    for (const { points } of sticksOf()) {
      stroke(context, hsl(28, 26, 9), STICKS.thick, () => {
        traceLine(context, points, 0);
      });
      stroke(context, hsl(60, 18, 17), STICKS.thick * 0.6, () => {
        traceLine(context, points, 0);
      });
    }
  });
}

/** The top of the raft: the sticks with their cut ends, the deck of birch bark, the cross sticks and their ties. */
export function paintRaft(context: Context, random: () => number): void {
  at(context, ORIGIN, TURN, () => {
    const sticks = sticksOf();
    // The gaps between the sticks are dark.
    fill(context, hsl(150, 30, 5), () => {
      context.rect(-160, -STICKS.apart * 4, 320, STICKS.apart * 8);
    });
    sticks.forEach((stick, index) => {
      const tone = {
        ...BARK,
        hue: BARK.hue + (index % 3) * 5,
        lightness: BARK.lightness + between(random, -4, 4),
      };
      paintWood(context, random, stick, tone, 7);
      if (index % 3 === 1) {
        paintMossOnWood(context, random, stick, [{ hue: 98, saturation: 28, lightness: 27 }], 2);
      }
      // The cut ends: pale wood with a ring.
      for (const [end, side] of [
        [stick.points[0], 1],
        [stick.points.at(-1), -1],
      ] as const) {
        if (end === undefined) continue;
        const center = { x: end.x - side * STICKS.thick * 0.36, y: end.y };
        fill(context, hsl(34, 26, 46), () => {
          traceOval(context, center, 6.5, STICKS.thick * 0.36, 0, 0);
        });
        stroke(context, hsl(28, 28, 28, 0.7), 1.2, () => {
          context.ellipse(center.x, center.y, 3.4, STICKS.thick * 0.2, 0, 0, FULL);
        });
      }
    });
    paintBirch(context, random);
    for (const x of CROSSES) {
      const points = Array.from({ length: 6 }, (_, step) => ({
        x: x + between(random, -3, 3),
        y: -188 + (step * 376) / 5,
      }));
      paintWood(context, random, branch(random, points, 19, 15, 0.3), CROSS, 3);
      for (const stick of sticks) paintTie(context, random, { x, y: stick.points[8]?.y ?? 0 });
    }
  });
}

/** A tie of grass around a cross stick: some blades over each other as an X, with loose ends. */
function paintTie(context: Context, random: () => number, center: Point): void {
  const blades = Array.from({ length: 6 }, (_, index) => {
    const turn = (index % 2 === 0 ? 0.7 : -0.7) + between(random, -0.14, 0.14);
    const by = between(random, -4, 4);
    const long = index > 3 ? between(random, 17, 25) : 14;
    return { turn, by, long };
  });
  for (const { turn, by, long } of blades) {
    const line = [
      away({ x: center.x, y: center.y + by }, turn, -14),
      { x: center.x, y: center.y + by - 1.5 },
      away({ x: center.x, y: center.y + by }, turn, long),
    ];
    for (const [color, width, shift] of [
      [SHADE(0.5), 5.4, 2],
      [toneColor(GRASS, between(random, -6, 4)), 4.2, 0],
      [toneColor(GRASS, 15, 0.6), 1.1, -1],
    ] as const) {
      stroke(context, color, width, () => {
        traceLine(context, line, shift);
      });
    }
  }
}

/** The deck: a piece of birch bark with torn ends, pale gray with the dark short lines of the birch. */
function paintBirch(context: Context, random: () => number): void {
  const center = { x: -38, y: 8 };
  const [wide, high] = [118, 88];
  const outline = Array.from({ length: 64 }, (_, corner) => {
    const angle = (FULL * corner) / 64;
    const round = (Math.abs(Math.cos(angle)) ** 5 + Math.abs(Math.sin(angle)) ** 5) ** -0.2;
    // The two ends are torn, the long sides are smooth.
    const torn = Math.abs(Math.cos(angle)) > 0.75 ? between(random, -0.06, 0.05) : 0;
    return {
      x: center.x + Math.cos(angle) * wide * (round + torn),
      y: center.y + Math.sin(angle) * high * round,
    };
  });
  outlineShade(context, outline, 8, 0.6);
  const shape = () => {
    traceLine(context, outline, 0, true);
  };
  const light = { x: center.x - wide * 0.5, y: center.y - high * 0.7 };
  const colors = [toneColor(BIRCH, 8), toneColor(BIRCH, 0), toneColor(BIRCH, -13)];
  fill(context, glow(context, light, 0, wide * 2.1, colors), shape);
  within(context, shape, () => {
    // Where the white skin is gone, the brown bark shows.
    for (let patch = 0; patch < 9; patch++) {
      const place = {
        x: center.x + between(random, -1, 1) * wide,
        y: center.y + (random() < 0.5 ? -1 : 1) * high * between(random, 0.6, 1),
      };
      const spot = blob(random, place, between(random, 9, 24), 0.4, 9, 0.5);
      fill(context, hsl(26, 24, 40, 0.5), () => {
        traceBlob(context, spot, 0);
      });
    }
    for (let line = 0; line < 120; line++) {
      const place = {
        x: center.x + between(random, -1, 1) * wide,
        y: center.y + between(random, -1, 1) * high,
      };
      const long = 2 + 15 * random() ** 2.4;
      fill(context, hsl(24, 16, 20, between(random, 0.3, 0.75)), () => {
        traceOval(context, place, between(random, 0.7, 1.7), long, between(random, -0.06, 0.06), 0);
      });
    }
    stroke(context, hsl(40, 16, 84, 0.5), 2.4, () => {
      traceLine(context, outline, 2, true);
    });
    stroke(context, hsl(24, 26, 16, 0.4), 2.4, () => {
      traceLine(context, outline, -2, true);
    });
  });
}

/**
 * Her workshop: the empty shell of a pond snail, as long as she is. It lies on its side, its opening to her: the warm
 * light of the workshop comes out of it. The origin is the middle of the opening, the tip points along x.
 */
export function paintShellHut(context: Context, random: () => number): void {
  const whorls = [
    { x: 24, wide: 38, high: 43 },
    { x: 62, wide: 23, high: 30 },
    { x: 86, wide: 16, high: 20 },
    { x: 102, wide: 11, high: 12.5 },
    { x: 113, wide: 7.5, high: 7 },
  ];
  for (const { x, wide, high } of whorls) {
    for (const [grow, alpha] of [
      [1.14, 0.2],
      [1.05, 0.3],
    ] as const) {
      fill(context, SHADE(alpha), () => {
        traceOval(context, { x: x + 8, y: 11 }, wide * grow, high * grow, 0, 0);
      });
    }
  }
  // From the tip to the opening: each turn of the shell lies over the smaller one.
  for (const { x, wide, high } of whorls.toReversed()) {
    const shape = () => {
      traceOval(context, { x, y: 0 }, wide, high, 0.12, 0);
    };
    const light = { x: x - wide * 0.1, y: -high * 0.5 };
    const colors = [17, 6, -5, -19].map((lift) => toneColor(SHELL, lift));
    fill(context, glow(context, light, 0, high * 1.65, colors), shape);
    within(context, shape, () => {
      for (let line = 0; line < 9; line++) {
        const bow = x - wide + (2 * wide * (line + random() * 0.6)) / 9;
        stroke(
          context,
          toneColor(SHELL, line % 3 === 0 ? -20 : 9, 0.3),
          line % 3 === 0 ? 2 : 1.1,
          () => {
            context.ellipse(bow, 0, wide * 0.4, high * 1.04, 0.12, -1.5, 1.5);
          },
        );
      }
      // The wet shine of the round back.
      fill(context, hsl(200, 20, 88, 0.26), () => {
        traceOval(context, { x: x + wide * 0.1, y: -high * 0.56 }, wide * 0.5, high * 0.1, 0.1, 0);
      });
    });
    stroke(context, toneColor(SHELL, -24, 0.7), 1.6, shape);
  }
  // The opening with its pale lip: dark inside, and the warm light of the workshop deep in it.
  const mouth = (grow: number) => () => {
    traceOval(context, ORIGIN, 21 + grow, 35 + grow, 0.16, 0);
  };
  fill(context, SHADE(0.4), () => {
    traceOval(context, { x: 2, y: 4 }, 27, 41, 0.16, 0);
  });
  fill(context, hsl(32, 22, 66), mouth(5));
  stroke(context, hsl(36, 20, 80, 0.8), 1.6, mouth(4));
  fill(context, hsl(22, 46, 7), mouth(0));
  within(context, mouth(0), () => {
    const warm = [hsl(32, 90, 64, 0.95), hsl(27, 80, 42, 0.7), hsl(22, 60, 12, 0)];
    fill(context, glow(context, { x: 9, y: 7 }, 0, 38, warm), mouth(0));
    fill(context, SHADE(0.6), () => {
      traceOval(context, { x: -14, y: -25 }, 24, 22, 0, 0);
    });
  });
  // A curtain of dew drops hangs over the opening: a thread of silk, as she is a spider.
  for (const [x, y] of [
    [-9, -32],
    [-15, -22],
    [-18, -9],
  ] as const) {
    paintWaterPearl(context, { x, y }, 2.6, { hue: 205, saturation: 16, lightness: 62 });
  }
  const spill = [hsl(34, 80, 60, 0.2), hsl(30, 70, 50, 0)];
  fill(context, glow(context, { x: -34, y: 6 }, 0, 78, spill), () => {
    traceOval(context, { x: -34, y: 6 }, 78, 78, 0, 0);
  });
}

/** Half a mussel as a bowl, full of nuts and screws. Its radius is about 30. */
export function paintMusselBowl(context: Context, random: () => number): void {
  paintMussel(context, 30, { hue: 214, saturation: 18, lightness: 30 });
  fill(
    context,
    glow(context, { x: -8, y: -6 }, 0, 34, [hsl(200, 14, 70), hsl(212, 14, 48), hsl(216, 18, 30)]),
    () => {
      traceOval(context, { x: -3, y: 0 }, 24, 13, 0, 0);
    },
  );
  for (let part = 0; part < 9; part++) {
    const place = { x: between(random, -18, 12), y: between(random, -7, 7) };
    const size = between(random, 3, 4.6);
    const corners = Array.from({ length: 6 }, (_, corner) =>
      away(place, (FULL * corner) / 6 + part, size),
    );
    fill(context, SHADE(0.5), () => {
      traceLine(context, corners, 1.6, true);
    });
    fill(context, toneColor(STEEL, between(random, -10, 16)), () => {
      traceLine(context, corners, 0, true);
    });
    fill(context, hsl(214, 20, 14), () => {
      traceOval(context, place, size * 0.42, size * 0.42, 0, 0);
    });
  }
}

/** A coil of rope of twisted grass, with a loose end. Its radius is about 26. */
export function paintRopeCoil(context: Context): void {
  const line = Array.from({ length: 90 }, (_, step) => {
    const part = step / 89;
    const angle = part * FULL * 3.4;
    return step > 84
      ? { x: 21 + (step - 84) * 2.1, y: 12 + (step - 84) * 2.4 }
      : { x: Math.cos(angle) * (6 + 17 * part), y: Math.sin(angle) * (5 + 15 * part) };
  });
  for (const [color, width, shift] of [
    [SHADE(0.5), 8, 3],
    [toneColor(GRASS, -9), 6.4, 0],
    [toneColor(GRASS, 5), 4, -0.6],
  ] as const) {
    stroke(context, color, width, () => {
      traceLine(context, line, shift);
    });
  }
  stroke(context, toneColor(GRASS, -16, 0.7), 1.1, () => {
    line.forEach(({ x, y }, step) => {
      if (step % 2 === 1) return;
      context.moveTo(x - 2, y - 2.4);
      context.lineTo(x + 2, y + 2);
    });
  });
}

/** The paddle: the wooden stick of an ice cream, worn at its end, with a band of grass at its grip. 108 long, along x. */
export function paintPaddle(context: Context): void {
  for (const [by, grow, color] of [
    [5, 1, SHADE(0.45)],
    [0, 0, hsl(34, 30, 54)],
    [-0.8, -2.4, hsl(35, 32, 63)],
  ] as const) {
    fill(context, color, () => {
      context.roundRect(-54 - grow + by, -9 - grow + by, 108 + 2 * grow, 18 + 2 * grow, 9 + grow);
    });
  }
  stroke(context, hsl(28, 32, 38, 0.4), 1, () => {
    for (const y of [-4.5, -1, 3.4]) {
      context.moveTo(-46, y);
      context.bezierCurveTo(-14, y + 1.6, 18, y - 1.6, 46, y);
    }
  });
  fill(context, hsl(200, 24, 24, 0.35), () => {
    context.roundRect(28, -9, 26, 18, 9);
  });
  stroke(context, toneColor(GRASS, -2), 3.2, () => {
    for (const x of [-38, -34, -30]) {
      context.moveTo(x, -9.5);
      context.lineTo(x + 1.5, 9.5);
    }
  });
}

/** The lily pads that carry the raft: their middle from the middle of the raft, their radius, and where their cut is. */
const PADS: [x: number, y: number, radius: number, notch: number][] = [
  [-176, -120, 146, 3.9],
  [186, 128, 150, 0.7],
  [168, -152, 124, 5.4],
  [-158, 150, 132, 2.5],
  [10, 20, 196, 1.5],
];

/** The water and the lily pads under the raft, with the shade of the raft on them. */
export function paintRaftPads(context: Context): void {
  const random = cosmeticRandom(9182);
  for (const [x, y, radius] of PADS) {
    for (const [grow, alpha] of [
      [1.09, 0.1],
      [1.04, 0.16],
      [1, 0.2],
    ] as const) {
      fill(context, SHADE(alpha), () => {
        traceOval(context, { x: x + 12, y: y + 17 }, radius * grow, radius * grow, 0, 0);
      });
    }
  }
  PADS.forEach(([x, y, radius, notch], index) => {
    at(context, { x, y }, 0, () => {
      const tone = { ...PAD, lightness: PAD.lightness + (index % 2) * 3 };
      const rim: Tone = { hue: 12, saturation: 22, lightness: 24 };
      paintLilyPad(context, random, radius, notch, { tone, rim, gloss: 1 });
      for (let drop = 0; drop < 3; drop++) {
        const place = away(ORIGIN, random() * FULL, radius * between(random, 0.6, 0.85));
        const pearl: Tone = { hue: 196, saturation: 20, lightness: 58 };
        paintWaterPearl(context, place, between(random, 3, 6), pearl);
      }
    });
  });
  // The raft lies on them: its shade is dark at its edge and falls to the bottom right.
  at(context, ORIGIN, TURN, () => {
    for (let step = 0; step < 7; step++) {
      const out = 34 - step * 7;
      fill(context, SHADE(0.15), () => {
        context.roundRect(
          ...([
            -186 - out * 0.4 + 14,
            -176 - out * 0.4 + 20,
            372 + out,
            352 + out,
            26 + out,
          ] as const),
        );
      });
    }
  });
}
