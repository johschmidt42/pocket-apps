import { CanvasTexture, SRGBColorSpace } from "three";
import type { DropKind } from "../content/drops.ts";
import type { SpecialWeapon } from "../content/weapons.ts";
import { context2d } from "./paint-canvas.ts";

/**
 * The pictures of the drops (`content/drops.ts`), painted on canvases: the soap bubble that each drop floats in, and
 * what it holds. Seen from above, as all of the game. The bubble is clear, with a rim in the colors of a soap film and
 * a bright shine at the top left, where the light comes from. It is the only thing of the game with these colors: it
 * stands out on each scene, as the weapon capsule did before.
 */

/** The size of each canvas in pixels. */
const SIZE = 128;

type Context = CanvasRenderingContext2D;

function texture(paint: (context: Context) => void): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  paint(context2d(canvas));
  const result = new CanvasTexture(canvas);
  result.colorSpace = SRGBColorSpace;
  return result;
}

/** The cap of an acorn, seen from above: it flies off the head of Seven at a hit (a talisman). */
export function paintAcornCap(): CanvasTexture {
  return texture((context) => {
    const middle = SIZE / 2;
    const radius = SIZE / 2 - 6;
    const bowl = context.createRadialGradient(
      middle * 0.75,
      middle * 0.7,
      radius * 0.1,
      middle,
      middle,
      radius,
    );
    bowl.addColorStop(0, "#c8924f");
    bowl.addColorStop(0.75, "#96652f");
    bowl.addColorStop(1, "#6d441c");
    context.fillStyle = bowl;
    context.strokeStyle = "#2a1608";
    context.lineWidth = 5;
    context.beginPath();
    context.arc(middle, middle, radius, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    // The scales lie in rings, as on a fir cone.
    context.strokeStyle = "rgba(62, 34, 12, 0.7)";
    context.lineWidth = 2.5;
    for (const [ring, count] of [14, 11, 8].entries()) {
      const way = radius * (0.8 - ring * 0.23);
      for (let index = 0; index < count; index++) {
        const angle = ((index + (ring % 2) / 2) / count) * Math.PI * 2;
        context.beginPath();
        context.arc(
          middle + Math.cos(angle) * way,
          middle + Math.sin(angle) * way,
          radius * 0.15,
          angle - Math.PI / 2,
          angle + Math.PI / 2,
        );
        context.stroke();
      }
    }
    // The stem.
    context.strokeStyle = "#4a2c10";
    context.lineWidth = radius * 0.17;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(middle, middle);
    context.quadraticCurveTo(
      middle + radius * 0.1,
      middle - radius * 0.2,
      middle + radius * 0.3,
      middle - radius * 0.24,
    );
    context.stroke();
  });
}

/**
 * The soap bubble: almost clear in its middle, a film in the colors of the rainbow at its rim, and a bright shine.
 * `tint` gives the film a color: light blue for the shield of dew around Seven.
 */
export function paintBubble(tint: string | null = null): CanvasTexture {
  return texture((context) => {
    const middle = SIZE / 2;
    const radius = SIZE / 2 - 4;
    // The clear inside, a little lighter at the rim.
    const inside = context.createRadialGradient(
      middle,
      middle,
      radius * 0.2,
      middle,
      middle,
      radius,
    );
    inside.addColorStop(0, "rgba(255, 255, 255, 0.04)");
    inside.addColorStop(0.75, tint === null ? "rgba(220, 245, 255, 0.12)" : `${tint}33`);
    inside.addColorStop(1, tint === null ? "rgba(230, 250, 255, 0.45)" : `${tint}aa`);
    context.fillStyle = inside;
    context.beginPath();
    context.arc(middle, middle, radius, 0, Math.PI * 2);
    context.fill();
    // The film at the rim: the colors of the rainbow run around the bubble.
    const film = ["#ff9ad5", "#ffd76a", "#9cf2a8", "#7fd8ff", "#b9a0ff", "#ff9ad5"];
    context.lineWidth = 5;
    for (let part = 0; part < 60; part++) {
      const from = (part / 60) * Math.PI * 2;
      context.strokeStyle = film[Math.floor((part / 60) * (film.length - 1))] ?? "#7fd8ff";
      context.globalAlpha = 0.55 + 0.35 * Math.sin(from * 2);
      context.beginPath();
      context.arc(middle, middle, radius - 2, from, from + (Math.PI * 2) / 60 + 0.02);
      context.stroke();
    }
    context.globalAlpha = 1;
    // A thin bright edge.
    context.strokeStyle = "rgba(255, 255, 255, 0.85)";
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(middle, middle, radius, 0, Math.PI * 2);
    context.stroke();
    // The shine at the top left, and a small one at the bottom right.
    context.strokeStyle = "rgba(255, 255, 255, 0.95)";
    context.lineCap = "round";
    context.lineWidth = 7;
    context.beginPath();
    context.arc(middle, middle, radius * 0.72, Math.PI * 1.08, Math.PI * 1.42);
    context.stroke();
    context.fillStyle = "rgba(255, 255, 255, 0.95)";
    context.beginPath();
    context.arc(middle - radius * 0.62, middle - radius * 0.12, 3.5, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "rgba(255, 255, 255, 0.6)";
    context.lineWidth = 4;
    context.beginPath();
    context.arc(middle, middle, radius * 0.78, Math.PI * 0.15, Math.PI * 0.32);
    context.stroke();
  });
}

/** A dark outline as the figures have, then the fill. */
function inked(context: Context, path: () => void, fill: string | CanvasGradient): void {
  context.lineJoin = "round";
  context.strokeStyle = "#1a0d10";
  context.lineWidth = 6;
  path();
  context.stroke();
  context.fillStyle = fill;
  path();
  context.fill();
}

/** A spot of Seven, his life: a small ladybug seen from above, with its head, its two wing covers and its spots. */
function paintSpot(context: Context): void {
  // The head, then the round back over it.
  context.fillStyle = "#16090b";
  context.beginPath();
  context.arc(64, 38, 12, 0, Math.PI * 2);
  context.fill();
  const red = context.createRadialGradient(54, 56, 4, 64, 66, 32);
  red.addColorStop(0, "#ff6a55");
  red.addColorStop(1, "#c8141c");
  inked(
    context,
    () => {
      context.beginPath();
      context.ellipse(64, 68, 27, 30, 0, 0, Math.PI * 2);
    },
    red,
  );
  // The line between the wing covers, and the spots.
  context.strokeStyle = "#1a0d10";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(64, 40);
  context.lineTo(64, 97);
  context.stroke();
  context.fillStyle = "#16090b";
  for (const [x, y, size] of [
    [52, 58, 6],
    [76, 58, 6],
    [50, 80, 5],
    [78, 80, 5],
  ] as const) {
    context.beginPath();
    context.arc(x, y, size, 0, Math.PI * 2);
    context.fill();
  }
  context.fillStyle = "rgba(255, 255, 255, 0.85)";
  context.beginPath();
  context.ellipse(54, 50, 6, 3.5, -0.6, 0, Math.PI * 2);
  context.fill();
}

/** The heart of a boss: a glossy red heart with the line and the black spots of a ladybug. */
function paintHeart(context: Context): void {
  const outline = () => {
    context.beginPath();
    context.moveTo(64, 106);
    context.bezierCurveTo(22, 78, 16, 52, 24, 38);
    context.bezierCurveTo(34, 20, 56, 24, 64, 42);
    context.bezierCurveTo(72, 24, 94, 20, 104, 38);
    context.bezierCurveTo(112, 52, 106, 78, 64, 106);
    context.closePath();
  };
  const red = context.createRadialGradient(44, 44, 4, 64, 62, 50);
  red.addColorStop(0, "#ff7a62");
  red.addColorStop(0.5, "#e3262e");
  red.addColorStop(1, "#a80f1a");
  inked(context, outline, red);
  // The line between the wing covers, and the spots.
  context.strokeStyle = "#1a0d10";
  context.lineWidth = 3.5;
  context.beginPath();
  context.moveTo(64, 42);
  context.lineTo(64, 104);
  context.stroke();
  context.fillStyle = "#16090b";
  for (const [x, y, size] of [
    [46, 56, 7],
    [82, 56, 7],
    [53, 80, 5.5],
    [75, 80, 5.5],
    [92, 42, 4.5],
  ] as const) {
    context.beginPath();
    context.arc(x, y, size, 0, Math.PI * 2);
    context.fill();
  }
  context.fillStyle = "rgba(255, 255, 255, 0.9)";
  context.beginPath();
  context.ellipse(36, 38, 8, 4.5, -0.7, 0, Math.PI * 2);
  context.fill();
}

/** A charge of the chestnut rocket: a glossy chestnut with its light base. */
function paintChestnut(context: Context): void {
  const brown = context.createRadialGradient(54, 54, 4, 64, 66, 32);
  brown.addColorStop(0, "#b06a32");
  brown.addColorStop(1, "#5a2d12");
  inked(
    context,
    () => {
      context.beginPath();
      context.moveTo(64, 34);
      context.bezierCurveTo(92, 40, 96, 76, 82, 90);
      context.quadraticCurveTo(64, 98, 46, 90);
      context.bezierCurveTo(32, 76, 36, 40, 64, 34);
      context.closePath();
    },
    brown,
  );
  context.fillStyle = "#d8b98a";
  context.beginPath();
  context.ellipse(64, 86, 16, 6, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "rgba(255, 240, 220, 0.8)";
  context.beginPath();
  context.ellipse(54, 50, 6, 3.5, -0.7, 0, Math.PI * 2);
  context.fill();
}

/** A charge of the silk bomb: a white ball of silk with threads around it. */
function paintSilk(context: Context): void {
  const white = context.createRadialGradient(56, 54, 4, 64, 64, 30);
  white.addColorStop(0, "#ffffff");
  white.addColorStop(1, "#c9c4b8");
  inked(
    context,
    () => {
      context.beginPath();
      context.arc(64, 64, 27, 0, Math.PI * 2);
    },
    white,
  );
  context.strokeStyle = "rgba(120, 112, 100, 0.7)";
  context.lineWidth = 1.6;
  for (let thread = 0; thread < 5; thread++) {
    context.beginPath();
    context.ellipse(64, 64, 26, 9 + thread * 3, thread * 0.7, 0, Math.PI * 2);
    context.stroke();
  }
}

/** The shield of dew: a clear drop of dew with a light blue shine. */
function paintDew(context: Context): void {
  const dew = context.createRadialGradient(56, 58, 3, 64, 70, 32);
  dew.addColorStop(0, "#f4fdff");
  dew.addColorStop(0.5, "#a6e6ff");
  dew.addColorStop(1, "#3fa6d8");
  inked(
    context,
    () => {
      context.beginPath();
      context.moveTo(64, 30);
      context.bezierCurveTo(74, 46, 92, 60, 88, 78);
      context.arc(64, 76, 24, 0.08, Math.PI - 0.08);
      context.bezierCurveTo(36, 60, 54, 46, 64, 30);
      context.closePath();
    },
    dew,
  );
  context.fillStyle = "rgba(255, 255, 255, 0.95)";
  context.beginPath();
  context.ellipse(55, 70, 6, 10, 0.3, 0, Math.PI * 2);
  context.fill();
}

/** The rush of sugar: a white cube of sugar, seen a little from the side, with sparkles. */
function paintSugar(context: Context): void {
  const face = (points: [number, number][], fill: string) => {
    inked(
      context,
      () => {
        context.beginPath();
        points.forEach(([x, y], index) => {
          if (index === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        });
        context.closePath();
      },
      fill,
    );
  };
  face(
    [
      [64, 34],
      [90, 46],
      [64, 58],
      [38, 46],
    ],
    "#ffffff",
  );
  face(
    [
      [38, 46],
      [64, 58],
      [64, 90],
      [38, 78],
    ],
    "#e3e8f2",
  );
  face(
    [
      [64, 58],
      [90, 46],
      [90, 78],
      [64, 90],
    ],
    "#c9d0e0",
  );
  // Grains of sugar on the top, and sparkles around the cube.
  context.fillStyle = "#c9d0e0";
  for (const [x, y] of [
    [58, 44],
    [70, 48],
    [64, 40],
  ] as const) {
    context.fillRect(x, y, 3, 3);
  }
  const sparkle = (x: number, y: number, size: number) => {
    context.fillStyle = "#fff6b8";
    context.beginPath();
    context.moveTo(x, y - size);
    context.lineTo(x + size * 0.3, y - size * 0.3);
    context.lineTo(x + size, y);
    context.lineTo(x + size * 0.3, y + size * 0.3);
    context.lineTo(x, y + size);
    context.lineTo(x - size * 0.3, y + size * 0.3);
    context.lineTo(x - size, y);
    context.lineTo(x - size * 0.3, y - size * 0.3);
    context.closePath();
    context.fill();
  };
  sparkle(30, 34, 8);
  sparkle(98, 88, 7);
  sparkle(100, 30, 5);
}

/** A charge of the snowberries: three white berries on a green twig. */
function paintBerries(context: Context): void {
  context.strokeStyle = "#6b8a3a";
  context.lineWidth = 6;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(64, 66);
  context.quadraticCurveTo(70, 42, 88, 32);
  context.stroke();
  for (const [x, y] of [
    [49, 60],
    [80, 64],
    [62, 80],
  ] as const) {
    const white = context.createRadialGradient(x - 5, y - 6, 2, x, y, 17);
    white.addColorStop(0, "#ffffff");
    white.addColorStop(1, "#cfdcd2");
    inked(
      context,
      () => {
        context.beginPath();
        context.arc(x, y, 16, 0, Math.PI * 2);
      },
      white,
    );
    context.fillStyle = "#5a4632";
    context.beginPath();
    context.arc(x + 3, y + 7, 2.4, 0, Math.PI * 2);
    context.fill();
  }
}

/** A charge of the touch-me-not: a fat green pod with light ribs on its stalk. */
function paintBalsam(context: Context): void {
  context.save();
  context.translate(64, 66);
  context.rotate(0.35);
  context.strokeStyle = "#6b8a3a";
  context.lineWidth = 6;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(0, -26);
  context.quadraticCurveTo(2, -38, 12, -42);
  context.stroke();
  const green = context.createRadialGradient(-6, -10, 2, 0, 0, 32);
  green.addColorStop(0, "#f0f9b0");
  green.addColorStop(0.45, "#b4d84c");
  green.addColorStop(1, "#6f9c2c");
  inked(
    context,
    () => {
      context.beginPath();
      context.moveTo(0, -30);
      context.bezierCurveTo(18, -24, 22, 4, 13, 14);
      context.bezierCurveTo(8, 22, 3, 24, 0, 34);
      context.bezierCurveTo(-3, 24, -8, 22, -13, 14);
      context.bezierCurveTo(-22, 4, -18, -24, 0, -30);
      context.closePath();
    },
    green,
  );
  context.strokeStyle = "rgba(58, 92, 18, 0.7)";
  context.lineWidth = 2.6;
  for (const bend of [-11, 0, 11]) {
    context.beginPath();
    context.moveTo(0, -26);
    context.quadraticCurveTo(bend, -2, 0, 28);
    context.stroke();
  }
  context.restore();
}

/** A charge of the champagne cork: the cork with its golden cap, and bubbles of foam. */
function paintCork(context: Context): void {
  context.save();
  context.translate(64, 64);
  context.rotate(0.4);
  const brown = context.createLinearGradient(-24, 0, 24, 0);
  brown.addColorStop(0, "#f0c98c");
  brown.addColorStop(1, "#b97d3d");
  inked(
    context,
    () => {
      context.beginPath();
      context.moveTo(-21, -16);
      context.bezierCurveTo(-21, -42, 21, -42, 21, -16);
      context.bezierCurveTo(21, -7, 16, -4, 13, -2);
      context.bezierCurveTo(15, 10, 18, 18, 19, 24);
      context.bezierCurveTo(14, 34, -14, 34, -19, 24);
      context.bezierCurveTo(-18, 18, -15, 10, -13, -2);
      context.bezierCurveTo(-16, -4, -21, -7, -21, -16);
      context.closePath();
    },
    brown,
  );
  context.fillStyle = "#f2c53d";
  context.beginPath();
  context.ellipse(0, -27, 15, 7, 0, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "rgba(110, 66, 24, 0.75)";
  context.lineWidth = 3;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(-12, -2);
  context.quadraticCurveTo(0, 4, 12, -2);
  for (const [x, y] of [
    [-7, 11],
    [5, 17],
    [-2, 24],
  ] as const) {
    context.moveTo(x, y);
    context.lineTo(x + 3, y);
  }
  context.stroke();
  context.restore();
  for (const [x, y, radius] of [
    [38, 92, 9],
    [55, 101, 6],
    [29, 78, 5],
  ] as const) {
    inked(
      context,
      () => {
        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
      },
      "#fff6dc",
    );
  }
}

/**
 * A charge of the bark doll: a small ladybug of brown bark with grain lines and carved spots. It is brown, not red: it
 * is not the spot of Seven.
 */
function paintDoll(context: Context): void {
  context.save();
  context.translate(64, 68);
  inked(
    context,
    () => {
      context.beginPath();
      context.ellipse(0, -30, 15, 11, 0, 0, Math.PI * 2);
    },
    "#4a2c18",
  );
  const bark = context.createLinearGradient(-30, 0, 30, 0);
  bark.addColorStop(0, "#b07a4c");
  bark.addColorStop(1, "#6e4428");
  inked(
    context,
    () => {
      context.beginPath();
      context.ellipse(0, 2, 30, 31, 0, 0, Math.PI * 2);
    },
    bark,
  );
  context.strokeStyle = "#4a2c18";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(0, -28);
  context.lineTo(0, 32);
  context.stroke();
  context.strokeStyle = "rgba(230, 196, 150, 0.7)";
  context.lineWidth = 2;
  context.lineCap = "round";
  context.beginPath();
  for (const side of [-1, 1]) {
    context.moveTo(side * 22, -8);
    context.quadraticCurveTo(side * 12, 0, side * 16, 12);
  }
  context.stroke();
  context.fillStyle = "#4a2c18";
  for (const [x, y] of [
    [-14, -12],
    [14, -12],
    [-17, 6],
    [17, 6],
    [-9, 20],
    [9, 20],
  ] as const) {
    context.beginPath();
    context.arc(x, y, 5, 0, Math.PI * 2);
    context.fill();
  }
  context.fillStyle = "#f2e2c0";
  for (const x of [-6, 6]) {
    context.beginPath();
    context.arc(x, -33, 3, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

/** PROTOTYPE: a charge of the whirl spring: a coil of brass with a teal key. */
function paintSpring(context: Context): void {
  context.save();
  context.translate(64, 64);
  context.lineCap = "round";
  for (const [width, color] of [
    [11, "#2b1a0c"],
    [6, "#d9a640"],
  ] as const) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.beginPath();
    for (let step = 0; step <= 120; step++) {
      const turn = (step / 120) * Math.PI * 6;
      const radius = 4 + (step / 120) * 34;
      const x = Math.cos(turn) * radius;
      const y = Math.sin(turn) * radius;
      if (step === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();
  }
  for (const side of [-1, 1]) {
    inked(
      context,
      () => {
        context.beginPath();
        context.ellipse(side * 14, 0, 8, 11, 0, 0, Math.PI * 2);
      },
      "#17a59c",
    );
  }
  context.restore();
}

/** PROTOTYPE: a charge of the air vortex: a white spiral of air with a green leaf. */
function paintVortex(context: Context): void {
  context.save();
  context.translate(64, 64);
  context.lineCap = "round";
  for (const [width, color] of [
    [12, "#2b1a0c"],
    [7, "#eef6ff"],
  ] as const) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.beginPath();
    for (let step = 0; step <= 100; step++) {
      const turn = (step / 100) * Math.PI * 4.5;
      const radius = 3 + (step / 100) * 36;
      const x = Math.cos(turn) * radius;
      const y = -Math.sin(turn) * radius;
      if (step === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();
  }
  inked(
    context,
    () => {
      context.beginPath();
      context.ellipse(28, -26, 6, 12, 0.7, 0, Math.PI * 2);
    },
    "#7fa64a",
  );
  context.restore();
}

/** A charge of the special weapon of Seven. */
function paintCharge(context: Context, special: SpecialWeapon): void {
  switch (special) {
    case "rocket":
      paintChestnut(context);
      return;
    case "silk":
      paintSilk(context);
      return;
    case "berries":
      paintBerries(context);
      return;
    case "balsam":
      paintBalsam(context);
      return;
    case "cork":
      paintCork(context);
      return;
    case "doll":
      paintDoll(context);
      return;
    case "spring":
      paintSpring(context);
      return;
    case "vortex":
      paintVortex(context);
      return;
  }
}

/** What a drop holds. A charge shows the special weapon of Seven. */
export function paintContent(kind: DropKind, special: SpecialWeapon): CanvasTexture {
  return texture((context) => {
    switch (kind) {
      case "spot":
        paintSpot(context);
        return;
      case "heart":
      case "little-heart":
        paintHeart(context);
        return;
      case "charge":
        paintCharge(context, special);
        return;
      case "shield":
        paintDew(context);
        return;
      case "rush":
        paintSugar(context);
        return;
    }
  });
}
