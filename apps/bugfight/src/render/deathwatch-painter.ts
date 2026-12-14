import { cosmeticRandom } from "./cosmetic-random.ts";
import { inside, LINE } from "./deathwatch-wood.ts";
import { context2d, fill, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import type { Point } from "./paint-shapes.ts";

/**
 * The small pictures of the fight with the Deathwatch (`deathwatch-view.ts`), painted one time: dust, splinters, the holes in
 * its barrel, the nails of its clock, its pendulum, its cork and the wooden cuckoo. They lie side by side on two sheets. Each
 * picture fills a square from -1 to 1 with (0, 0) in its middle. The light comes from the upper left.
 */

/** The small pictures, in their order on the sheet. */
export const SMALL = [
  "dust",
  "chip",
  "crest",
  "nail",
  "link",
  "eye",
  "heart",
  "crack",
  "scratch",
  "plank",
  "coil",
  "shadow",
  "feeler",
  "spout",
  "star",
] as const;
export type SmallPicture = (typeof SMALL)[number];
/** The big pictures, in their order on the sheet. */
export const BIG = [
  "cork",
  "disc",
  "breach",
  "rim",
  "hole",
  "hoop",
  "cuckoo",
  "cuckooCall",
  "door",
] as const;
export type BigPicture = (typeof BIG)[number];

/** A thing fills this part of its square. The rest is for its pink glow. */
export const FILLS = 0.74;
/** These pictures fill their whole square: they have no glow. */
const WHOLE: ReadonlySet<string> = new Set([
  "dust",
  "shadow",
  "hole",
  "rim",
  "breach",
  "scratch",
  "crack",
  "coil",
  "spout",
]);

type Context = CanvasRenderingContext2D;
type Paint = (context: Context) => void;

const OAK = "#b98550";
const OAK_LIGHT = "#e0b782";
const OAK_DARK = "#7c5130";
const IRON = "#59626c";
const IRON_LIGHT = "#b9c3cb";
const IRON_DARK = "#2f353c";
const WINE = "#7d1426";
const ORIGIN: Point = { x: 0, y: 0 };

const line = (context: Context, points: readonly (readonly [number, number])[], closed = true) => {
  traceLine(
    context,
    points.map(([x, y]) => ({ x, y })),
    0,
    closed,
  );
};

/** A thick dark line and a color in it. */
function solid(context: Context, color: string | CanvasGradient, thick: number, trace: () => void) {
  stroke(context, LINE, thick * 2, trace);
  fill(context, color, trace);
}

/** A blob with a hand that shakes. */
function lump(seed: number, wide: number, high: number, rough: number, corners: number): Point[] {
  const random = cosmeticRandom(seed);
  return Array.from({ length: corners }, (_, index) => {
    const angle = ((index + (random() - 0.5) * 0.6) / corners) * 2 * Math.PI;
    const far = 1 - rough * random();
    return { x: Math.cos(angle) * wide * far, y: Math.sin(angle) * high * far };
  });
}

/** A cloud of wood dust: five soft balls. */
function paintDust(context: Context): void {
  for (const [x, y, size, alpha] of [
    [0.05, 0.1, 0.8, 0.5],
    [-0.4, 0.15, 0.5, 0.6],
    [0.42, 0.2, 0.48, 0.55],
    [-0.12, -0.35, 0.52, 0.7],
    [0.3, -0.25, 0.42, 0.6],
  ] as const)
    fill(
      context,
      glow(context, { x, y }, 0, size, [
        `rgba(238, 217, 181, ${String(alpha)})`,
        `rgba(204, 172, 128, ${String(alpha * 0.72)})`,
        "rgba(176, 140, 96, 0)",
      ]),
      () => {
        traceOval(context, { x, y }, size, size, 0, 0);
      },
    );
}

/** A splinter of oak: long, with a broken end. */
function paintChip(context: Context): void {
  const body = () => {
    line(context, [
      [-1, 0.05],
      [-0.5, -0.24],
      [0.3, -0.28],
      [0.78, -0.12],
      [0.5, -0.02],
      [0.92, 0.1],
      [0.35, 0.28],
      [-0.4, 0.24],
    ]);
  };
  solid(context, OAK, 0.09, body);
  inside(context, body, () => {
    stroke(context, OAK_LIGHT, 0.12, () => {
      line(
        context,
        [
          [-0.8, -0.02],
          [0.4, -0.16],
        ],
        false,
      );
    });
    stroke(context, OAK_DARK, 0.07, () => {
      line(
        context,
        [
          [-0.5, 0.14],
          [0.5, 0.13],
        ],
        false,
      );
    });
  });
}

/** A piece of a ring of shock: a wave of dust, boards and splinters. It runs up. Its sides fit to the next piece. */
function paintCrest(context: Context): void {
  const wave = () => {
    context.moveTo(-1.1, 0.5);
    context.lineTo(-1.1, -0.16);
    context.quadraticCurveTo(-0.82, -0.62, -0.5, -0.3);
    context.quadraticCurveTo(-0.22, -0.86, 0.1, -0.42);
    context.quadraticCurveTo(0.44, -0.78, 0.66, -0.3);
    context.quadraticCurveTo(0.9, -0.5, 1.1, -0.16);
    context.lineTo(1.1, 0.5);
    context.closePath();
  };
  const body = context.createLinearGradient(0, -0.7, 0, 0.6);
  body.addColorStop(0, "#fff0dc");
  body.addColorStop(0.3, "#ff9ebc");
  body.addColorStop(0.55, "rgba(255, 62, 128, 0.85)");
  body.addColorStop(1, "rgba(150, 30, 60, 0)");
  stroke(context, LINE, 0.16, () => {
    context.moveTo(-1.1, -0.16);
    context.quadraticCurveTo(-0.82, -0.62, -0.5, -0.3);
    context.quadraticCurveTo(-0.22, -0.86, 0.1, -0.42);
    context.quadraticCurveTo(0.44, -0.78, 0.66, -0.3);
    context.quadraticCurveTo(0.9, -0.5, 1.1, -0.16);
  });
  fill(context, body, wave);
  for (const [x, y, turn] of [
    [-0.55, -0.2, -0.5],
    [0.2, -0.34, 0.35],
    [0.72, -0.12, 0.9],
  ] as const) {
    context.save();
    context.translate(x, y);
    context.rotate(turn - Math.PI / 2);
    context.scale(0.34, 0.4);
    paintChip(context);
    context.restore();
  }
}

/** A big forged nail from above: a square head with four facets. */
function paintNail(context: Context): void {
  const head = () => {
    line(context, [
      [-0.72, -0.6],
      [0.62, -0.72],
      [0.74, 0.62],
      [-0.62, 0.72],
    ]);
  };
  solid(context, IRON, 0.13, head);
  inside(context, head, () => {
    fill(context, IRON_LIGHT, () => {
      line(context, [
        [-0.9, -0.8],
        [0.8, -0.9],
        [0.1, -0.06],
      ]);
    });
    fill(context, "#8b959e", () => {
      line(context, [
        [-0.9, -0.8],
        [0.1, -0.06],
        [-0.8, 0.9],
      ]);
    });
    fill(context, IRON_DARK, () => {
      line(context, [
        [0.9, 0.9],
        [0.1, -0.06],
        [-0.8, 0.9],
      ]);
    });
  });
  fill(context, "#ffffff", () => {
    traceOval(context, { x: -0.22, y: -0.36 }, 0.14, 0.08, -0.4, 0);
  });
}

/** Two links of a chain, along y: one from the front, one from its side. */
function paintLink(context: Context): void {
  const ring = () => {
    traceOval(context, { x: 0, y: -0.38 }, 0.36, 0.58, 0, 0);
  };
  stroke(context, LINE, 0.46, ring);
  stroke(context, IRON, 0.25, ring);
  stroke(context, IRON_LIGHT, 0.08, () => {
    context.ellipse(-0.03, -0.4, 0.36, 0.58, 0, 2.4, 4.4);
  });
  const side = () => {
    line(
      context,
      [
        [0, 0.12],
        [0, 0.92],
      ],
      false,
    );
  };
  stroke(context, LINE, 0.44, side);
  stroke(context, "#7a858f", 0.24, side);
}

/** One eye in the dark of the barrel: it looks straight at Seven. */
function paintEye(context: Context): void {
  fill(context, "#fff3cf", () => {
    traceOval(context, ORIGIN, 0.82, 0.9, 0, 0);
  });
  fill(context, "#e0421c", () => {
    traceOval(context, { x: 0.06, y: 0.12 }, 0.46, 0.5, 0, 0);
  });
  fill(context, "#120806", () => {
    traceOval(context, { x: 0.08, y: 0.14 }, 0.26, 0.3, 0, 0);
  });
  fill(context, "#ffffff", () => {
    traceOval(context, { x: -0.12, y: -0.1 }, 0.14, 0.16, 0, 0);
  });
  // The lid is low at the inner corner: it is angry.
  fill(context, "#140b08", () => {
    line(context, [
      [-1, -1],
      [1, -1],
      [1, -0.18],
      [-1, -0.66],
    ]);
  });
}

/** A heart for its mate: dark red, carved, with a light. */
function paintHeart(context: Context): void {
  const heart = () => {
    context.moveTo(0, 0.86);
    context.bezierCurveTo(-1.25, 0.05, -0.82, -0.95, 0, -0.36);
    context.bezierCurveTo(0.82, -0.95, 1.25, 0.05, 0, 0.86);
    context.closePath();
  };
  solid(context, "#a3271f", 0.11, heart);
  fill(context, "#e98b6b", () => {
    traceOval(context, { x: -0.38, y: -0.3 }, 0.2, 0.12, -0.7, 0);
  });
}

/** The wood bulges and cracks at the place of a knock: boards stand up around a star of dark cracks. */
function paintCrack(context: Context): void {
  const random = cosmeticRandom(4);
  for (let index = 0; index < 9; index++) {
    const angle = (index / 9) * 2 * Math.PI + random() * 0.4;
    const far = 0.5 + random() * 0.46;
    const at = (angleNow: number, farNow: number): [number, number] => [
      Math.cos(angleNow) * farNow,
      Math.sin(angleNow) * farNow,
    ];
    fill(context, LINE, () => {
      line(context, [at(angle - 0.2, 0.2), at(angle + 0.06, far), at(angle + 0.2, 0.2)]);
    });
    fill(context, index % 2 === 0 ? OAK_LIGHT : OAK, () => {
      line(context, [at(angle + 0.22, 0.24), at(angle + 0.36, far * 0.74), at(angle + 0.5, 0.24)]);
    });
  }
  fill(context, "#0d0605", () => {
    traceBlob(context, lump(9, 0.34, 0.3, 0.3, 9), 0);
  });
}

/** A scratch that the pendulum cut into the floor: two light lines with a dark bed, along x. */
function paintScratch(context: Context): void {
  for (const [y, color, thick] of [
    [0.02, "rgba(10, 6, 4, 0.7)", 0.5],
    [-0.16, "rgba(214, 190, 158, 0.75)", 0.12],
    [0.2, "rgba(214, 190, 158, 0.4)", 0.08],
  ] as const)
    stroke(context, color, thick, () => {
      context.moveTo(-0.78, y);
      context.quadraticCurveTo(0, y + 0.06, 0.78, y);
    });
}

/** A stave that flies through the air after the burst. */
function paintPlank(context: Context): void {
  const body = () => {
    line(context, [
      [-1, -0.2],
      [-0.8, -0.28],
      [0, -0.36],
      [0.7, -0.3],
      [1, -0.1],
      [0.74, 0.02],
      [0.96, 0.2],
      [0, 0.3],
      [-0.94, 0.2],
    ]);
  };
  solid(context, OAK_DARK, 0.08, body);
  inside(context, body, () => {
    stroke(context, OAK, 0.2, () => {
      line(
        context,
        [
          [-0.9, -0.08],
          [0.8, -0.16],
        ],
        false,
      );
    });
    stroke(context, IRON, 0.16, () => {
      line(
        context,
        [
          [-0.5, -0.5],
          [-0.46, 0.5],
        ],
        false,
      );
    });
  });
}

/** One turn of the spring of the cuckoo, along y. */
function paintCoil(context: Context): void {
  for (const [color, thick] of [
    [LINE, 0.5],
    ["#8b959e", 0.28],
    ["#e4ebf0", 0.08],
  ] as const)
    stroke(context, color, thick, () => {
      context.moveTo(-0.6, 1);
      context.bezierCurveTo(1.3, 0.7, 1.3, 0.1, -0.1, 0);
      context.bezierCurveTo(-1.2, -0.2, -0.9, -0.8, -0.6, -1);
    });
}

function paintShadow(context: Context): void {
  fill(
    context,
    glow(context, ORIGIN, 0, 1, ["rgba(0,0,0,0.75)", "rgba(0,0,0,0.5)", "rgba(0,0,0,0)"]),
    () => {
      traceOval(context, ORIGIN, 1, 1, 0, 0);
    },
  );
}

/** One of its feelers, with the club of three parts. It points up. */
function paintFeeler(context: Context): void {
  const rod = () => {
    context.moveTo(-0.1, 1);
    context.quadraticCurveTo(-0.3, 0.2, 0.06, -0.24);
  };
  stroke(context, LINE, 0.42, rod);
  stroke(context, "#9c7a58", 0.2, rod);
  for (const [x, y, size] of [
    [0.1, -0.3, 0.2],
    [0.2, -0.56, 0.22],
    [0.32, -0.82, 0.18],
  ] as const) {
    solid(context, "#bda179", 0.09, () => {
      traceOval(context, { x, y }, size, size * 0.8, 0, 0);
    });
  }
}

/** The wine shoots out of a hole: from the left, thick, with drops at its right end. */
function paintSpout(context: Context): void {
  const jet = () => {
    context.moveTo(-1, -0.2);
    context.bezierCurveTo(-0.3, -0.34, 0.3, -0.6, 0.86, -0.5);
    context.bezierCurveTo(0.5, -0.26, 0.96, -0.1, 0.94, 0.06);
    context.bezierCurveTo(0.5, 0.06, 0.9, 0.36, 0.72, 0.52);
    context.bezierCurveTo(0.2, 0.5, -0.3, 0.3, -1, 0.2);
    context.closePath();
  };
  solid(context, WINE, 0.07, jet);
  inside(context, jet, () => {
    stroke(context, "#b32a42", 0.13, () => {
      context.moveTo(-1, -0.04);
      context.quadraticCurveTo(0.1, -0.12, 0.8, -0.34);
    });
    stroke(context, "#f3b3b3", 0.05, () => {
      context.moveTo(-0.9, -0.1);
      context.quadraticCurveTo(0, -0.2, 0.5, -0.36);
    });
  });
}

/** A small star for a dizzy head: pale, carved out of wood. */
function paintStar(context: Context): void {
  const star = () => {
    line(
      context,
      Array.from({ length: 10 }, (_, index): [number, number] => {
        const far = index % 2 === 0 ? 0.92 : 0.42;
        const angle = (index * Math.PI) / 5 - Math.PI / 2;
        return [Math.cos(angle) * far, Math.sin(angle) * far];
      }),
    );
  };
  solid(context, "#dfe6ea", 0.1, star);
}

/** The bung as a cork: a round plug, its end dark from the wine. */
function paintCork(context: Context): void {
  const body = () => {
    line(context, [
      [-0.62, -0.72],
      [0.62, -0.72],
      [0.5, 0.8],
      [-0.5, 0.8],
    ]);
  };
  solid(context, "#c39a68", 0.09, body);
  inside(context, body, () => {
    fill(context, "#e0bd8d", () => {
      context.rect(-0.7, -0.8, 0.42, 2);
    });
    fill(context, "#93693f", () => {
      context.rect(0.3, -0.8, 0.5, 2);
    });
    fill(context, WINE, () => {
      context.rect(-1, 0.5, 2, 0.6);
    });
    const random = cosmeticRandom(8);
    fill(context, "#7a5432", () => {
      for (let pore = 0; pore < 17; pore++)
        traceOval(
          context,
          { x: random() * 1.2 - 0.6, y: random() * 1.2 - 0.7 },
          0.04 + random() * 0.05,
          0.03,
          random() * 3,
          0,
        );
    });
  });
  solid(context, "#e6c798", 0.07, () => {
    traceOval(context, { x: 0, y: -0.72 }, 0.64, 0.2, 0, 0);
  });
}

/** The disc of the pendulum: heavy pewter with a sleeping moon. It has no gold: it is no pollen. */
function paintDisc(context: Context): void {
  const ring = (radius: number) => () => {
    traceOval(context, ORIGIN, radius, radius, 0, 0);
  };
  solid(context, IRON_DARK, 0.05, ring(0.95));
  fill(context, IRON, ring(0.9));
  stroke(context, IRON_LIGHT, 0.06, () => {
    context.arc(0, 0, 0.88, 3.3, 5.3);
  });
  fill(
    context,
    glow(context, { x: -0.26, y: -0.3 }, 0, 1.15, ["#dde5ea", "#9aa6af", "#4c555e"]),
    ring(0.74),
  );
  stroke(context, LINE, 0.045, ring(0.74));
  for (let mark = 0; mark < 12; mark++) {
    const angle = (mark * Math.PI) / 6;
    fill(context, LINE, () => {
      traceOval(
        context,
        { x: Math.cos(angle) * 0.82, y: Math.sin(angle) * 0.82 },
        0.035,
        0.035,
        0,
        0,
      );
    });
  }
  // The face of the moon: shut eyes, a long nose, a thin smile.
  const cut = (thick: number, trace: () => void) => {
    stroke(context, "rgba(255,255,255,0.55)", thick, () => {
      context.save();
      context.translate(0.02, 0.025);
      trace();
      context.restore();
    });
    stroke(context, "#20262c", thick, trace);
  };
  for (const side of [-1, 1]) {
    cut(0.055, () => {
      context.moveTo(side * 0.46, -0.14);
      context.quadraticCurveTo(side * 0.29, 0.06, side * 0.12, -0.12);
    });
    cut(0.05, () => {
      context.moveTo(side * 0.5, -0.36);
      context.quadraticCurveTo(side * 0.3, -0.5, side * 0.1, -0.32);
    });
  }
  cut(0.05, () => {
    context.moveTo(0.06, -0.26);
    context.quadraticCurveTo(0.1, 0.1, -0.1, 0.16);
    context.quadraticCurveTo(0, 0.22, 0.08, 0.17);
  });
  cut(0.055, () => {
    context.moveTo(-0.28, 0.36);
    context.quadraticCurveTo(0, 0.52, 0.28, 0.34);
  });
}

/** The broken edge of the hole through which its head comes out: boards stand out around it. It opens up. */
function paintBreach(context: Context): void {
  const random = cosmeticRandom(19);
  for (let index = 0; index < 13; index++) {
    const part = index / 12;
    const angle = Math.PI * (0.02 + 0.96 * part);
    const base = { x: Math.cos(angle) * 0.62, y: 0.3 + Math.sin(angle) * 0.34 };
    const out = 0.22 + 0.2 * random();
    const away = angle + (random() - 0.5) * 0.5;
    const tip = { x: base.x + Math.cos(away) * out, y: base.y + Math.sin(away) * out * 0.9 };
    const aside = { x: -Math.sin(away) * 0.1, y: Math.cos(away) * 0.1 };
    const board = () => {
      traceLine(
        context,
        [
          { x: base.x - aside.x - Math.cos(away) * 0.1, y: base.y - aside.y },
          tip,
          { x: base.x + aside.x - Math.cos(away) * 0.1, y: base.y + aside.y },
        ],
        0,
        true,
      );
    };
    solid(context, index % 3 === 0 ? OAK_LIGHT : OAK, 0.032, board);
  }
}

/** The edge of a hole: broken ends of boards, long and short, with a thick dark line under them. */
function holeEdge(seed: number, wide: number, high: number): Point[] {
  const random = cosmeticRandom(seed);
  const side = (y: number): Point[] =>
    Array.from({ length: 11 }, (_, index) => ({
      x: wide * (-0.94 + 0.188 * index + (random() - 0.5) * 0.09),
      y: y * high * (index % 2 === 0 ? 0.98 : 0.66 + random() * 0.2),
    }));
  return [...side(-1), { x: wide * 0.8, y: 0 }, ...side(1).reverse(), { x: wide * -0.82, y: 0 }];
}

/** The light broken wood around a hole in the barrel. The dark of the hole comes over it. */
function paintRim(context: Context): void {
  const rim = () => {
    traceLine(context, holeEdge(33, 1, 1), 0, true);
  };
  solid(context, OAK_LIGHT, 0.035, rim);
  inside(context, rim, () => {
    const random = cosmeticRandom(5);
    for (let index = 0; index < 22; index++)
      stroke(context, OAK_DARK, 0.03, () => {
        const x = random() * 2 - 1;
        context.moveTo(x, random() < 0.5 ? -1 : 1);
        context.lineTo(x + (random() - 0.5) * 0.1, 0);
      });
  });
}

/** A hole in the barrel where a piece of a stave was: it is dark in there. Two holes side by side are one large hole. */
function paintHole(context: Context): void {
  const hole = () => {
    traceLine(context, holeEdge(33, 0.95, 0.84), 0, true);
  };
  fill(context, "#150908", hole);
  inside(context, hole, () => {
    stroke(context, "rgba(120, 24, 42, 0.5)", 0.1, () => {
      context.moveTo(-0.5, 0.2);
      context.quadraticCurveTo(0, 0.3, 0.42, 0.14);
    });
  });
}

/** An iron hoop of the barrel: it rolls away and falls over. */
function paintHoopRing(context: Context): void {
  const ring = () => {
    traceOval(context, ORIGIN, 0.86, 0.8, 0, 0);
  };
  stroke(context, LINE, 0.22, ring);
  stroke(context, IRON, 0.13, ring);
  stroke(context, IRON_LIGHT, 0.04, () => {
    context.ellipse(0, 0, 0.88, 0.82, 0, 3.4, 5.4);
  });
}

/** The wooden cuckoo from the front. `call`: its beak is wide open. */
function paintCuckoo(call: boolean): Paint {
  return (context) => {
    // Its two small wings.
    for (const side of [-1, 1])
      solid(context, "#4f7f86", 0.04, () => {
        line(context, [
          [side * 0.5, 0.0],
          [side * (call ? 1.02 : 0.82), call ? -0.3 : 0.2],
          [side * (call ? 0.96 : 0.84), call ? 0.02 : 0.48],
          [side * (call ? 0.78 : 0.66), call ? 0.22 : 0.66],
          [side * 0.46, 0.56],
        ]);
      });
    const body = () => {
      traceOval(context, { x: 0, y: 0.34 }, 0.56, 0.58, 0, 0);
    };
    solid(context, "#6aa0a6", 0.045, body);
    inside(context, body, () => {
      fill(context, "#ece2cd", () => {
        traceOval(context, { x: 0, y: 0.52 }, 0.36, 0.5, 0, 0);
      });
      for (const y of [0.3, 0.46, 0.62, 0.78])
        stroke(context, "#8d6f52", 0.045, () => {
          context.moveTo(-0.32, y);
          context.quadraticCurveTo(0, y + 0.08, 0.32, y);
        });
    });
    const head = () => {
      traceOval(context, { x: 0, y: -0.36 }, 0.5, 0.46, 0, 0);
    };
    solid(context, "#6aa0a6", 0.045, head);
    inside(context, head, () => {
      fill(context, "#9cc7ca", () => {
        traceOval(context, { x: -0.2, y: -0.62 }, 0.24, 0.14, -0.5, 0);
      });
    });
    // A tuft of three feathers.
    for (const [x, turn] of [
      [-0.1, -0.5],
      [0, 0],
      [0.1, 0.5],
    ] as const)
      solid(context, "#4f7f86", 0.03, () => {
        traceOval(context, { x: x * 1.5, y: -0.88 }, 0.06, 0.15, turn, 0);
      });
    for (const side of [-1, 1]) {
      solid(context, "#fffdf2", 0.032, () => {
        traceOval(context, { x: side * 0.23, y: -0.44 }, 0.17, 0.19, 0, 0);
      });
      fill(context, "#17120f", () => {
        traceOval(context, { x: side * 0.2, y: -0.42 }, 0.075, 0.085, 0, 0);
      });
    }
    if (call) {
      solid(context, "#d9793a", 0.035, () => {
        line(context, [
          [-0.24, -0.26],
          [0, -0.42],
          [0.24, -0.26],
          [0.16, 0.16],
          [0, 0.26],
          [-0.16, 0.16],
        ]);
      });
      fill(context, "#4a0f12", () => {
        line(context, [
          [-0.13, -0.18],
          [0.13, -0.18],
          [0.06, 0.08],
          [-0.06, 0.08],
        ]);
      });
    } else
      solid(context, "#d9793a", 0.035, () => {
        line(context, [
          [-0.15, -0.27],
          [0.15, -0.27],
          [0, 0.02],
        ]);
      });
  };
}

/** One door of the clock of the cuckoo: a wing cover of the beetle with its checkered hairs, as a small wooden door. */
function paintDoor(context: Context): void {
  const body = () => {
    context.moveTo(-0.7, -0.9);
    context.lineTo(0.3, -0.92);
    context.bezierCurveTo(0.95, -0.6, 0.95, 0.4, 0.3, 0.92);
    context.lineTo(-0.7, 0.9);
    context.closePath();
  };
  solid(context, "#6d4630", 0.05, body);
  inside(context, body, () => {
    for (let row = 0; row < 6; row++)
      for (let column = 0; column < 3; column++) {
        if ((row + column) % 2 === 1) continue;
        fill(context, "#cbbd98", () => {
          traceOval(context, { x: -0.4 + column * 0.45, y: -0.72 + row * 0.29 }, 0.14, 0.1, 0.2, 0);
        });
      }
    stroke(context, "#3d241a", 0.1, () => {
      context.moveTo(-0.66, -0.9);
      context.lineTo(-0.66, 0.9);
    });
  });
  for (const y of [-0.5, 0.5])
    solid(context, IRON, 0.03, () => {
      context.rect(-0.86, y - 0.09, 0.34, 0.18);
    });
}

const PAINTS: Record<SmallPicture | BigPicture, Paint> = {
  dust: paintDust,
  chip: paintChip,
  crest: paintCrest,
  nail: paintNail,
  link: paintLink,
  eye: paintEye,
  heart: paintHeart,
  crack: paintCrack,
  scratch: paintScratch,
  plank: paintPlank,
  coil: paintCoil,
  shadow: paintShadow,
  feeler: paintFeeler,
  spout: paintSpout,
  star: paintStar,
  cork: paintCork,
  disc: paintDisc,
  breach: paintBreach,
  rim: paintRim,
  hole: paintHole,
  hoop: paintHoopRing,
  cuckoo: paintCuckoo(false),
  cuckooCall: paintCuckoo(true),
  door: paintDoor,
};

/** The number of a picture on its sheet. */
export const frameOf = (look: SmallPicture): number => SMALL.indexOf(look);
export const bigFrameOf = (look: BigPicture): number => BIG.indexOf(look);

/** Paints the pictures side by side. `size`: the pixels of one picture. */
export function paintDeathwatchSheet(
  looks: readonly (SmallPicture | BigPicture)[],
  size: number,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size * looks.length;
  canvas.height = size;
  const context = context2d(canvas);
  looks.forEach((look, index) => {
    const part = WHOLE.has(look) ? 1 : FILLS;
    context.save();
    context.setTransform(1, 0, 0, 1, index * size, 0);
    context.beginPath();
    context.rect(0, 0, size, size);
    context.clip();
    context.translate(size / 2, size / 2);
    context.scale((size / 2) * part, (size / 2) * part);
    context.lineJoin = "round";
    context.lineCap = "round";
    PAINTS[look](context);
    context.restore();
  });
  return canvas;
}
