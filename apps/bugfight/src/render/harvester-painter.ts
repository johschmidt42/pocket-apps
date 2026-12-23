import { HARVESTER } from "../content/harvester.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  bevel,
  dropShade,
  HARVESTER_TONES as TONES,
  knob,
  pit,
  plate,
  softSpot,
  traceBox,
  tube,
  wear,
  type Context,
  type Random,
} from "./harvester-kit.ts";
import { FULL } from "./paint-canvas.ts";
import { between, hsl, toneColor } from "./paint-shapes.ts";

/**
 * The large pictures of the harvester from above, each painted one time: its body from the feeder to the spreaders, its
 * header with the trough and the knives, one bar and the shaft of its reel, the pipe of its tank, its wiper, the mark of
 * the wiper, the stubble behind it, and the sign with the goal. In all of them, y goes down to the rear of the machine.
 * `harvester-view.ts` draws them.
 */

/** The body: its width and its first and last place behind the axis of the reel, with room for its shade. */
export const BODY = { wide: 1330, from: 100, to: 2640, scale: 1.1 };
/** The header: the full width of the field and more. */
export const HEADER = { wide: 1760, from: -150, to: 210, scale: 1.15 };
/** One bar of the reel. The second frame of its sheet is the shaft. */
export const BAR = { wide: 1720, high: 60 };
export const STUBBLE = { side: 512 };
export const PIPE = { long: 460, high: 130, hub: 40 };
export const WIPER = { long: 720, high: 90, hub: 40 };
export const SIGN = { wide: 230, high: 84, scale: 1.6 };

/** A sunflower seed: a dark drop with pale stripes. */
export function paintSeed(context: Context, long: number, turn: number, light = 0): void {
  context.save();
  context.rotate(turn);
  context.beginPath();
  context.moveTo(0, -long);
  context.quadraticCurveTo(long * 0.62, -long * 0.1, long * 0.34, long * 0.7);
  context.quadraticCurveTo(0, long * 1.05, -long * 0.34, long * 0.7);
  context.quadraticCurveTo(-long * 0.62, -long * 0.1, 0, -long);
  context.fillStyle = hsl(28, 18, 14 + light);
  context.fill();
  context.strokeStyle = hsl(40, 24, 56 + light, 0.75);
  context.lineWidth = Math.max(long * 0.11, 0.8);
  for (const side of [-0.24, 0.06, 0.3]) {
    context.beginPath();
    context.moveTo(side * long * 0.4, -long * 0.72);
    context.quadraticCurveTo(side * long * 1.25, 0, side * long * 0.8, long * 0.72);
    context.stroke();
  }
  context.restore();
}

/** Bolts in a row along the edge of a plate. */
function rivets(context: Context, from: number, to: number, y: number, count: number): void {
  for (let index = 0; index < count; index++)
    knob(context, from + ((to - from) * index) / (count - 1), y, 5.5, TONES.steel, 3);
}

/** The socket of a fuse: a black and yellow plate that the player sees from afar. The fuse itself is a sprite. */
function socket(context: Context, random: Random, x: number, y: number): void {
  const box = { x, y, wide: 122, high: 122, round: 16 };
  plate(context, random, box, TONES.dark, { lift: 12, edge: 8, worn: 0.3 });
  context.save();
  traceBox(context, { ...box, wide: 112, high: 112, round: 12 });
  context.clip();
  context.lineWidth = 15;
  context.strokeStyle = toneColor({ hue: 44, saturation: 62, lightness: 46 }, 0, 0.92);
  for (let index = -5; index < 6; index++) {
    context.beginPath();
    context.moveTo(x + index * 34 - 70, y + 70);
    context.lineTo(x + index * 34 + 70, y - 70);
    context.stroke();
  }
  context.restore();
  wear(
    context,
    random,
    () => {
      traceBox(context, box);
    },
    box,
    0.8,
  );
  pit(context, { x, y, wide: 84, high: 84, round: 40 });
}

