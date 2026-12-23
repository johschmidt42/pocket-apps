import { companionFigure } from "./companion.ts";
import { pair, type Part } from "./model.ts";
import { bothSides, ease, wave, type Vec3 } from "./pose.ts";

// The little blue butterfly that flies with Seven: the other companion that the mentor offers in chapter 3
// (`sim/companion.ts`). It shoots as the little firefly does, but nothing else is the same (the user, 2026-12-23: a
// bumblebee was "noch viel zu ähnlich"). The firefly is slim, brown and yellow, and it buzzes. The butterfly is wide and
// sky blue: four large wings and a small white body, and it flaps slowly. No enemy of the game is blue with white fur.

const EDGE = "#1f2f73";
const BLUE = "#45b4ff";
const PALE = "#b5ecff";
const DOT = "#ffffff";
const FUR = "#fbf6ee";
const FUR_SHADE = "#cfd8ee";
const LEG = "#2a2f55";
const EYE = "#1b1a33";
const CHEEK = "#ff8fb0";
const POLLEN = "#ffc93d";

/** The time of one hop of joy. */
const HOPS = { seconds: 0.9, count: 2, high: 9 } as const;

/** A flat patch on a wing. */
const patch = (name: string, at: Vec3, size: Vec3, color: string): Part => ({
  name,
  at,
  shape: { kind: "sphere", size },
  color,
  surface: "flat",
  outline: false,
});

/** The front and the rear wing on the right side: each one turns around its joint at the body. */
const wings: Part[] = [
  {
    name: "wing-rear-right",
    at: [2, -2, 1.4],
    turn: [0, 0, -0.62],
    shape: { kind: "sphere", size: [8.6, 6.8, 0.6] },
    shapeAt: [8.4, 0, 0],
    color: EDGE,
    parts: [
      patch("rear-blue-right", [7.8, 0.2, 0.6], [6.9, 5.2, 0.5], BLUE),
      patch("rear-pale-right", [5.6, 0.3, 1], [3.6, 2.8, 0.4], PALE),
      patch("rear-dot-right", [15, -1.2, 0.6], [0.9, 0.9, 0.4], DOT),
      patch("rear-dot-low-right", [13.2, -4, 0.6], [0.8, 0.8, 0.4], DOT),
    ],
  },
  {
    name: "wing-right",
    at: [2.2, 2.4, 2.6],
    turn: [0, 0, 0.5],
    shape: { kind: "sphere", size: [12.4, 8.4, 0.6] },
    shapeAt: [12, 0, 0],
    color: EDGE,
    parts: [
      patch("front-blue-right", [11, 0, 0.6], [10.2, 6.7, 0.5], BLUE),
      patch("front-pale-right", [7.6, -0.2, 1], [5.4, 3.7, 0.4], PALE),
      patch("front-dot-high-right", [20.4, 3.9, 0.6], [1.1, 1.1, 0.4], DOT),
      patch("front-dot-right", [22.6, 0.6, 0.6], [1.2, 1.2, 0.4], DOT),
      patch("front-dot-low-right", [21.4, -2.9, 0.6], [1, 1, 0.4], DOT),
    ],
  },
];

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      shape: { kind: "sphere", size: [4.8, 5, 4.4] },
      color: FUR,
      parts: [
        ...wings.flatMap((wing) => pair(wing)),
        {
          name: "abdomen",
          at: [0, -3.4, 0],
          shape: { kind: "sphere", size: [3, 6.4, 3] },
          shapeAt: [0, -4.6, 0],
          color: FUR_SHADE,
        },
        {
          // A grain of pollen under its chin: it gets brighter until the next shot.
          name: "pollen",
          at: [0, 2.6, 4.2],
          shape: { kind: "sphere", size: [2.2, 2, 1.6] },
          color: POLLEN,
          surface: "flat",
        },
        {
          name: "head",
          at: [0, 8.2, 2.2],
          shape: { kind: "sphere", size: [6, 5.4, 5] },
          color: FUR,
          parts: [
            ...pair({
              name: "eye-right",
              at: [2.6, 0.9, 3.9],
              shape: { kind: "sphere", size: [1.7, 2.3, 1.2] },
              color: EYE,
              surface: "flat",
              outline: false,
              parts: [patch("spark-right", [0.4, 0.8, 1], [0.7, 0.8, 0.3], DOT)],
            }),
            ...pair(patch("cheek-right", [4, -1.7, 3], [1.3, 0.9, 0.7], CHEEK)),
            ...pair({
              // A long feeler that rolls in at its end.
              name: "antenna-right",
              at: [1.6, 4.4, 1.2],
              turn: [0, 0, -0.35],
              shape: { kind: "capsule", radius: 0.6, length: 5 },
              shapeAt: [0, 3, 0],
              color: LEG,
              parts: [
                {
                  name: "antenna-end-right",
                  at: [0, 6, 0],
                  turn: [0, 0, -1.3],
                  shape: { kind: "capsule", radius: 0.6, length: 2.6 },
                  shapeAt: [0, 1.6, 0],
                  color: LEG,
                  parts: [
                    {
                      name: "antenna-roll-right",
                      at: [0, 3.2, 0],
                      turn: [0, 0, -1.4],
                      shape: { kind: "capsule", radius: 0.6, length: 1.4 },
                      shapeAt: [0, 1, 0],
                      color: LEG,
                    },
                  ],
                },
              ],
            }),
          ],
        },
      ],
    },
  ],
};

export const butterfly = companionFigure({
  name: "butterfly",
  label: "Kleiner Schmetterling",
  root,
  // It lives slower than the firefly: the two never move in step.
  pace: 0.62,
  own: (light, time) => {
    // The wings open wide and close up: each beat lifts the body a little.
    const beat = wave(time, 2.6);
    const lift = 0.5 + 0.45 * beat;
    return {
      body: { move: [0, -1.6 * beat, 0] },
      ...bothSides("wing-right", { turn: [0, -lift, 0] }),
      ...bothSides("wing-rear-right", { turn: [0, -0.8 * lift, 0.08 * beat] }),
      pollen: { grow: 0.5 + 0.7 * light },
    };
  },
  // It hops and claps its wings. It does not turn around itself: only the firefly does.
  joy: (t) => {
    const part = Math.min(t / HOPS.seconds, 1);
    const hop = Math.abs(Math.sin(part * Math.PI * HOPS.count)) * (1 - 0.3 * ease(part));
    return {
      torso: {
        move: [0, HOPS.high * hop, 0],
        turn: [0, 0, 0.35 * Math.sin(part * Math.PI * 2 * HOPS.count)],
        grow: 1 + 0.18 * hop,
      },
      ...bothSides("wing-right", { turn: [0, 0.4 - 0.9 * hop, 0.2 * hop] }),
    };
  },
});
