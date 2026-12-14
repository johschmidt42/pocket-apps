import type { CaddisLook } from "../content/caddis.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { context2d, fill, glow, stroke, traceBlob, traceOval } from "./paint-canvas.ts";
import type { Point } from "../sim/enemy-helpers.ts";

/**
 * The pictures of the Master Builder (`caddis-view.ts`), painted one time: the pieces of its house, the things that it
 * throws, its soft body, its hats, its cocoon and the small caddisfly. They lie side by side on two sheets: the small
 * pictures and the big ones. Each picture fills a square from -1 to 1 with (0, 0) in its middle. The light comes from the
 * upper left.
 */

/** The small pictures, in their order on the sheet. */
export const SMALL = [
  "pebble",
  "slate",
  "speckle",
  "ram",
  "pond",
  "twig",
  "sand",
  "button",
  "coin",
  "marble",
  "glass",
  "cap",
  "lead",
  "hole",
  "mortar",
  "segment",
  "tail",
  "thread",
  "mouth",
  "shadow",
  "dot",
  "ring",
  "lane",
  "dark",
] as const;
export type SmallPicture = (typeof SMALL)[number];
/** The big pictures, in their order on the sheet. */
export const BIG = [
  "button",
  "cap",
  "shell",
  "cocoon",
  "fly",
  "flyUp",
  "flyDown",
  "net",
  "stone",
] as const;
export type BigPicture = (typeof BIG)[number];

/** A thing fills this part of its square. The rest is for its pink glow. */
export const FILLS = 0.74;

const LINE = "#231712";
type Paint = (context: CanvasRenderingContext2D) => void;

/** The corners of a stone: a circle with a hand that shakes. */
function stone(seed: number, wide: number, high: number, rough: number, corners = 9): Point[] {
  const random = cosmeticRandom(seed);
  return Array.from({ length: corners }, (_, index) => {
    const angle = ((index + (random() - 0.5) * 0.5) / corners) * 2 * Math.PI;
    const far = 1 - rough * random();
    return { x: Math.cos(angle) * wide * far, y: Math.sin(angle) * high * far };
  });
}

/** Paints inside a shape only. */
function inside(context: CanvasRenderingContext2D, trace: () => void, paint: () => void): void {
  context.save();
  context.beginPath();
  trace();
  context.clip();
  paint();
  context.restore();
}

/** A round stone with a thick line, a lit side, a dark foot and grains. */
function paintStone(
  seed: number,
  colors: { base: string; light: string; dark: string; grain: string },
  more?: Paint,
): Paint {
  return (context) => {
    const corners = stone(seed, 0.84, 0.8, 0.13);
    const trace = () => {
      traceBlob(context, corners, 0);
    };
    stroke(context, LINE, 0.17, trace);
    fill(context, colors.base, trace);
    inside(context, trace, () => {
      fill(
        context,
        glow(context, { x: -0.28, y: -0.32 }, 0.45, 1.35, ["rgba(0,0,0,0)", colors.dark]),
        () => {
          context.rect(-1, -1, 2, 2);
        },
      );
      fill(context, colors.light, () => {
        traceOval(context, { x: -0.22, y: -0.3 }, 0.46, 0.3, -0.6, 0);
      });
      const random = cosmeticRandom(seed + 5);
      for (let grain = 0; grain < 15; grain++) {
        fill(context, colors.grain, () => {
          const at = { x: random() * 1.6 - 0.8, y: random() * 1.6 - 0.8 };
          traceOval(context, at, 0.02 + random() * 0.045, 0.02 + random() * 0.03, random() * 3, 0);
        });
      }
      more?.(context);
    });
    fill(context, "rgba(255,255,255,0.75)", () => {
      traceOval(context, { x: -0.36, y: -0.44 }, 0.15, 0.07, -0.6, 0);
    });
  };
}