/** The feeder: the sloping box that takes the harvest from the header up into the machine, and its two lifters. */
function feeder(context: Context, random: Random): void {
  plate(context, random, { x: 0, y: 275, wide: 390, high: 350, round: 22 }, TONES.deepRed, {
    lift: 26,
  });
  for (let index = 0; index < 5; index++)
    tube(context, { x: 0, y: 150 + index * 58, wide: 330, high: 17, round: 8 }, TONES.red, {
      lift: 5,
    });
  for (const side of [-1, 1]) {
    tube(context, { x: side * 235, y: 250, wide: 34, high: 260, round: 14 }, TONES.dark, {
      along: "y",
    });
    tube(context, { x: side * 235, y: 170, wide: 18, high: 160, round: 8 }, TONES.steel, {
      along: "y",
      lift: 0,
    });
  }
}

/** The front tyres under their fenders, and the small ones at the rear. Their lugs are sprites: they turn. */
function tyres(context: Context, random: Random): void {
  for (const side of [-1, 1]) {
    const big = { x: side * 545, y: 760, wide: 176, high: 480, round: 54 };
    plate(
      context,
      random,
      big,
      { hue: 30, saturation: 8, lightness: 13 },
      { lift: 26, edge: 34, worn: 0.6 },
    );
    const small = { x: side * 505, y: 2160, wide: 128, high: 300, round: 44 };
    plate(
      context,
      random,
      small,
      { hue: 30, saturation: 8, lightness: 13 },
      { lift: 22, edge: 26, worn: 0.6 },
    );
  }
}

/** The cab: a bubble of glass in front, and a pale roof with its lamps. The driver under the glass is a sprite. */
function cab(context: Context, random: Random): void {
  const front = { x: 0, y: 545, wide: 520, high: 250, round: 90 };
  plate(context, random, { x: 0, y: 640, wide: 580, high: 470, round: 70 }, TONES.deepRed, {
    lift: 34,
  });
  // The room under the glass: dark, with a seat and the wheel.
  pit(context, front, 0.95);
  plate(
    context,
    random,
    { x: 0, y: 612, wide: 150, high: 96, round: 34 },
    { hue: 24, saturation: 26, lightness: 20 },
    { lift: 8 },
  );
  context.strokeStyle = toneColor(TONES.steel, -14);
  context.lineWidth = 11;
  context.beginPath();
  context.ellipse(0, 505, 62, 46, 0, 0, FULL);
  context.stroke();
  context.lineWidth = 7;
  context.beginPath();
  context.moveTo(-58, 505);
  context.lineTo(58, 505);
  context.moveTo(0, 505);
  context.lineTo(0, 548);
  context.stroke();
  // The roof.
  plate(context, random, { x: 0, y: 762, wide: 560, high: 250, round: 40 }, TONES.cream, {
    lift: 24,
    edge: 14,
  });
  for (const x of [-190, -95, 0])
    tube(context, { x, y: 775, wide: 16, high: 170, round: 8 }, TONES.cream, {
      along: "y",
      lift: 3,
    });
  // The lamps in a row at the front edge of the roof.
  for (const x of [-222, -132, 132, 222]) {
    knob(context, x, 654, 27, TONES.dark, 8);
    softSpot(context, x - 2, 652, 20, [
      [0, "rgba(255, 238, 190, 0.95)"],
      [0.6, "rgba(236, 206, 140, 0.8)"],
      [1, "rgba(150, 110, 60, 0.2)"],
    ]);
  }
}

/** The glass over the driver: a pale film with two broad reflections. It lies over the sprite of the driver. */
export function paintGlass(): HTMLCanvasElement {
  return canvasOf(540, 270, 1, (context) => {
    const box = { x: 0, y: 0, wide: 520, high: 250, round: 90 };
    const trace = () => {
      traceBox(context, box);
    };
    const film = context.createLinearGradient(-240, -120, 220, 120);
    film.addColorStop(0, "rgba(226, 232, 214, 0.42)");
    film.addColorStop(0.5, "rgba(170, 186, 168, 0.12)");
    film.addColorStop(1, "rgba(60, 60, 44, 0.3)");
    context.fillStyle = film;
    trace();
    context.fill();
    context.save();
    trace();
    context.clip();
    for (const [x, wide, alpha] of [
      [-150, 74, 0.3],
      [-54, 26, 0.24],
    ] as const) {
      const soft = context.createLinearGradient(0, -120, 0, 120);
      soft.addColorStop(0, `rgba(255, 250, 230, ${String(alpha)})`);
      soft.addColorStop(1, "rgba(255, 250, 230, 0)");
      context.fillStyle = soft;
      context.beginPath();
      context.moveTo(x + 70, -130);
      context.lineTo(x + 70 + wide, -130);
      context.lineTo(x + wide - 60, 130);
      context.lineTo(x - 60, 130);
      context.fill();
    }
    context.restore();
    bevel(context, trace, 12, 0.9);
  });
}

