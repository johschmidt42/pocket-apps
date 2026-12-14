import { SWATTER } from "../content/swatter.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FULL } from "./paint-canvas.ts";

/**
 * The pictures of the level of the fly swatter (`swatter-view.ts`), seen from above and painted one time: the head of a
 * swatter with its grid and its round hole, its handle, the rolled-up newspaper, the food on the blanket, a flat fly and
 * the fly that laughs at the end. In each picture of a tool, the hand is at the bottom.
 */

type Context = CanvasRenderingContext2D;

const LINE = "#2a1418";

/** The sizes of the pictures in field units. */
export const PICTURE = {
  head: { width: 420, height: 560 },
  handle: { width: 50, height: 60 },
  paper: { width: 170, height: 2240 },
  food: 250,
  fly: 120,
};

type Plastic = { lit: string; middle: string; shade: string; line: string };
const RED: Plastic = { lit: "#ff7a5c", middle: "#e03a2e", shade: "#a01c22", line: LINE };
const GREEN: Plastic = { lit: "#a6ec7c", middle: "#4fb548", shade: "#23722f", line: "#10291a" };
export const PLASTICS = { red: RED, green: GREEN };

function box(
  context: Context,
  [x, y, width, height]: [number, number, number, number],
  radius: number,
): void {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

function oval(
  context: Context,
  [x, y]: [number, number],
  [wide, high]: [number, number],
  turn = 0,
): void {
  context.beginPath();
  context.ellipse(x, y, wide, high, turn, 0, FULL);
}

/** Fills the path with a color and gives it a thick outline. */
function inked(context: Context, color: string | CanvasGradient, line: string, width = 7): void {
  context.fillStyle = color;
  context.fill();
  context.strokeStyle = line;
  context.lineWidth = width;
  context.stroke();
}

/** The size of a small square hole of the grid, and the way from one to the next. */
const CELL = { size: 19, pitch: 31 };

/**
 * The head of a swatter: a plate with a grid, a strong rib in the middle, and the large round hole with a pale rim: there
 * Seven is safe. `broken`: its neck is a stump, and cracks go through the plate.
 */
export function paintSwatterHead(tool: "red" | "green", broken = false): HTMLCanvasElement {
  const { lit, middle, shade, line } = PLASTICS[tool];
  const { width, height, hole } = SWATTER.head;
  const holeX = hole.x * (tool === "green" ? -1 : 1);
  const holeY = -hole.y;
  return canvasOf(PICTURE.head.width, PICTURE.head.height, 1.5, (context) => {
    // The neck.
    context.beginPath();
    const bottom = height / 2;
    context.moveTo(-74, bottom - 22);
    context.quadraticCurveTo(-28, bottom + 22, -17, bottom + 80);
    if (broken) {
      for (const [x, y] of [
        [-9, 46],
        [-2, 70],
        [5, 38],
        [12, 64],
      ] as const)
        context.lineTo(x, bottom + y);
    }
    context.lineTo(17, bottom + (broken ? 48 : 80));
    context.quadraticCurveTo(28, bottom + 22, 74, bottom - 22);
    context.closePath();
    inked(context, shade, line, 9);
    // The plate.
    const color = context.createLinearGradient(-width / 2, -height / 2, width / 3, height / 2);
    color.addColorStop(0, lit);
    color.addColorStop(0.35, middle);
    color.addColorStop(1, shade);
    box(context, [-width / 2 + 4, -height / 2 + 4, width - 8, height - 8], 58);
    inked(context, color, line, 9);
    box(context, [-width / 2 + 17, -height / 2 + 17, width - 34, height - 34], 46);
    context.strokeStyle = shade;
    context.lineWidth = 4;
    context.stroke();
    // The grid. No hole is near to the round hole, in the rib or in a corner.
    const across = Math.floor((width / 2 - 40) / CELL.pitch);
    const up = Math.floor((height / 2 - 40) / CELL.pitch);
    const cells: [number, number][] = [];
    for (let column = -across; column <= across; column++) {
      for (let row = -up; row <= up; row++) {
        const x = column * CELL.pitch;
        const y = row * CELL.pitch;
        const corner = Math.abs(column) === across && Math.abs(row) === up;
        if (column === 0 || corner) continue;
        if (Math.hypot(x - holeX, y - holeY) < hole.radius + 27) continue;
        cells.push([x, y]);
      }
    }
    const half = CELL.size / 2;
    context.fillStyle = line;
    for (const [x, y] of cells) {
      box(context, [x - half - 3.5, y - half - 3.5, CELL.size + 7, CELL.size + 7], 7);
      context.fill();
    }
    // The rim of the round hole is pale blue: what helps the player is light blue.
    oval(context, [holeX, holeY], [hole.radius + 17, hole.radius + 17]);
    context.fillStyle = line;
    context.fill();
    oval(context, [holeX, holeY], [hole.radius + 10, hole.radius + 10]);
    context.fillStyle = "#d9f3ff";
    context.fill();
    oval(context, [holeX, holeY], [hole.radius + 3, hole.radius + 3]);
    context.fillStyle = line;
    context.fill();
    // The light on the plastic.
    context.strokeStyle = "rgba(255,255,255,0.75)";
    context.lineWidth = 9;
    context.beginPath();
    context.arc(-width / 2 + 62, -height / 2 + 62, 47, Math.PI, 1.5 * Math.PI);
    context.lineTo(-width / 2 + 120, -height / 2 + 15);
    context.stroke();
    if (broken) {
      context.strokeStyle = line;
      context.lineWidth = 6;
      for (const way of [
        [
          [0, bottom - 10],
          [-14, 130],
          [6, 96],
          [-22, 58],
          [-8, 20],
        ],
        [
          [-14, 130],
          [-52, 112],
          [-78, 126],
        ],
        [
          [6, 96],
          [50, 78],
          [74, 92],
        ],
      ] as const) {
        context.beginPath();
        way.forEach(([x, y], index) => {
          if (index === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        });
        context.stroke();
      }
    }
    // Now the holes go through it.
    context.globalCompositeOperation = "destination-out";
    for (const [x, y] of cells) {
      box(context, [x - half, y - half, CELL.size, CELL.size], 5);
      context.fill();
    }
    oval(context, [holeX, holeY], [hole.radius, hole.radius]);
    context.fill();
  });
}

/** A piece of the handle. The view makes it long. */
export function paintHandle(tool: "red" | "green"): HTMLCanvasElement {
  const { lit, middle, shade, line } = PLASTICS[tool];
  return canvasOf(PICTURE.handle.width, PICTURE.handle.height, 1.5, (context) => {
    const { height } = PICTURE.handle;
    for (const [color, left, right] of [
      [line, -21, 21],
      [shade, -15, 15],
      [middle, -15, 8],
      [lit, -10, -3],
    ] as const) {
      context.fillStyle = color;
      context.fillRect(left, -height / 2, right - left, height);
    }
  });
}

/** The rolled-up newspaper: columns of grey lines, black titles, a picture of a fly, and blue rubber bands. */
export function paintPaper(): HTMLCanvasElement {
  const { half, length } = SWATTER.paper;
  const random = cosmeticRandom(77);
  return canvasOf(PICTURE.paper.width, PICTURE.paper.height, 1.1, (context) => {
    const top = -length / 2;
    const sheet = () => {
      box(context, [-half, top, half * 2, length + 80], 18);
    };
    sheet();
    inked(context, "#f1ede2", LINE, 11);
    context.save();
    sheet();
    context.clip();
    for (let y = top + 70; y < length / 2;) {
      const kind = random();
      if (kind < 0.26) {
        // A title.
        context.fillStyle = "#33313a";
        context.fillRect(-half + 14, y, (half * 2 - 28) * (0.6 + 0.4 * random()), 15);
        context.fillRect(-half + 14, y + 22, (half * 2 - 28) * (0.4 + 0.5 * random()), 15);
        y += 52;
      } else if (kind < 0.42) {
        // A picture.
        context.fillStyle = "#b9bbc4";
        context.fillRect(-half + 14, y, half * 2 - 28, 78);
        context.fillStyle = "#5d606e";
        context.beginPath();
        context.ellipse(0, y + 42, 18, 24, 0, 0, FULL);
        context.ellipse(-26, y + 46, 20, 9, 0.5, 0, FULL);
        context.ellipse(26, y + 46, 20, 9, -0.5, 0, FULL);
        context.fill();
        y += 94;
      } else {
        // Two columns of text.
        context.fillStyle = "#a3a3a8";
        for (let line = 0; line < 9; line++) {
          context.fillRect(-half + 14, y, (half - 22) * (0.8 + 0.2 * random()), 4);
          context.fillRect(6, y, (half - 22) * (0.8 + 0.2 * random()), 4);
          y += 10;
        }
        y += 12;
      }
    }
    // The roll is round: light at its left, a shade at its right, and the edge of the sheet.
    const round = context.createLinearGradient(-half, 0, half, 0);
    round.addColorStop(0, "rgba(60,50,70,0.45)");
    round.addColorStop(0.2, "rgba(255,255,255,0.35)");
    round.addColorStop(0.45, "rgba(255,255,255,0)");
    round.addColorStop(1, "rgba(50,40,66,0.62)");
    context.fillStyle = round;
    context.fillRect(-half, top, half * 2, length + 80);
    context.strokeStyle = "rgba(42,20,24,0.65)";
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(half * 0.5, top);
    context.lineTo(half * 0.34, length / 2);
    context.stroke();
    // Its open end: the layers of the roll.
    context.fillStyle = "#d4cfc2";
    context.fillRect(-half, top, half * 2, 40);
    context.strokeStyle = LINE;
    for (const y of [9, 19, 29, 40]) {
      context.lineWidth = y === 40 ? 6 : 2.5;
      context.beginPath();
      context.moveTo(-half, top + y);
      context.quadraticCurveTo(0, top + y + 9, half, top + y);
      context.stroke();
    }
    for (const y of [top + 210, top + 900]) {
      context.fillStyle = LINE;
      context.fillRect(-half, y - 5, half * 2, 26);
      context.fillStyle = "#3b9be0";
      context.fillRect(-half, y, half * 2, 16);
      context.fillStyle = "#9bd3fb";
      context.fillRect(-half + 18, y + 2, 40, 5);
    }
    context.restore();
  });
}

/** Crumbs around a piece of food. */
function crumbs(context: Context, seed: number, color: string): void {
  const random = cosmeticRandom(seed);
  for (let index = 0; index < 16; index++) {
    const turn = random() * FULL;
    const far = 78 + random() * 38;
    const size = 2.5 + random() * 4.5;
    oval(context, [Math.cos(turn) * far, Math.sin(turn) * far], [size, size * 0.8], turn);
    inked(context, color, "rgba(30,14,16,0.8)", 2.5);
  }
}

function paintChocolate(context: Context): void {
  crumbs(context, 5, "#6d3d22");
  context.rotate(-0.22);
  // The silver paper under it.
  context.beginPath();
  context.moveTo(-88, -34);
  for (const [x, y] of [
    [-70, -58],
    [-30, -50],
    [6, -62],
    [20, -20],
    [10, 20],
    [22, 58],
    [-24, 52],
    [-66, 62],
    [-92, 30],
  ] as const)
    context.lineTo(x, y);
  context.closePath();
  inked(context, "#cfd9e6", LINE);
  for (let column = 0; column < 4; column++) {
    for (let row = 0; row < 3; row++) {
      // A corner is bitten off.
      if (column === 3 && row === 0) continue;
      const x = -62 + column * 37;
      const y = -54 + row * 36;
      box(context, [x, y, 36, 35], 7);
      inked(context, "#7a4426", LINE, 6);
      box(context, [x + 7, y + 7, 22, 21], 5);
      context.fillStyle = "#95572f";
      context.fill();
      context.strokeStyle = "rgba(255,226,196,0.6)";
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(x + 9, y + 18);
      context.lineTo(x + 9, y + 9);
      context.lineTo(x + 21, y + 9);
      context.stroke();
    }
  }
}

function paintCookie(context: Context): void {
  crumbs(context, 9, "#c98d55");
  context.beginPath();
  const random = cosmeticRandom(12);
  for (let index = 0; index <= 26; index++) {
    const turn = (index / 26) * FULL;
    // Two bites at the right.
    const bitten = Math.abs(turn - 0.3) < 0.36 ? 0.66 : 1;
    const far = (78 + Math.sin(index * 2.3) * 3) * bitten;
    context.lineTo(Math.cos(turn) * far, Math.sin(turn) * far);
  }
  context.closePath();
  const color = context.createRadialGradient(-26, -30, 8, 0, 0, 90);
  color.addColorStop(0, "#f0c08a");
  color.addColorStop(0.7, "#cf9359");
  color.addColorStop(1, "#9a6136");
  inked(context, color, LINE, 8);
  for (let index = 0; index < 11; index++) {
    const turn = 0.8 + (index / 11) * (FULL - 1.1);
    const far = index % 3 === 0 ? 18 : 36 + random() * 22;
    const x = Math.cos(turn) * far;
    const y = Math.sin(turn) * far;
    oval(context, [x, y], [10 + random() * 3, 8], turn);
    inked(context, "#54301f", "#2b140e", 3);
    oval(context, [x - 3, y - 3], [3, 2], turn);
    context.fillStyle = "rgba(255,235,215,0.7)";
    context.fill();
  }
}

function paintCake(context: Context): void {
  crumbs(context, 21, "#f3dcb4");
  context.rotate(0.35);
  const slice = (grow: number) => {
    context.beginPath();
    context.moveTo(0, 88 * grow);
    context.lineTo(-62 * grow, -50 * grow);
    context.quadraticCurveTo(0, -92 * grow, 62 * grow, -50 * grow);
    context.closePath();
  };
  // Its paper doily, then the cream.
  for (let index = 0; index < 18; index++) {
    const turn = (index / 18) * FULL;
    oval(context, [Math.cos(turn) * 84, Math.sin(turn) * 84], [17, 17]);
    inked(context, "#eef4fa", LINE, 5);
  }
  oval(context, [0, 0], [86, 86]);
  context.fillStyle = "#e3ebf4";
  context.fill();
  slice(1);
  inked(context, "#fff7e8", LINE, 8);
  slice(0.74);
  context.fillStyle = "#ffffff";
  context.fill();
  for (const [x, y] of [
    [-40, -46],
    [-14, -62],
    [14, -62],
    [40, -46],
  ] as const) {
    oval(context, [x, y], [15, 13]);
    inked(context, "#fffdf6", "#b9a28c", 4);
  }
  for (const [x, y] of [
    [-16, -22],
    [16, -18],
    [0, 14],
  ] as const) {
    oval(context, [x, y], [15, 15]);
    inked(context, "#4a5fc0", "#1b2050", 5);
    oval(context, [x - 5, y - 6], [4.5, 3.5]);
    context.fillStyle = "#c9d6ff";
    context.fill();
  }
}

function paintGrapes(context: Context): void {
  context.rotate(-0.5);
  context.strokeStyle = LINE;
  context.lineWidth = 15;
  context.beginPath();
  context.moveTo(0, -60);
  context.quadraticCurveTo(6, -88, 30, -100);
  context.stroke();
  context.strokeStyle = "#8a6a3c";
  context.lineWidth = 7;
  context.stroke();
  context.beginPath();
  context.moveTo(4, -66);
  context.bezierCurveTo(40, -110, 92, -80, 88, -44);
  context.bezierCurveTo(60, -30, 24, -34, 4, -66);
  inked(context, "#62a844", LINE, 6);
  for (const [row, count] of [4, 5, 4, 3, 2, 1].entries()) {
    for (let index = 0; index < count; index++) {
      const x = (index - (count - 1) / 2) * 31 + (row % 2) * 3;
      const y = -48 + row * 25;
      oval(context, [x, y], [19, 19]);
      inked(context, (index + row) % 3 === 0 ? "#8a55b4" : "#6f3f9c", "#2a1440", 5);
      oval(context, [x - 6, y - 7], [5, 4]);
      context.fillStyle = "rgba(240,220,255,0.85)";
      context.fill();
    }
  }
}

function paintDoughnut(context: Context): void {
  crumbs(context, 33, "#d09a5e");
  oval(context, [0, 0], [82, 80]);
  inked(context, "#c98a4b", LINE, 8);
  context.beginPath();
  for (let index = 0; index <= 60; index++) {
    const turn = (index / 60) * FULL;
    const far = 68 + Math.sin(turn * 7) * 5 + Math.sin(turn * 3 + 1) * 3;
    context.lineTo(Math.cos(turn) * far, Math.sin(turn) * far);
  }
  context.closePath();
  inked(context, "#f4f8ff", "#8899b4", 4);
  const random = cosmeticRandom(3);
  for (let index = 0; index < 24; index++) {
    const turn = (index / 24) * FULL + random() * 0.2;
    const far = 36 + random() * 25;
    context.save();
    context.translate(Math.cos(turn) * far, Math.sin(turn) * far);
    context.rotate(random() * FULL);
    box(context, [-6, -2.4, 12, 4.8], 2.4);
    context.fillStyle = ["#3b9be0", "#52b55a", "#7b5cc4"][index % 3] ?? "#3b9be0";
    context.fill();
    context.restore();
  }
  oval(context, [0, 0], [24, 23]);
  inked(context, "#4a2c1c", LINE, 7);
  oval(context, [3, 4], [16, 15]);
  context.fillStyle = "#2c3f66";
  context.fill();
}

/** The food on the blanket: one picture for each place of `SWATTER.food`. */
export function paintFoods(): HTMLCanvasElement[] {
  return [paintChocolate, paintCake, paintCookie, paintGrapes, paintDoughnut].map((paint) =>
    canvasOf(PICTURE.food, PICTURE.food, 1.4, (context) => {
      oval(context, [8, 12], [92, 88]);
      context.fillStyle = "rgba(8,8,26,0.3)";
      context.fill();
      paint(context);
    }),
  );
}

/** The wings, the belly and the chest of a fly that looks up in the picture. */
function flyBody(context: Context, flat: number): void {
  context.strokeStyle = LINE;
  context.lineWidth = 5;
  for (const side of [-1, 1]) {
    for (const [from, x, y] of [
      [-12, 40, -34],
      [0, 48, 0],
      [10, 40, 38],
    ] as const) {
      context.beginPath();
      context.moveTo(side * 8, from);
      context.quadraticCurveTo(side * 34 * flat, from - 4, side * x * flat, y);
      context.stroke();
    }
  }
  for (const side of [-1, 1]) {
    oval(context, [side * 25 * flat, 12], [11, 25], -side * (flat > 1 ? 1 : 0.55));
    inked(context, "rgba(223,234,242,0.92)", LINE, 4);
  }
  oval(context, [0, 16], [18 * flat, 23]);
  inked(context, "#5f7396", LINE, 5);
  context.strokeStyle = "#3c4a68";
  context.lineWidth = 4;
  for (const y of [10, 19, 28]) {
    context.beginPath();
    context.moveTo(-12 * flat, y);
    context.quadraticCurveTo(0, y + 5, 12 * flat, y);
    context.stroke();
  }
  oval(context, [0, -12], [14 * flat, 12]);
  inked(context, "#8d94a6", LINE, 5);
}

/** A squashed fly: flat as a pancake, with crossed eyes and its tongue out. Only a cartoon: no blood. */
export function paintFlatFly(): HTMLCanvasElement {
  return canvasOf(PICTURE.fly, PICTURE.fly, 1.6, (context) => {
    flyBody(context, 1.22);
    for (const side of [-1, 1]) {
      oval(context, [side * 12, -30], [11, 11]);
      inked(context, "#fff4ec", LINE, 4.5);
      context.strokeStyle = "#c2452f";
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(side * 12 - 5, -35);
      context.lineTo(side * 12 + 5, -25);
      context.moveTo(side * 12 + 5, -35);
      context.lineTo(side * 12 - 5, -25);
      context.stroke();
    }
    box(context, [-4, -50, 9, 14], 4.5);
    inked(context, "#e88a78", LINE, 3.5);
  });
}

/** The fly that sits down on the broken swatter at the end: big red eyes and a broad grin. */
export function paintCheekyFly(): HTMLCanvasElement {
  return canvasOf(PICTURE.fly, PICTURE.fly, 1.6, (context) => {
    flyBody(context, 1);
    oval(context, [0, -27], [13, 10]);
    inked(context, "#3a3d4c", LINE, 4);
    for (const side of [-1, 1]) {
      oval(context, [side * 12, -31], [10, 12], side * 0.2);
      inked(context, "#c2452f", LINE, 4.5);
      oval(context, [side * 12 - 3, -35], [3.5, 4]);
      context.fillStyle = "#ffffff";
      context.fill();
    }
    context.strokeStyle = "#fff6e4";
    context.lineWidth = 3.5;
    context.beginPath();
    context.arc(0, -26, 7, 0.25 * Math.PI, 0.75 * Math.PI);
    context.stroke();
  });
}

/** The rim of the area that the tool hits: white, the view gives it the pink of danger. */
export function paintSwatRim(width: number, height: number, corner: number): HTMLCanvasElement {
  return canvasOf(width + 40, height + 40, 0.8, (context) => {
    context.strokeStyle = "rgba(255,255,255,0.28)";
    context.lineWidth = 26;
    box(context, [-width / 2, -height / 2, width, height], corner);
    context.stroke();
    context.strokeStyle = "#ffffff";
    context.lineWidth = 8;
    context.setLineDash([34, 22]);
    context.stroke();
  });
}

/** The light in the round hole: pale blue, as all things that help, with a clear ring. */
export function paintHoleLight(): HTMLCanvasElement {
  return canvasOf(200, 200, 1, (context) => {
    const light = context.createRadialGradient(0, 0, 0, 0, 0, 90);
    light.addColorStop(0, "rgba(214,242,255,0.22)");
    light.addColorStop(0.75, "rgba(170,226,255,0.3)");
    light.addColorStop(0.8, "rgba(240,251,255,1)");
    light.addColorStop(0.88, "rgba(240,251,255,1)");
    light.addColorStop(1, "rgba(170,226,255,0)");
    oval(context, [0, 0], [92, 92]);
    context.fillStyle = light;
    context.fill();
  });
}

/** Broad arrows to the right: the lane of the sweep. White, the view gives them the pink of danger. */
export function paintSweepLane(height: number): HTMLCanvasElement {
  return canvasOf(1600, height, 0.5, (context) => {
    context.fillStyle = "rgba(255,255,255,0.22)";
    context.fillRect(-800, -height / 2, 1600, height);
    context.fillStyle = "rgba(255,255,255,0.9)";
    context.fillRect(-800, -height / 2, 1600, 8);
    context.fillRect(-800, height / 2 - 8, 1600, 8);
    for (let x = -720; x < 760; x += 200) {
      context.beginPath();
      context.moveTo(x, -height * 0.3);
      context.lineTo(x + 46, -height * 0.3);
      context.lineTo(x + 106, 0);
      context.lineTo(x + 46, height * 0.3);
      context.lineTo(x, height * 0.3);
      context.lineTo(x + 60, 0);
      context.closePath();
      context.fillStyle = "rgba(255,255,255,0.5)";
      context.fill();
    }
  });
}

/** A ring of dust that runs over the cloth where the swatter hits. */
export function paintDustRing(): HTMLCanvasElement {
  return canvasOf(256, 256, 1, (context) => {
    const ring = context.createRadialGradient(0, 0, 60, 0, 0, 126);
    ring.addColorStop(0, "rgba(255,255,255,0)");
    ring.addColorStop(0.6, "rgba(235,240,255,0.5)");
    ring.addColorStop(0.82, "rgba(255,255,255,0.9)");
    ring.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = ring;
    context.fillRect(-128, -128, 256, 256);
  });
}