/** A flat stone with broken edges and layers. It skips well. */
const paintSlate: Paint = (context) => {
  const corners: Point[] = [
    { x: -0.86, y: -0.2 },
    { x: -0.42, y: -0.72 },
    { x: 0.3, y: -0.66 },
    { x: 0.84, y: -0.28 },
    { x: 0.78, y: 0.34 },
    { x: 0.2, y: 0.7 },
    { x: -0.56, y: 0.58 },
  ];
  const trace = () => {
    corners.forEach(({ x, y }, index) => {
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.closePath();
  };
  stroke(context, LINE, 0.19, trace);
  fill(context, "#5d7186", trace);
  inside(context, trace, () => {
    fill(context, "#3f5064", () => {
      context.moveTo(1, 0);
      context.lineTo(0.5, 0.36);
      context.lineTo(-0.6, 0.4);
      context.lineTo(-1, 1);
      context.lineTo(1, 1);
    });
    fill(context, "#8aa2b8", () => {
      context.moveTo(-0.8, -0.18);
      context.lineTo(-0.4, -0.62);
      context.lineTo(0.28, -0.58);
      context.lineTo(0.42, -0.34);
      context.lineTo(-0.3, -0.2);
      context.closePath();
    });
    stroke(context, "rgba(24,32,44,0.6)", 0.04, () => {
      context.moveTo(-0.62, 0.16);
      context.lineTo(0.1, 0.06);
      context.lineTo(0.72, -0.1);
      context.moveTo(-0.2, 0.52);
      context.lineTo(0.3, 0.46);
    });
  });
  stroke(context, "rgba(235,245,255,0.8)", 0.05, () => {
    context.moveTo(-0.66, -0.3);
    context.lineTo(-0.38, -0.58);
    context.lineTo(0.06, -0.55);
  });
};

/** A spiral line, from its middle out. */
function spiral(context: CanvasRenderingContext2D, turns: number, reach: number, start = 0): void {
  const steps = Math.round(turns * 26);
  for (let step = 0; step <= steps; step++) {
    const part = step / steps;
    const angle = start + part * turns * 2 * Math.PI;
    const far = reach * part ** 0.9;
    const x = Math.cos(angle) * far;
    const y = Math.sin(angle) * far;
    if (step === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
}

/** The flat spiral shell of a ram's horn snail, from above. */
function paintRam(base: string, light: string, dark: string, turns: number): Paint {
  return (context) => {
    const trace = () => {
      traceOval(context, { x: 0, y: 0 }, 0.84, 0.8, 0.3, 0);
    };
    // Its mouth stands out at the side.
    const lip = () => {
      traceOval(context, { x: 0.6, y: 0.42 }, 0.36, 0.28, 0.9, 0);
    };
    stroke(context, LINE, 0.17, trace);
    stroke(context, LINE, 0.17, lip);
    fill(context, dark, lip);
    fill(context, base, trace);
    inside(context, trace, () => {
      fill(
        context,
        glow(context, { x: 0.16, y: 0.2 }, 0.3, 1, ["rgba(0,0,0,0)", "rgba(30,10,4,0.62)"]),
        () => {
          context.rect(-1, -1, 2, 2);
        },
      );
      stroke(context, light, 0.13, () => {
        spiral(context, turns, 0.7, 0.6);
      });
      stroke(context, LINE, 0.065, () => {
        spiral(context, turns, 0.86, 0.95);
      });
      // Growth lines across the last turn.
      stroke(context, "rgba(40,16,6,0.4)", 0.03, () => {
        for (let line = 0; line < 22; line++) {
          const angle = (line / 22) * 2 * Math.PI;
          context.moveTo(Math.cos(angle) * 0.62, Math.sin(angle) * 0.62);
          context.lineTo(Math.cos(angle + 0.14) * 0.82, Math.sin(angle + 0.14) * 0.82);
        }
      });
    });
    fill(context, "rgba(255,255,255,0.8)", () => {
      traceOval(context, { x: -0.44, y: -0.42 }, 0.17, 0.075, -0.75, 0);
    });
  };
}

/** A pond snail: a pointed shell that lies on its side. */
const paintPond: Paint = (context) => {
  context.rotate(-0.5);
  const trace = () => {
    context.moveTo(-0.95, 0.06);
    context.bezierCurveTo(-0.5, -0.24, 0.05, -0.62, 0.5, -0.56);
    context.bezierCurveTo(0.98, -0.46, 0.98, 0.46, 0.5, 0.56);
    context.bezierCurveTo(0.05, 0.62, -0.5, 0.34, -0.95, 0.06);
  };
  stroke(context, LINE, 0.17, trace);
  fill(context, "#c08a4c", trace);
  inside(context, trace, () => {
    fill(context, "#8a5a2c", () => {
      traceOval(context, { x: 0, y: 0.62 }, 1, 0.42, -0.06, 0);
    });
    fill(context, "#e2b77a", () => {
      traceOval(context, { x: 0.12, y: -0.28 }, 0.6, 0.13, -0.16, 0);
    });
    stroke(context, "#4a2a12", 0.06, () => {
      for (const [x, high] of [
        [-0.62, 0.22],
        [-0.36, 0.34],
        [-0.04, 0.5],
      ] as const) {
        context.moveTo(x + 0.1, -high);
        context.quadraticCurveTo(x - 0.1, 0, x + 0.02, high);
      }
    });
    fill(context, "#3a1d10", () => {
      traceOval(context, { x: 0.56, y: 0.12 }, 0.2, 0.34, 0.25, 0);
    });
    stroke(context, "#f0d2a2", 0.05, () => {
      traceOval(context, { x: 0.56, y: 0.12 }, 0.24, 0.38, 0.25, 0);
    });
  });
  fill(context, "rgba(255,255,255,0.75)", () => {
    traceOval(context, { x: 0.18, y: -0.36 }, 0.2, 0.05, -0.1, 0);
  });
};

/** One stick: bark with a lit upper side, and light broken ends. */
function paintWood(
  context: CanvasRenderingContext2D,
  from: Point,
  to: Point,
  wide: number,
  colors: [string, string, string],
): void {
  const line = () => {
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
  };
  stroke(context, LINE, wide + 0.15, line);
  stroke(context, colors[0], wide, line);
  const up = wide * 0.22;
  stroke(context, colors[1], wide * 0.34, () => {
    context.moveTo(from.x, from.y - up);
    context.lineTo(to.x, to.y - up);
  });
  fill(context, colors[2], () => {
    traceOval(context, to, wide * 0.3, wide * 0.48, Math.atan2(to.y - from.y, to.x - from.x), 0);
  });
}

/** Three short sticks, side by side. */
const paintTwig: Paint = (context) => {
  const bark: [string, string, string] = ["#6b4a2c", "#9c7144", "#dcb98a"];
  paintWood(context, { x: -0.76, y: 0.5 }, { x: 0.78, y: 0.42 }, 0.34, [
    "#54381f",
    "#7d5934",
    "#cfa877",
  ]);
  paintWood(context, { x: -0.8, y: -0.5 }, { x: 0.66, y: -0.46 }, 0.32, bark);
  paintWood(context, { x: -0.7, y: 0 }, { x: 0.84, y: -0.04 }, 0.4, [
    "#7c5633",
    "#b08350",
    "#e8caa0",
  ]);
  // The silk that holds them together.
  stroke(context, "rgba(244,238,220,0.85)", 0.045, () => {
    for (const x of [-0.34, -0.26, 0.36, 0.43]) {
      context.moveTo(x, -0.68);
      context.quadraticCurveTo(x + 0.08, 0, x - 0.02, 0.68);
    }
  });
};

/** A patch of coarse sand in silk. */
const paintSand: Paint = (context) => {
  const random = cosmeticRandom(77);
  const trace = () => {
    traceBlob(context, stone(31, 0.78, 0.74, 0.2, 11), 0);
  };
  stroke(context, LINE, 0.14, trace);
  fill(context, "#a08a66", trace);
  inside(context, trace, () => {
    for (let grain = 0; grain < 60; grain++) {
      const at = { x: random() * 1.7 - 0.85, y: random() * 1.7 - 0.85 };
      const size = 0.06 + random() * 0.07;
      const color = ["#d9c7a0", "#8b7552", "#c4b08a", "#efe2c2", "#6f5c40"][grain % 5] ?? "#d9c7a0";
      fill(context, "rgba(40,28,18,0.5)", () => {
        traceOval(context, { x: at.x + 0.02, y: at.y + 0.03 }, size, size * 0.9, 0, 0);
      });
      fill(context, color, () => {
        traceOval(context, at, size, size * 0.85, random() * 3, 0);
      });
    }
  });
};

/** A big blue button with four holes and a bit of its thread. */
const paintButton: Paint = (context) => {
  const middle = { x: 0, y: 0 };
  const round = (far: number) => () => {
    traceOval(context, middle, far, far, 0, 0);
  };
  stroke(context, LINE, 0.15, round(0.86));
  fill(context, "#2f6fc4", round(0.86));
  fill(context, "#5f9ff0", () => {
    traceOval(context, { x: -0.05, y: -0.06 }, 0.8, 0.8, 0, 0);
  });
  fill(context, "#2b62ad", round(0.62));
  fill(
    context,
    glow(context, { x: -0.16, y: -0.2 }, 0, 0.75, ["#79b2f7", "#4585dc", "#2f68b8"]),
    round(0.57),
  );
  for (const [x, y] of [
    [-0.19, -0.19],
    [0.19, -0.19],
    [-0.19, 0.19],
    [0.19, 0.19],
  ] as const) {
    fill(context, "#0e2444", () => {
      traceOval(context, { x, y }, 0.1, 0.1, 0, 0);
    });
    stroke(context, "rgba(170,210,255,0.7)", 0.03, () => {
      context.arc(x, y, 0.11, 0.3, 2);
    });
  }
  // A rest of the thread, from its days on a coat.
  stroke(context, "#f4efe2", 0.06, () => {
    context.moveTo(-0.19, -0.19);
    context.lineTo(0.19, 0.19);
    context.quadraticCurveTo(0.36, 0.46, 0.2, 0.56);
  });
  stroke(context, "rgba(255,255,255,0.85)", 0.07, () => {
    context.arc(0, 0, 0.72, -2.6, -1.75);
  });
};

/** An old coin of dull silver. */
const paintCoin: Paint = (context) => {
  const round = (far: number) => () => {
    traceOval(context, { x: 0, y: 0 }, far, far, 0, 0);
  };
  stroke(context, LINE, 0.15, round(0.82));
  fill(context, "#8d979c", round(0.82));
  fill(
    context,
    glow(context, { x: -0.3, y: -0.35 }, 0.1, 1.25, ["#dfe6e8", "#9fa9ad", "#667074"]),
    round(0.74),
  );
  stroke(context, "rgba(50,60,66,0.75)", 0.045, round(0.63));
  // Small teeth on its rim.
  stroke(context, "rgba(50,60,66,0.6)", 0.035, () => {
    for (let tooth = 0; tooth < 30; tooth++) {
      const angle = (tooth / 30) * 2 * Math.PI;
      context.moveTo(Math.cos(angle) * 0.69, Math.sin(angle) * 0.69);
      context.lineTo(Math.cos(angle) * 0.77, Math.sin(angle) * 0.77);
    }
  });
  // An ear of grain and a "1".
  stroke(context, "#4c565c", 0.13, () => {
    context.moveTo(-0.12, -0.2);
    context.lineTo(0.06, -0.36);
    context.lineTo(0.06, 0.32);
    context.moveTo(-0.12, 0.34);
    context.lineTo(0.24, 0.34);
  });
  stroke(context, "rgba(240,248,250,0.8)", 0.035, () => {
    context.moveTo(0.01, -0.26);
    context.lineTo(0.01, 0.28);
  });
  fill(context, "rgba(70,110,90,0.4)", () => {
    traceOval(context, { x: 0.4, y: 0.42 }, 0.22, 0.14, -0.6, 0);
  });
  fill(context, "rgba(255,255,255,0.8)", () => {
    traceOval(context, { x: -0.42, y: -0.42 }, 0.16, 0.06, -0.75, 0);
  });
};

/** A glass marble with two bands of color in it. */
const paintMarble: Paint = (context) => {
  const round = () => {
    traceOval(context, { x: 0, y: 0 }, 0.84, 0.84, 0, 0);
  };
  stroke(context, LINE, 0.14, round);
  fill(
    context,
    glow(context, { x: 0.22, y: 0.26 }, 0, 1.1, ["#c9f2ea", "#7cc4c4", "#2c6a78"]),
    round,
  );
  inside(context, round, () => {
    context.rotate(-0.55);
    for (const [color, shift, wide] of [
      ["#f07f2c", -0.16, 0.2],
      ["#fff4dc", 0.02, 0.09],
      ["#2f55b8", 0.18, 0.2],
    ] as const) {
      stroke(context, color, wide, () => {
        context.moveTo(-0.95, shift * 0.2);
        context.bezierCurveTo(-0.4, shift * 3.2 - 0.3, 0.3, shift * 3.2 + 0.3, 0.95, shift * 0.2);
      });
    }
    context.rotate(0.55);
    fill(
      context,
      glow(context, { x: -0.12, y: -0.14 }, 0.5, 0.98, ["rgba(0,0,0,0)", "rgba(6,26,44,0.6)"]),
      () => {
        context.rect(-1, -1, 2, 2);
      },
    );
  });
  fill(context, "rgba(255,255,255,0.95)", () => {
    traceOval(context, { x: -0.34, y: -0.4 }, 0.2, 0.12, -0.7, 0);
  });
  stroke(context, "rgba(255,255,255,0.55)", 0.05, () => {
    context.arc(0, 0, 0.7, 0.5, 1.3);
  });
};

/** A shard of blue glass: the brook ground its edges round. */
const paintGlass: Paint = (context) => {
  const corners: Point[] = [
    { x: -0.98, y: 0.5 },
    { x: -0.5, y: -0.7 },
    { x: 0.2, y: -0.98 },
    { x: 1.02, y: 0.1 },
    { x: 0.52, y: 0.86 },
  ];
  const trace = () => {
    traceBlob(context, corners, 0);
  };
  stroke(context, LINE, 0.16, trace);
  fill(
    context,
    glow(context, { x: -0.1, y: 0.1 }, 0.1, 1.1, ["#8fd4ff", "#3f93e0", "#1d4ea6"]),
    trace,
  );
  inside(context, trace, () => {
    fill(context, "rgba(220,244,255,0.5)", () => {
      context.moveTo(-0.6, 0.3);
      context.lineTo(0, -0.8);
      context.lineTo(0.22, -0.7);
      context.lineTo(-0.36, 0.42);
    });
    fill(context, "rgba(10,36,96,0.4)", () => {
      context.moveTo(0.1, 0.9);
      context.lineTo(0.9, -0.1);
      context.lineTo(1, 1);
    });
  });
  stroke(context, "rgba(235,250,255,0.9)", 0.055, () => {
    context.moveTo(-0.6, 0.06);
    context.quadraticCurveTo(-0.42, -0.5, 0.02, -0.68);
  });
};

/** A green bottle cap from above, with its crimped rim and some rust. */
const paintCap: Paint = (context) => {
  const teeth = 21;
  const rim = () => {
    for (let step = 0; step <= teeth * 2; step++) {
      const angle = (step / (teeth * 2)) * 2 * Math.PI;
      const far = step % 2 === 0 ? 0.92 : 0.8;
      if (step === 0) context.moveTo(far, 0);
      else context.lineTo(Math.cos(angle) * far, Math.sin(angle) * far);
    }
    context.closePath();
  };
  const round = (far: number) => () => {
    traceOval(context, { x: 0, y: 0 }, far, far, 0, 0);
  };
  stroke(context, LINE, 0.12, rim);
  fill(context, "#1f6b3c", rim);
  stroke(context, "rgba(170,230,180,0.75)", 0.03, () => {
    for (let tooth = 0; tooth < teeth; tooth++) {
      const angle = (tooth / teeth) * 2 * Math.PI;
      context.moveTo(Math.cos(angle) * 0.72, Math.sin(angle) * 0.72);
      context.lineTo(Math.cos(angle) * 0.86, Math.sin(angle) * 0.86);
    }
  });
  fill(
    context,
    glow(context, { x: -0.2, y: -0.25 }, 0, 0.95, ["#5fc07a", "#37924f", "#1c6236"]),
    round(0.7),
  );
  stroke(context, "rgba(10,50,26,0.6)", 0.035, round(0.69));
  // A white leaf as its mark.
  stroke(context, "#f2f6e8", 0.055, round(0.5));
  fill(context, "#f2f6e8", () => {
    context.moveTo(-0.24, 0.26);
    context.bezierCurveTo(-0.38, -0.2, 0, -0.4, 0.3, -0.32);
    context.bezierCurveTo(0.34, 0.04, 0.14, 0.34, -0.24, 0.26);
  });
  stroke(context, "#2a7a44", 0.04, () => {
    context.moveTo(-0.3, 0.34);
    context.quadraticCurveTo(0, 0, 0.2, -0.22);
  });
  fill(context, "rgba(150,78,34,0.6)", () => {
    traceOval(context, { x: 0.5, y: 0.5 }, 0.2, 0.11, -0.7, 0);
    traceOval(context, { x: -0.62, y: 0.2 }, 0.08, 0.16, 0.2, 0);
  });
  stroke(context, "rgba(255,255,255,0.8)", 0.06, () => {
    context.arc(0, 0, 0.6, -2.7, -1.9);
  });
};

/** The lead of an angler: a heavy pear of dull gray metal with an eye of wire at its top. The thread runs through the eye. */
const paintLead: Paint = (context) => {
  const eye = () => {
    context.arc(0, -0.78, 0.15, 0, 2 * Math.PI);
  };
  stroke(context, LINE, 0.17, eye);
  stroke(context, "#c9a45a", 0.08, eye);
  const body = () => {
    context.moveTo(0, -0.68);
    context.bezierCurveTo(0.3, -0.62, 0.36, -0.36, 0.56, -0.16);
    context.bezierCurveTo(0.96, 0.24, 0.72, 0.94, 0, 0.94);
    context.bezierCurveTo(-0.72, 0.94, -0.96, 0.24, -0.56, -0.16);
    context.bezierCurveTo(-0.36, -0.36, -0.3, -0.62, 0, -0.68);
    context.closePath();
  };
  stroke(context, LINE, 0.1, body);
  fill(
    context,
    glow(context, { x: -0.26, y: 0.1 }, 0.05, 1.05, ["#c3ccd2", "#7d8a94", "#39434e"]),
    body,
  );
  inside(context, body, () => {
    // A ridge of the mold, dents and scratches of many stones.
    stroke(context, "rgba(24,30,38,0.4)", 0.045, () => {
      context.moveTo(0.1, -0.6);
      context.quadraticCurveTo(0.24, 0.2, 0.06, 0.94);
    });
    stroke(context, "rgba(224,232,236,0.55)", 0.035, () => {
      context.moveTo(-0.5, 0.52);
      context.lineTo(-0.2, 0.66);
      context.moveTo(0.3, 0.02);
      context.lineTo(0.52, 0.18);
      context.moveTo(0.34, 0.5);
      context.lineTo(0.5, 0.42);
    });
    fill(context, "rgba(30,36,44,0.4)", () => {
      traceOval(context, { x: 0.36, y: 0.66 }, 0.13, 0.08, -0.5, 0);
      traceOval(context, { x: -0.16, y: -0.3 }, 0.07, 0.05, 0.4, 0);
    });
    fill(context, "rgba(255,255,255,0.75)", () => {
      traceOval(context, { x: -0.36, y: 0.06 }, 0.11, 0.24, 0.35, 0);
    });
  });
};

const FLESH = { base: "#f3e6c6", light: "#fffaea", dark: "#cfae86", line: "#7a5238" };

/** A hole in the house: the silk is torn, and in the dark lies the soft body with its folds. */
const paintHole: Paint = (context) => {
  const random = cosmeticRandom(41);
  const corners = Array.from({ length: 18 }, (_, index) => {
    const angle = (index / 18) * 2 * Math.PI;
    const far = index % 2 === 0 ? 1 : 0.76 + random() * 0.1;
    return { x: Math.cos(angle) * far, y: Math.sin(angle) * far };
  });
  const rim = () => {
    corners.forEach(({ x, y }, index) => {
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.closePath();
  };
  stroke(context, "#d8ccae", 0.16, rim);
  fill(context, "#150c0a", rim);
  inside(context, rim, () => {
    const body = () => {
      traceOval(context, { x: 0, y: 0.06 }, 1.3, 0.56, 0, 0);
    };
    stroke(context, "#4a2c1e", 0.1, body);
    fill(
      context,
      glow(context, { x: 0, y: -0.16 }, 0.1, 0.9, [FLESH.light, "#f6d9b4", "#c48d62"]),
      body,
    );
    stroke(context, "rgba(132,78,50,0.85)", 0.07, () => {
      context.moveTo(-0.36, -0.5);
      context.quadraticCurveTo(-0.2, 0.06, -0.36, 0.62);
      context.moveTo(0.3, -0.5);
      context.quadraticCurveTo(0.46, 0.06, 0.3, 0.62);
    });
    fill(context, "rgba(255,255,255,0.9)", () => {
      traceOval(context, { x: -0.02, y: -0.24 }, 0.2, 0.07, 0, 0);
    });
    // The shade of the rim on it.
    stroke(context, "rgba(20,10,8,0.55)", 0.24, rim);
  });
};

/** The wall between the pieces: silk with small gravel in it. */
const paintMortar: Paint = (context) => {
  const random = cosmeticRandom(19);
  const trace = () => {
    context.roundRect(-0.98, -0.94, 1.96, 1.88, 0.3);
  };
  stroke(context, LINE, 0.08, trace);
  fill(context, "#6d5b45", trace);
  inside(context, trace, () => {
    for (let grain = 0; grain < 95; grain++) {
      const at = { x: random() * 2 - 1, y: random() * 2 - 1 };
      const size = 0.05 + random() * 0.1;
      const color = ["#9c8766", "#584733", "#b9a37c", "#7f8a86", "#46382a"][grain % 5] ?? "#9c8766";
      fill(context, "rgba(26,18,12,0.65)", () => {
        traceOval(context, { x: at.x + 0.02, y: at.y + 0.035 }, size * 1.05, size * 0.95, 0, 0);
      });
      fill(context, color, () => {
        traceOval(context, at, size, size * 0.82, random() * 3, 0);
      });
    }
    stroke(context, "rgba(236,226,200,0.35)", 0.03, () => {
      for (let line = 0; line < 8; line++) {
        context.moveTo(-1, random() * 2 - 1);
        context.lineTo(1, random() * 2 - 1);
      }
    });
  });
};

/** The gills at the sides of a part of its soft body: small white feathers. */
function paintGills(context: CanvasRenderingContext2D, side: number): void {
  for (const [x, lean] of [
    [-0.26, -0.22],
    [0, 0],
    [0.26, 0.22],
  ] as const) {
    const end = { x: x + lean + 0.16, y: side * 0.97 };
    stroke(context, LINE, 0.13, () => {
      context.moveTo(x, side * 0.5);
      context.quadraticCurveTo(x + lean * 0.4, side * 0.8, end.x, end.y * 0.95);
    });
    stroke(context, "#d9f0ea", 0.065, () => {
      context.moveTo(x, side * 0.5);
      context.quadraticCurveTo(x + lean * 0.4, side * 0.8, end.x, end.y * 0.95);
    });
  }
}

/** A part of its soft body: pale, with a fold and gills. Its head is at +x. */
const paintSegment: Paint = (context) => {
  paintGills(context, -1);
  paintGills(context, 1);
  const trace = () => {
    traceOval(context, { x: 0, y: 0 }, 0.72, 0.64, 0, 0);
  };
  stroke(context, LINE, 0.15, trace);
  fill(
    context,
    glow(context, { x: -0.06, y: -0.2 }, 0.1, 0.85, [FLESH.light, FLESH.base, FLESH.dark]),
    trace,
  );
  inside(context, trace, () => {
    stroke(context, "rgba(160,108,76,0.7)", 0.06, () => {
      context.moveTo(-0.34, -0.62);
      context.quadraticCurveTo(-0.16, 0, -0.34, 0.62);
    });
    fill(context, "rgba(190,140,104,0.45)", () => {
      traceOval(context, { x: 0.16, y: -0.02 }, 0.12, 0.2, 0, 0);
    });
  });
  fill(context, "rgba(255,255,255,0.85)", () => {
    traceOval(context, { x: 0.06, y: -0.36 }, 0.24, 0.08, 0, 0);
  });
};

/** The last part of its body, with the two hooks that hold it in its house. */
const paintTail: Paint = (context) => {
  for (const side of [-1, 1]) {
    stroke(context, LINE, 0.2, () => {
      context.moveTo(-0.4, side * 0.3);
      context.quadraticCurveTo(-0.95, side * 0.34, -0.84, side * 0.76);
    });
    stroke(context, "#8a5a34", 0.085, () => {
      context.moveTo(-0.4, side * 0.3);
      context.quadraticCurveTo(-0.95, side * 0.34, -0.84, side * 0.76);
    });
  }
  const trace = () => {
    traceOval(context, { x: 0.12, y: 0 }, 0.68, 0.54, 0, 0);
  };
  stroke(context, LINE, 0.15, trace);
  fill(
    context,
    glow(context, { x: 0.1, y: -0.16 }, 0.1, 0.8, [FLESH.light, FLESH.base, FLESH.dark]),
    trace,
  );
  fill(context, "rgba(96,60,36,0.85)", () => {
    traceOval(context, { x: -0.28, y: 0 }, 0.16, 0.24, 0, 0);
  });
  fill(context, "rgba(255,255,255,0.85)", () => {
    traceOval(context, { x: 0.16, y: -0.3 }, 0.22, 0.07, 0, 0);
  });
};

/** A thread of silk along x. */
const paintThread: Paint = (context) => {
  stroke(context, "rgba(250,246,230,0.95)", 0.5, () => {
    context.moveTo(-1, 0);
    context.lineTo(1, 0);
  });
};

/** The dark opening of the house, with a rim of small stones. Its head comes out at +x. */
const paintMouth: Paint = (context) => {
  stroke(context, LINE, 0.1, () => {
    traceOval(context, { x: 0, y: 0 }, 0.56, 0.92, 0, 0);
  });
  fill(context, "#120b09", () => {
    traceOval(context, { x: 0, y: 0 }, 0.56, 0.92, 0, 0);
  });
  for (let index = 0; index < 13; index++) {
    const angle = (index / 13) * 2 * Math.PI;
    const at = { x: Math.cos(angle) * 0.52, y: Math.sin(angle) * 0.86 };
    const color = ["#9c8766", "#6f7f8c", "#b9a37c", "#7a5a3a"][index % 4] ?? "#9c8766";
    fill(context, LINE, () => {
      traceOval(context, at, 0.15, 0.15, 0, 0);
    });
    fill(context, color, () => {
      traceOval(context, at, 0.105, 0.105, 0, 0);
    });
    fill(context, "rgba(255,255,255,0.5)", () => {
      traceOval(context, { x: at.x - 0.03, y: at.y - 0.04 }, 0.035, 0.025, 0, 0);
    });
  }
};

/** A soft shadow on the water. */
const paintShadow: Paint = (context) => {
  fill(
    context,
    glow(context, { x: 0, y: 0 }, 0.1, 1, [
      "rgba(4,16,20,0.9)",
      "rgba(4,16,20,0.75)",
      "rgba(4,16,20,0)",
    ]),
    () => {
      traceOval(context, { x: 0, y: 0 }, 1, 1, 0, 0);
    },
  );
};

/** The pink of all enemy danger (see `drops-view.ts`). */
const PINK = "#ff2e88";

/** A dot of a way that shows before it comes. */
const paintDot: Paint = (context) => {
  fill(context, "rgba(40,4,20,0.6)", () => {
    traceOval(context, { x: 0, y: 0 }, 0.96, 0.96, 0, 0);
  });
  fill(context, PINK, () => {
    traceOval(context, { x: 0, y: 0 }, 0.74, 0.74, 0, 0);
  });
  fill(context, "#ffc2dc", () => {
    traceOval(context, { x: -0.16, y: -0.18 }, 0.3, 0.26, 0, 0);
  });
};

/** A ring on the water where something lands: painted by hand, not as a circle. */
const paintRing: Paint = (context) => {
  const random = cosmeticRandom(8);
  const corners = (far: number) =>
    Array.from({ length: 14 }, (_, index) => {
      const angle = (index / 14) * 2 * Math.PI;
      const reach = far * (1 - 0.07 * random());
      return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach };
    });
  const outer = corners(0.92);
  fill(context, "rgba(60,4,30,0.34)", () => {
    traceBlob(context, outer, 0);
  });
  stroke(context, "rgba(40,4,20,0.55)", 0.2, () => {
    traceBlob(context, outer, 0);
  });
  stroke(context, PINK, 0.12, () => {
    traceBlob(context, outer, 0);
  });
  stroke(context, "rgba(255,150,195,0.8)", 0.05, () => {
    traceBlob(context, corners(0.56), 0);
  });
};

/** The outline of the house: it lies under its wall. */
const paintDark: Paint = (context) => {
  fill(context, LINE, () => {
    context.roundRect(-1, -1, 2, 2, 0.3);
  });
};

/** A lane on the water along x: dark, with pink sides. */
const paintLane: Paint = (context) => {
  fill(context, "rgba(44,4,24,0.75)", () => {
    context.rect(-1, -1, 2, 2);
  });
  fill(context, PINK, () => {
    context.rect(-1, -1, 2, 0.07);
    context.rect(-1, 0.93, 2, 0.07);
  });
};

/** Its cocoon: it wrapped itself in white silk. */
const paintCocoon: Paint = (context) => {
  const trace = () => {
    traceOval(context, { x: 0, y: 0 }, 0.92, 0.54, 0, 0);
  };
  stroke(context, LINE, 0.07, trace);
  fill(
    context,
    glow(context, { x: -0.14, y: -0.18 }, 0.1, 1, ["#fffdf4", "#ece2cb", "#a8967a"]),
    trace,
  );
  inside(context, trace, () => {
    const random = cosmeticRandom(3);
    for (let line = 0; line < 44; line++) {
      const light = line % 3 === 0;
      stroke(context, light ? "rgba(255,255,255,0.9)" : "rgba(140,118,90,0.42)", 0.018, () => {
        const x = random() * 2.4 - 1.2;
        const lean = (random() - 0.5) * 0.9;
        context.moveTo(x, -0.6);
        context.quadraticCurveTo(x + 0.2 + lean * 0.3, 0, x + lean, 0.6);
      });
    }
    // Two eyes shut in it.
    stroke(context, "rgba(70,44,28,0.7)", 0.035, () => {
      context.arc(0.5, -0.16, 0.1, -1.2, 1.2);
      context.moveTo(0.58, 0.24);
      context.arc(0.5, 0.16, 0.1, 0.9, -1.2, true);
    });
  });
};

const WING = { base: "#8f6a42", light: "#c69d68", dark: "#543819" };

/** A wing of the caddisfly with its veins and spots. Its root is at (0, 0), its tip at +y. */
function paintWing(context: CanvasRenderingContext2D, long: number, wide: number): void {
  const trace = () => {
    context.moveTo(0, -0.04);
    context.bezierCurveTo(wide, long * 0.1, wide * 1.15, long * 0.7, wide * 0.6, long);
    context.bezierCurveTo(wide * 0.1, long * 1.04, -0.08, long * 0.6, 0, -0.04);
  };
  stroke(context, LINE, 0.07, trace);
  fill(context, WING.base, trace);
  inside(context, trace, () => {
    fill(context, WING.light, () => {
      traceOval(context, { x: wide * 0.36, y: long * 0.4 }, wide * 0.28, long * 0.36, -0.12, 0);
    });
    stroke(context, WING.dark, 0.025, () => {
      for (const part of [0.15, 0.4, 0.65, 0.9]) {
        context.moveTo(0.02, 0);
        context.quadraticCurveTo(wide * part * 1.2, long * 0.5, wide * part * 0.8, long * 1.02);
      }
    });
    fill(context, WING.dark, () => {
      traceOval(context, { x: wide * 0.7, y: long * 0.62 }, 0.05, 0.08, 0, 0);
      traceOval(context, { x: wide * 0.34, y: long * 0.82 }, 0.06, 0.05, 0, 0);
      traceOval(context, { x: wide * 0.62, y: long * 0.3 }, 0.04, 0.05, 0, 0);
    });
  });
}

/** The small plain caddisfly: long feelers, two shy eyes. Its head is at -y (up in the picture). `open`: its wings. */
function paintFly(open: number): Paint {
  return (context) => {
    const legs = () => {
      for (const side of [-1, 1]) {
        for (const [y, far] of [
          [-0.28, -0.46],
          [-0.12, -0.02],
          [0.02, 0.36],
        ] as const) {
          context.moveTo(side * 0.08, y);
          context.lineTo(side * 0.3, y + (far - y) * 0.4);
          context.lineTo(side * 0.4, far);
        }
      }
    };
    stroke(context, LINE, 0.075, legs);
    stroke(context, "#a37b4c", 0.035, legs);
    const feelers = () => {
      for (const side of [-1, 1]) {
        context.moveTo(side * 0.05, -0.5);
        context.quadraticCurveTo(side * 0.14, -0.84, side * 0.44, -0.97);
      }
    };
    stroke(context, LINE, 0.06, feelers);
    stroke(context, "#b58a55", 0.026, feelers);
    fill(context, LINE, () => {
      traceOval(context, { x: 0, y: 0.1 }, 0.16, 0.5, 0, 0);
    });
    fill(context, "#a07a4a", () => {
      traceOval(context, { x: 0, y: 0.1 }, 0.11, 0.45, 0, 0);
    });
    for (const side of [-1, 1]) {
      context.save();
      context.scale(side, 1);
      context.translate(0.03, -0.24);
      context.rotate(-open);
      paintWing(context, 1.02, 0.3 + open * 0.12);
      context.restore();
    }
    const head = () => {
      traceOval(context, { x: 0, y: -0.4 }, 0.17, 0.15, 0, 0);
    };
    stroke(context, LINE, 0.07, head);
    fill(context, "#8a6238", head);
    for (const side of [-1, 1]) {
      fill(context, LINE, () => {
        traceOval(context, { x: side * 0.13, y: -0.45 }, 0.095, 0.1, 0, 0);
      });
      fill(context, "#fffdf2", () => {
        traceOval(context, { x: side * 0.13, y: -0.45 }, 0.072, 0.078, 0, 0);
      });
      fill(context, "#14141a", () => {
        traceOval(context, { x: side * 0.12, y: -0.475 }, 0.038, 0.042, 0, 0);
      });
    }
  };
}

/** One piece of its net: threads in wide meshes that sag in the current. Its neighbors go on at both sides. */
const paintNet: Paint = (context) => {
  const draw = (color: string, wide: number, move: number) => {
    stroke(context, color, wide, () => {
      // The two ropes that hold it.
      context.moveTo(-1, -0.78 + move);
      context.quadraticCurveTo(0, -0.66 + move, 1, -0.78 + move);
      context.moveTo(-1, 0.78 + move);
      context.quadraticCurveTo(0, 0.92 + move, 1, 0.78 + move);
    });
    stroke(context, color, wide * 0.6, () => {
      for (let line = 0; line < 5; line++) {
        const x = -1 + (line / 4) * 2;
        context.moveTo(x, -0.76 + move);
        context.quadraticCurveTo(x + 0.42, 0, x + 0.02, 0.84 + move);
        context.moveTo(x, -0.76 + move);
        context.quadraticCurveTo(x - 0.42, 0, x - 0.02, 0.84 + move);
      }
      for (const y of [-0.38, 0.04, 0.46]) {
        context.moveTo(-1, y + move);
        context.quadraticCurveTo(0, y + 0.12 + move, 1, y + move);
      }
    });
  };
  fill(context, "rgba(225,240,236,0.14)", () => {
    context.rect(-1, -0.72, 2, 1.52);
  });
  draw("rgba(12,26,30,0.6)", 0.1, 0.05);
  draw("#f6f3e4", 0.066, 0);
  fill(context, "#ffffff", () => {
    for (const [x, y] of [
      [-0.5, -0.34],
      [0.48, 0.1],
      [0.02, 0.5],
      [0.5, -0.66],
    ] as const)
      traceOval(context, { x, y }, 0.05, 0.05, 0, 0);
  });
};

const PAINTS: Record<SmallPicture | BigPicture, Paint> = {
  pebble: paintStone(3, {
    base: "#b3a58c",
    light: "#d8ccb2",
    dark: "rgba(70,54,40,0.85)",
    grain: "rgba(90,74,58,0.55)",
  }),
  slate: paintSlate,
  speckle: paintStone(
    12,
    { base: "#8e4a36", light: "#b8705a", dark: "rgba(50,18,14,0.85)", grain: "#f0ddc8" },
    (context) => {
      stroke(context, "#f4e8d8", 0.1, () => {
        context.moveTo(-0.9, 0.3);
        context.quadraticCurveTo(-0.1, 0.02, 0.9, -0.36);
      });
    },
  ),
  ram: paintRam("#a8683a", "#d99c62", "#4a2412", 2.3),
  pond: paintPond,
  twig: paintTwig,
  sand: paintSand,
  button: paintButton,
  coin: paintCoin,
  marble: paintMarble,
  glass: paintGlass,
  cap: paintCap,
  lead: paintLead,
  hole: paintHole,
  mortar: paintMortar,
  segment: paintSegment,
  tail: paintTail,
  thread: paintThread,
  mouth: paintMouth,
  shadow: paintShadow,
  dot: paintDot,
  ring: paintRing,
  lane: paintLane,
  dark: paintDark,
  shell: paintRam("#b97842", "#f0c084", "#4a2412", 3.1),
  cocoon: paintCocoon,
  fly: paintFly(0.1),
  flyUp: paintFly(1.25),
  flyDown: paintFly(2),
  net: paintNet,
  stone: paintStone(23, {
    base: "#7f8c88",
    light: "#b4c2ba",
    dark: "rgba(24,38,40,0.9)",
    grain: "rgba(40,60,50,0.6)",
  }),
};

/** The pictures that fill their whole square: they have no glow, and some go on at their sides. */
const WHOLE: ReadonlySet<SmallPicture | BigPicture> = new Set([
  "net",
  "mortar",
  "thread",
  "lane",
  "shadow",
  "dark",
]);

/** The number of a thing on the small sheet. */
export const frameOf = (look: CaddisLook | SmallPicture): number => SMALL.indexOf(look);
export const bigFrameOf = (look: BigPicture): number => BIG.indexOf(look);

/** Paints the pictures side by side. `size`: the pixels of one picture. */
export function paintSheet(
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