/** The open tank, full of sunflower seeds, with the screw that takes them out and the hub of the pipe. */
function tank(context: Context, random: Random): void {
  plate(context, random, { x: 0, y: 1160, wide: 880, high: 580, round: 40 }, TONES.red, {
    lift: 34,
    edge: 16,
  });
  const inside = { x: 0, y: 1165, wide: 780, high: 480, round: 26 };
  pit(context, inside);
  context.save();
  traceBox(context, { ...inside, wide: 770, high: 470 });
  context.clip();
  // The heap: many seeds, lighter where the heap is high and in the light.
  for (let index = 0; index < 3400; index++) {
    const x = (random() - 0.5) * 780;
    const y = 1165 + (random() - 0.5) * 480;
    const high = 1 - Math.hypot((x + 70) / 420, (y - 1130) / 270);
    context.save();
    context.translate(x, y);
    paintSeed(context, between(random, 9, 14), random() * FULL, 13 * high - 3);
    context.restore();
  }
  softSpot(context, -110, 1090, 330, [
    [0, "rgba(255, 226, 160, 0.2)"],
    [1, "rgba(255, 226, 160, 0)"],
  ]);
  const side = context.createLinearGradient(-390, 925, 390, 1405);
  side.addColorStop(0, "rgba(12, 6, 2, 0.55)");
  side.addColorStop(0.3, "rgba(12, 6, 2, 0)");
  side.addColorStop(1, "rgba(12, 6, 2, 0.42)");
  context.fillStyle = side;
  context.fillRect(-400, 900, 800, 540);
  context.restore();
  // The screw across the tank.
  tube(context, { x: 0, y: 1340, wide: 760, high: 34, round: 10 }, TONES.steel, { lift: 10 });
  context.strokeStyle = toneColor(TONES.steel, -14, 0.8);
  context.lineWidth = 8;
  for (let x = -350; x < 360; x += 44) {
    context.beginPath();
    context.moveTo(x - 10, 1320);
    context.lineTo(x + 12, 1360);
    context.stroke();
  }
  // A bridge over the seeds holds the fuse of the tank.
  plate(context, random, { x: 290, y: 1165, wide: 70, high: 480, round: 10 }, TONES.deepRed, {
    lift: 16,
  });
  knob(context, HARVESTER.pipe.x, HARVESTER.pipe.back, 66, TONES.red, 16);
}

/** The engine: the row of exhaust pipes, the grille of the fan and the belts. */
function engine(context: Context, random: Random): void {
  plate(context, random, { x: 0, y: 1745, wide: 1120, high: 530, round: 46 }, TONES.red, {
    lift: 34,
    edge: 16,
  });
  pit(context, { x: 0, y: 1560, wide: 1070, high: 116, round: 30 });
  tube(context, { x: 0, y: 1530, wide: 1050, high: 46, round: 22 }, TONES.rust, { lift: 12 });
  for (const x of HARVESTER.exhaust.pipes) {
    tube(context, { x, y: 1562, wide: 86, high: 76, round: 16 }, TONES.rust, {
      along: "y",
      lift: 12,
    });
    tube(context, { x, y: 1604, wide: 108, high: 30, round: 14 }, TONES.steel, { lift: 8 });
    pit(context, { x, y: 1612, wide: 82, high: 20, round: 10 });
  }
  // The grille of the fan in the middle, with the dust of the day on it.
  pit(context, { x: 0, y: 1790, wide: 300, high: 280, round: 140 });
  context.strokeStyle = toneColor(TONES.steel, -12, 0.95);
  context.lineWidth = 6;
  for (let radius = 34; radius < 150; radius += 26) {
    context.beginPath();
    context.ellipse(0, 1790, radius, radius * 0.93, 0, 0, FULL);
    context.stroke();
  }
  for (let index = 0; index < 8; index++) {
    const turn = (index / 8) * FULL;
    context.beginPath();
    context.moveTo(Math.cos(turn) * 24, 1790 + Math.sin(turn) * 24);
    context.lineTo(Math.cos(turn) * 146, 1790 + Math.sin(turn) * 136);
    context.stroke();
  }
  for (const side of [-1, 1]) {
    pit(context, { x: side * 445, y: 1815, wide: 150, high: 330, round: 30 });
    // The belt around its two wheels.
    context.strokeStyle = hsl(24, 12, 16);
    context.lineWidth = 15;
    traceBox(context, { x: side * 445, y: 1815, wide: 92, high: 270, round: 46 });
    context.stroke();
    context.strokeStyle = "rgba(255, 230, 190, 0.18)";
    context.lineWidth = 4;
    context.translate(-3, -3);
    context.stroke();
    context.translate(3, 3);
  }
  rivets(context, -520, 520, 1492, 15);
}

