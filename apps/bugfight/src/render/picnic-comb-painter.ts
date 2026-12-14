import { Color } from "three";

import type { SceneLights } from "./lights.ts";
import { createSheet, fill, softGround, stroke, WIDTH, type Painting } from "./paint-canvas.ts";
import { between, hsl, toneColor, wrapShifts, type Tone } from "./paint-shapes.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "comb" of the picnic: the paper shell of the nest of the paper wasps, where their queen lives.
 * A wasp chews old wood and lays it in narrow bows, one over the other: gray, beige and brown scales cover the walls of
 * the nest. The floor of combs itself is a picture of its own (`comb-floor-painter.ts`): it comes with this ground in the
 * arrival of the fight, and then it covers most of it. Nothing here is golden or pink.
 */

/** As the ground of the picnic. */
const FLOOR_SPEED = 30;
const TILE = 1200;
const SHELL: readonly Tone[] = [
  { hue: 30, saturation: 16, lightness: 24 },
  { hue: 26, saturation: 18, lightness: 19 },
  { hue: 36, saturation: 10, lightness: 29 },
  { hue: 22, saturation: 20, lightness: 15 },
  { hue: 34, saturation: 8, lightness: 22 },
];
const BASE: Tone = { hue: 26, saturation: 18, lightness: 16 };
const SHADE = (alpha: number) => hsl(22, 30, 4, alpha);

/** The scales of paper: each one has bands of different wood, and lies over the one before it. */
function paintShell(random: () => number): Painting {
  const sheet = createSheet(1200, 900, TILE);
  const { context } = sheet;
  fill(context, toneColor(BASE, 0), () => {
    context.rect(0, 0, WIDTH, TILE);
  });
  const rows = 10;
  for (let row = 0; row < rows; row++) {
    for (let place = -1; place < 9; place++) {
      const x = (place + (row % 2) / 2 + between(random, -0.12, 0.12)) * 210 + 60;
      const y = (row * TILE) / rows;
      const size = between(random, 130, 175);
      const bands = Array.from({ length: 8 }, () => ({
        tone: SHELL[Math.floor(random() * SHELL.length)] ?? BASE,
        lift: between(random, -3, 4),
      }));
      for (const shift of wrapShifts(y, size + 30, TILE)) {
        fill(context, SHADE(0.55), () => {
          context.ellipse(x + 5, y + shift + 12, size * 1.02, size * 1.02, 0, 0, 2 * Math.PI);
        });
        bands.forEach(({ tone, lift }, index) => {
          const radius = size * (1 - index / bands.length);
          fill(context, toneColor(tone, lift), () => {
            context.ellipse(x, y + shift - index * 4, radius, radius, 0, 0, 2 * Math.PI);
          });
          stroke(context, SHADE(0.35), 2, () => {
            context.ellipse(x, y + shift - index * 4, radius, radius, 0, 0, Math.PI);
          });
        });
      }
    }
  }
  return { canvas: softGround(sheet, 0.6, toneColor(BASE, 0)), tile: TILE };
}

/** A clear layer: nothing lies on the shell, and nothing passes over it. */
function paintNothing(): Painting {
  return { canvas: createSheet(16, 16, TILE).canvas, tile: TILE };
}

/** The lights of the hall: the day shines through the paper walls, warm and dull, with a cool light from the door. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#fff0d8", strength: 2, from: [-0.7, 0.7, 0.9] },
    { color: "#cfdcf0", strength: 0.45, from: [0.8, -0.4, 0.8] },
  ],
  around: { color: "#f0e8e0", strength: 0.9 },
};

/** The form "comb": the hall of combs in the nest of the wasp queen. */
export const COMB_ART: SceneArt = {
  ground: { paint: paintShell, speed: FLOOR_SPEED },
  plants: { paint: paintNothing, speed: FLOOR_SPEED },
  workers: null,
  fliers: null,
  near: paintNothing,
  blur: paintNothing,
  haze: new Color(0.03, 0.02, 0.012),
  lights: LIGHTS,
  dust: 0.35,
};