/** The rear hood with its slits, and the board that carries the two spreaders. */
function rear(context: Context, random: Random): void {
  plate(context, random, { x: 0, y: 2400, wide: 800, high: 250, round: 60 }, TONES.dark, {
    lift: 26,
    edge: 14,
  });
  plate(context, random, { x: 0, y: 2150, wide: 860, high: 340, round: 40 }, TONES.red, {
    lift: 30,
    edge: 16,
  });
  for (let index = 0; index < 4; index++) {
    const y = 2050 + index * 58;
    pit(context, { x: 0, y, wide: 520, high: 26, round: 12 });
    tube(context, { x: 0, y: y - 15, wide: 530, high: 14, round: 7 }, TONES.red, { lift: 4 });
  }
  // The straw that hangs out of the hood.
  for (let index = 0; index < 90; index++) {
    context.strokeStyle = hsl(between(random, 38, 46), 40, between(random, 34, 58), 0.8);
    context.lineWidth = between(random, 2, 4);
    const x = (random() - 0.5) * 700;
    const y = 2310 + random() * 40;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + (random() - 0.5) * 40, y + between(random, 20, 62));
    context.stroke();
  }
  for (const x of HARVESTER.spreaders.x)
    knob(context, x, HARVESTER.spreaders.back, 118, TONES.dark, 18);
  rivets(context, -400, 400, 1996, 11);
}

/** The soft shade of the machine on the ground. Only the shade: the box that throws it lies far outside of the picture. */
function underShade(context: Context, box: Parameters<typeof traceBox>[1], scale: number): void {
  const away = 6000;
  context.save();
  context.shadowColor = "rgba(14, 7, 2, 0.78)";
  context.shadowBlur = 90 * scale;
  context.shadowOffsetX = (away + 24) * scale;
  context.shadowOffsetY = 34 * scale;
  context.fillStyle = "#000";
  traceBox(context, { ...box, x: box.x - away });
  context.fill();
  context.restore();
}

/** The body of the machine. */
export function paintHarvesterBody(): HTMLCanvasElement {
  const { wide, from, to, scale } = BODY;
  return canvasOf(wide, to - from, scale, (context) => {
    const random = cosmeticRandom(4711);
    context.translate(0, -(from + to) / 2);
    // The shade of the whole machine on the ground.
    for (const box of [
      { x: 0, y: 700, wide: 1190, high: 540, round: 90 },
      { x: 0, y: 1500, wide: 1010, high: 1500, round: 90 },
      { x: 0, y: 2200, wide: 1060, high: 640, round: 90 },
    ])
      underShade(context, box, scale);
    plate(context, random, { x: 0, y: 1320, wide: 760, high: 2100, round: 30 }, TONES.dark, {
      lift: 0,
      worn: 0.4,
    });
    tyres(context, random);
    feeder(context, random);
    for (const side of [-1, 1])
      plate(
        context,
        random,
        { x: side * 420, y: 770, wide: 150, high: 420, round: 40 },
        TONES.red,
        { lift: 22, edge: 14 },
      );
    // The ladder at the left.
    for (let index = 0; index < 5; index++)
      tube(context, { x: -420, y: 640 + index * 56, wide: 116, high: 13, round: 6 }, TONES.steel, {
        lift: 5,
      });
    cab(context, random);
    tank(context, random);
    engine(context, random);
    rear(context, random);
    for (const { x, back } of HARVESTER.fuses) socket(context, random, x, back);
    for (const { x, back } of HARVESTER.bolts)
      pit(context, { x, y: back, wide: 24, high: 24, round: 12 });
  });
}

/** The header: the back wall, the dark trough, the knives in front of it, and a pointed divider at each end. */
export function paintHarvesterHeader(): HTMLCanvasElement {
  const { wide, from, to, scale } = HEADER;
  return canvasOf(wide, to - from, scale, (context) => {
    const random = cosmeticRandom(1312);
    context.translate(0, -(from + to) / 2);
    dropShade(
      context,
      () => {
        traceBox(context, { x: 0, y: 60, wide: 1700, high: 230, round: 20 });
      },
      40,
      0.6,
    );
    pit(context, { x: 0, y: 24, wide: 1720, high: 240, round: 10 }, 0.94);
    // The floor of the trough: worn metal in the dark, with cut stalks on it.
    for (let index = 0; index < 420; index++) {
      const x = (random() - 0.5) * 1700;
      const y = between(random, -70, 90);
      const turn = random() * FULL;
      const long = between(random, 14, 44);
      context.strokeStyle = hsl(between(random, 38, 62), 34, between(random, 14, 34), 0.75);
      context.lineWidth = between(random, 2, 5);
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + Math.cos(turn) * long, y + Math.sin(turn) * long * 0.6);
      context.stroke();
    }
    // The back wall.
    plate(context, random, { x: 0, y: 142, wide: 1730, high: 74, round: 12 }, TONES.red, {
      lift: 18,
      edge: 12,
    });
    tube(context, { x: 0, y: 112, wide: 1725, high: 20, round: 9 }, TONES.red, { lift: 8 });
    rivets(context, -830, 830, 150, 19);
    // The knives: steel fingers that point into the field.
    tube(context, { x: 0, y: -84, wide: 1725, high: 16, round: 6 }, TONES.steel, { lift: 6 });
    for (let x = -840; x <= 840; x += 30) {
      const soft = context.createLinearGradient(x - 9, 0, x + 9, 0);
      soft.addColorStop(0, toneColor(TONES.steel, 20));
      soft.addColorStop(0.5, toneColor(TONES.steel, 0));
      soft.addColorStop(1, toneColor(TONES.steel, -24));
      context.fillStyle = soft;
      context.beginPath();
      context.moveTo(x - 9, -86);
      context.quadraticCurveTo(x - 6, -112, x, -128);
      context.quadraticCurveTo(x + 6, -112, x + 9, -86);
      context.fill();
    }
    // The dividers at both ends: long noses of red metal.
    for (const side of [-1, 1]) {
      const nose = () => {
        context.beginPath();
        context.moveTo(side * 868, 190);
        context.lineTo(side * 800, 180);
        context.quadraticCurveTo(side * 796, -40, side * 846, -144);
        context.quadraticCurveTo(side * 872, -40, side * 874, 190);
        context.closePath();
      };
      dropShade(context, nose, 16);
      context.fillStyle = toneColor(TONES.red, 3);
      nose();
      context.fill();
      wear(context, random, nose, { x: side * 835, y: 20, wide: 80, high: 330 }, 1);
      bevel(context, nose, 12);
    }
  });
}

/** One bar of the reel with its tines, and beside it on the sheet the shaft of the reel. */
export function paintReelBars(): HTMLCanvasElement {
  const { wide, high } = BAR;
  return canvasOf(wide * 2, high, 1, (context) => {
    const random = cosmeticRandom(99);
    context.translate(-wide / 2, 0);
    for (let x = -840; x <= 840; x += 42) {
      const soft = context.createLinearGradient(0, -2, 0, 28);
      soft.addColorStop(0, toneColor(TONES.steel, 10));
      soft.addColorStop(1, toneColor(TONES.dark, 0));
      context.strokeStyle = soft;
      context.lineWidth = 5;
      context.beginPath();
      context.moveTo(x, 0);
      context.quadraticCurveTo(x + 2, 16, x - 3, 27);
      context.stroke();
    }
    const bar = { x: 0, y: -8, wide: wide - 14, high: 23, round: 8 };
    tube(context, bar, TONES.ochre, { lift: 6 });
    wear(
      context,
      random,
      () => {
        traceBox(context, bar);
      },
      bar,
      0.9,
    );
    context.translate(wide, 0);
    const shaft = { x: 0, y: 0, wide: wide - 14, high: 30, round: 10 };
    tube(context, shaft, TONES.steel, { lift: 9 });
    wear(
      context,
      random,
      () => {
        traceBox(context, shaft);
      },
      shaft,
      0.8,
    );
  });
}

/** The pipe of the tank: it lies to the right of its hub. */
export function paintTankPipe(): HTMLCanvasElement {
  const { long, high, hub } = PIPE;
  return canvasOf(long, high, 1.2, (context) => {
    const random = cosmeticRandom(55);
    context.translate(-long / 2 + hub, 0);
    const pipe = { x: 185, y: 0, wide: 400, high: 66, round: 20 };
    tube(context, pipe, TONES.red, { lift: 16 });
    wear(
      context,
      random,
      () => {
        traceBox(context, pipe);
      },
      pipe,
      0.9,
    );
    for (const x of [70, 200, 330])
      tube(context, { x, y: 0, wide: 20, high: 76, round: 7 }, TONES.deepRed, {
        along: "x",
        lift: 5,
      });
    // The rubber mouth.
    tube(context, { x: 384, y: 0, wide: 46, high: 84, round: 16 }, TONES.dark, { lift: 10 });
    pit(context, { x: 402, y: 0, wide: 16, high: 62, round: 8 });
    knob(context, 0, 0, 38, TONES.steel, 8);
  });
}

/** The wiper: it lies to the right of its hub. */
export function paintWiper(): HTMLCanvasElement {
  const { long, high, hub } = WIPER;
  return canvasOf(long, high, 1.2, (context) => {
    context.translate(-long / 2 + hub, 0);
    tube(context, { x: 210, y: 0, wide: 420, high: 20, round: 9 }, TONES.steel, { lift: 14 });
    // The blade: a holder with four fingers, and the black rubber.
    tube(
      context,
      { x: 400, y: 24, wide: 510, high: 15, round: 7 },
      { hue: 24, saturation: 8, lightness: 9 },
      { lift: 12 },
    );
    tube(context, { x: 400, y: 9, wide: 470, high: 13, round: 6 }, TONES.dark, { lift: 6 });
    for (const x of [190, 330, 470, 610])
      tube(context, { x, y: 15, wide: 17, high: 30, round: 5 }, TONES.steel, { lift: 4 });
    knob(context, 0, 0, 34, TONES.dark, 10);
    knob(context, 0, 0, 15, TONES.steel, 0);
  });
}

/** The mark of the wiper: where it will sweep. Soft pink, with a clear edge at its reach. The hub is at the top. */
export function paintWiperMark(): HTMLCanvasElement {
  const { reach, side } = HARVESTER.wiper;
  return canvasOf(reach * 2, reach + 20, 0.4, (context) => {
    context.translate(0, -(reach + 20) / 2);
    const soft = context.createRadialGradient(0, 0, 40, 0, 0, reach);
    soft.addColorStop(0, "rgba(255, 60, 140, 0)");
    soft.addColorStop(0.7, "rgba(255, 60, 140, 0.13)");
    soft.addColorStop(0.9, "rgba(255, 70, 150, 0.26)");
    soft.addColorStop(0.97, "rgba(255, 80, 156, 0.8)");
    soft.addColorStop(1, "rgba(255, 70, 150, 0)");
    context.fillStyle = soft;
    context.beginPath();
    context.moveTo(0, 0);
    context.arc(0, 0, reach, Math.PI / 2 - side, Math.PI / 2 + side);
    context.fill();
  });
}

/** The cut field behind the machine: rows of short stubs with pale cuts, and straw on dry earth. It repeats. */
export function paintStubble(): HTMLCanvasElement {
  const { side } = STUBBLE;
  return canvasOf(side, side, 1, (context) => {
    const random = cosmeticRandom(808);
    const half = side / 2;
    context.fillStyle = hsl(36, 34, 22);
    context.fillRect(-half, -half, side, side);
    /** Paints a thing again over the edges, so that the picture repeats without a seam. */
    const everywhere = (x: number, y: number, paint: () => void) => {
      for (const dx of [-side, 0, side])
        for (const dy of [-side, 0, side]) {
          if (Math.abs(x + dx) > half + 70 || Math.abs(y + dy) > half + 70) continue;
          context.save();
          context.translate(x + dx, y + dy);
          paint();
          context.restore();
        }
    };
    const place = () => (random() - 0.5) * side;
    for (let index = 0; index < 40; index++) {
      const size = between(random, 34, 68);
      const tone = random() < 0.5 ? "20, 10, 4" : "150, 116, 66";
      everywhere(place(), place(), () => {
        softSpot(context, 0, 0, size, [
          [0, `rgba(${tone}, 0.24)`],
          [1, `rgba(${tone}, 0)`],
        ]);
      });
    }
    for (let index = 0; index < 330; index++) {
      const turn = random() * FULL;
      const long = between(random, 12, 38);
      const color = hsl(
        between(random, 38, 46),
        between(random, 28, 44),
        between(random, 32, 50),
        0.62,
      );
      const wide = between(random, 2, 4.4);
      everywhere(place(), place(), () => {
        context.rotate(turn);
        context.fillStyle = "rgba(16, 8, 2, 0.3)";
        context.fillRect(-long + 3, 3, long * 2, wide);
        context.fillStyle = color;
        context.fillRect(-long, 0, long * 2, wide);
      });
    }
    for (let row = 0; row < 4; row++)
      for (let index = 0; index < 7; index++) {
        const x = -half + 64 + row * 128 + (random() - 0.5) * 34;
        const y = -half + 36 + index * 73 + (random() - 0.5) * 46;
        const size = between(random, 7, 13);
        everywhere(x, y, () => {
          softSpot(context, 6, 8, size * 2.1, [
            [0, "rgba(14, 7, 2, 0.6)"],
            [1, "rgba(14, 7, 2, 0)"],
          ]);
          knob(context, 0, 0, size, { hue: 56, saturation: 26, lightness: 27 }, 0);
          softSpot(context, -1, -1, size * 0.7, [
            [0, "rgba(186, 170, 118, 0.85)"],
            [0.7, "rgba(160, 142, 94, 0.8)"],
            [1, "rgba(150, 140, 90, 0)"],
          ]);
        });
      }
  });
}

/** The sign with the goal: three gears that a stone jams, then five fuses. What is done is bright. */
export function paintHarvesterSign(gears: number, fuses: number): HTMLCanvasElement {
  const over = gears >= HARVESTER.gears.length;
  const all = over ? HARVESTER.fuses.length : HARVESTER.gears.length;
  const done = over ? fuses : gears;
  return canvasOf(SIGN.wide, SIGN.high, SIGN.scale, (context) => {
    const random = cosmeticRandom(3);
    const card = { x: 0, y: -2, wide: 214, high: 66, round: 14 };
    plate(context, random, card, TONES.cream, { lift: 7, edge: 7, worn: 0.5 });
    const step = over ? 38 : 56;
    for (let index = 0; index < all; index++) {
      const x = (index - (all - 1) / 2) * step;
      context.save();
      context.translate(x, -2);
      if (over) signFuse(context, index < done);
      else signGear(context, index < done);
      context.restore();
    }
  });
}

function signGear(context: Context, done: boolean): void {
  context.fillStyle = done ? "#a33a26" : "#4a4038";
  for (let tooth = 0; tooth < 8; tooth++) {
    context.save();
    context.rotate((tooth / 8) * FULL);
    context.fillRect(-4.5, -23, 9, 12);
    context.restore();
  }
  context.beginPath();
  context.ellipse(0, 0, 17, 17, 0, 0, FULL);
  context.fill();
  context.fillStyle = done ? "#e9c96a" : "#cfc4a4";
  context.beginPath();
  context.ellipse(0, 0, 7, 7, 0, 0, FULL);
  context.fill();
  if (done) signCross(context);
}

function signFuse(context: Context, done: boolean): void {
  context.fillStyle = done ? "#4a4038" : "#a33a26";
  traceBox(context, { x: 0, y: 0, wide: 18, high: 40, round: 7 });
  context.fill();
  context.fillStyle = done ? "#8c8272" : "#f2d98c";
  traceBox(context, { x: 0, y: 0, wide: 12, high: 20, round: 4 });
  context.fill();
  if (done) signCross(context);
}

function signCross(context: Context): void {
  context.strokeStyle = "rgba(255, 246, 214, 0.95)";
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(-10, -10);
  context.lineTo(10, 10);
  context.moveTo(10, -10);
  context.lineTo(-10, 10);
  context.stroke();
}
