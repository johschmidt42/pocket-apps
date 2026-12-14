import { MILLIPEDE } from "../content/longlegs.ts";
import {
  pair,
  prefixParts,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The millipede from above: +y is forward (its head). A string of round beads, black and shiny as lacquer, each one with a
// pale ring behind it. Two pairs of pale legs on each segment: all of them move in waves that run to the front. Its face is
// peaceful: two large sleepy eyes and two short clubs of feelers that tap the floor.
// In the game, `render/millipedes-view.ts` draws the segments (all in a few draw calls) from the same parts.

const SHELL = "#3b2c4d";
const SHELL_DARK = "#241a33";
const PLATE = "#57447a";
const RING = "#f0dcae";
const LEG = "#f4e3c2";
const LEG_TIP = "#b98a5e";
const EYE = "#fff6dc";
const PUPIL = "#1a0c10";
const LID = "#4a3862";
const FEELER = "#c99a68";

/** The length of its death. */
export const MILLIPEDE_DEATH_SECONDS = 0.8;

/** A segment without its legs: the bead, its back with a soft light, and the pale ring at its rear. */
export const SEGMENT_BEAD: Part = {
  name: "bead",
  parts: [
    {
      name: "ring",
      at: [0, -12.5, -1.5],
      shape: { kind: "sphere", size: [18.6, 6, 13] },
      color: RING,
    },
    {
      name: "shell",
      at: [0, 1.5, 0],
      shape: { kind: "sphere", size: [22, 15.4, 17] },
      color: SHELL,
    },
    {
      name: "saddle",
      at: [0, 3, 8.5],
      shape: { kind: "sphere", size: [12.5, 8, 8.6] },
      color: PLATE,
      outline: false,
    },
  ],
};

/** The pores at the sides of a segment: they let the stinking juice out. They glow before that. */
export const SEGMENT_PORES: Part = {
  name: "pores",
  parts: pair({
    name: "pore-right",
    at: [15.5, 2, 13],
    shape: { kind: "sphere", size: [3.6, 3.6, 2.4] },
    color: "#ff3f8e",
    surface: "flat",
  }),
};

/** One leg: it goes out along +x, up to its knee and down to its small dark foot. Its joint is at its root. */
export const MILLIPEDE_LEG: Part = {
  name: "leg",
  parts: [
    {
      name: "thigh",
      at: [6, 1.2, 0],
      turn: [0, 0, -Math.PI / 2 + 0.2],
      shape: { kind: "capsule", radius: 2.4, length: 12 },
      color: LEG,
    },
    {
      name: "shin",
      at: [18.5, -0.8, -2],
      turn: [0, 0, -Math.PI / 2 - 0.45],
      shape: { kind: "capsule", radius: 1.9, length: 11 },
      color: LEG,
    },
    {
      name: "toe",
      at: [25.5, -4.4, -3],
      shape: { kind: "sphere", size: [2.5, 2, 1.8] },
      color: LEG_TIP,
      outline: false,
    },
  ],
};

/** The places of the two legs of one side, along the segment. */
export const LEG_PLACES = [5.8, -9.4] as const;
/** The roots of the legs are this far from the middle of the body, and this far under it. */
export const LEG_ROOT = { side: 17, under: -9 };
/** A wave of the legs is this long, and this many waves pass in one second. */
const WAVE_LONG = 168;
export const WAVES_PER_SECOND = 1.9;

/**
 * The turn of a leg at a place `behind` the head. The wave runs to the front, as on a real one. A leg goes back slowly (it
 * pushes) and comes forward fast, lifted: then it looks shorter. `time`: the waves that passed.
 */
export function legSwing(
  behind: number,
  time: number,
  side: 1 | -1,
): { turn: number; long: number } {
  const part = time + behind / WAVE_LONG + (side === 1 ? 0 : 0.06);
  const own = part - Math.floor(part);
  const air = own < 0.38;
  const way = air ? -1 + 2 * ease(own / 0.38) : 1 - (2 * (own - 0.38)) / 0.62;
  return { turn: way * 0.5, long: air ? 1 - 0.3 * Math.sin((Math.PI * own) / 0.38) : 1.08 };
}

/** The segments that the figure shows behind its head. In the game, it shows none (`follower: false`). */
const SHOWN = [1, 2, 3, 4, 5, 6] as const;
/** In the gallery, the middle of the string is in the middle of the picture. */
const GALLERY: Vec3 = [0, 78, 0];

const shownLegs = (number: number) =>
  LEG_PLACES.map((y, index): Part => {
    const name = `limb-${String(number)}-${String(index)}-right`;
    return {
      name,
      at: [LEG_ROOT.side, y, LEG_ROOT.under],
      parts: (MILLIPEDE_LEG.parts ?? []).map((part) => prefixParts(part, `${name}-`)),
    };
  });

const shownSegment = (number: number): Part => ({
  name: `segment-${String(number)}`,
  at: [0, -number * MILLIPEDE.spacing, -number * 0.8],
  parts: [
    ...shownLegs(number).flatMap(pair),
    prefixParts(SEGMENT_BEAD, `segment-${String(number)}-`),
  ],
});

const root: Part = {
  name: "body",
  parts: [
    ...SHOWN.map(shownSegment),
    {
      name: "torso",
      parts: [
        {
          // The plate behind the head lies over the neck as a collar.
          name: "collar-ring",
          at: [0, -13, -1],
          shape: { kind: "sphere", size: [22, 7, 14] },
          color: RING,
        },
        {
          name: "collar",
          at: [0, -3, 0],
          shape: { kind: "sphere", size: [25, 15, 17] },
          color: SHELL,
          shine: 0.9,
        },
        {
          name: "head",
          at: [0, 11, 1],
          parts: [
            {
              name: "skull",
              at: [0, 2, 0],
              shape: { kind: "sphere", size: [22, 17.5, 15] },
              color: SHELL,
              shine: 0.9,
            },
            {
              name: "brow",
              at: [0, -2, 9.5],
              shape: { kind: "sphere", size: [11, 7.5, 6] },
              color: PLATE,
              outline: false,
            },
            {
              name: "lip",
              at: [0, 15, -3],
              shape: { kind: "sphere", size: [12, 6, 7] },
              color: SHELL_DARK,
            },
            ...pair({
              name: "feeler-right",
              at: [11, 14, 0],
              turn: [0, 0, -0.7],
              shape: { kind: "capsule", radius: 2.6, length: 10 },
              shapeAt: [0, 6, 0],
              color: FEELER,
              parts: [
                {
                  name: "club-right",
                  at: [0, 13, 0],
                  turn: [0, 0, 1.1],
                  shape: { kind: "capsule", radius: 3.2, length: 8 },
                  shapeAt: [0, 5.5, 0],
                  color: FEELER,
                  parts: [
                    {
                      name: "tip-right",
                      at: [0, 12, 0],
                      shape: { kind: "sphere", size: [3.9, 4.4, 3.6] },
                      color: RING,
                    },
                  ],
                },
              ],
            }),
            ...pair({
              name: "eye-right",
              at: [11.5, 6.5, 8],
              shape: { kind: "sphere", size: [8.2, 8.6, 6] },
              color: EYE,
              shine: 0.8,
              parts: [
                {
                  name: "pupil-right",
                  at: [-0.6, 2.2, 5.1],
                  shape: { kind: "sphere", size: [3.3, 3.9, 1.1] },
                  color: PUPIL,
                  surface: "flat",
                  outline: false,
                },
                {
                  // The heavy lid: it lies over the back half of the eye.
                  name: "lid-right",
                  at: [0.2, -3.6, 2.4],
                  shape: { kind: "sphere", size: [8.8, 6.2, 5.4] },
                  color: LID,
                  outline: false,
                },
              ],
            }),
          ],
        },
      ],
    },
  ],
};

/** The way of the body to the side, `behind` the head, and its turn: a slow snake. */
function snake(behind: number, time: number): { x: number; turn: number } {
  const part = (behind / 250 + time * 0.24) * 2 * Math.PI;
  const amount = 15 * Math.min(behind / 90, 1);
  return { x: Math.sin(part) * amount, turn: (Math.cos(part) * amount * 2 * Math.PI) / 250 };
}

/** The segments behind the head with all their legs. `curl`: they roll up to the left, from 0 to 1. */
function tail(time: number, steps: number, curl = 0): Pose {
  const parts: Pose = {};
  // The string starts at the head, and each bead follows the turn of the one before it.
  let x = 0;
  let y = 0;
  let heading = 0;
  for (const number of SHOWN) {
    const behind = number * MILLIPEDE.spacing;
    const bent = snake(behind, time);
    heading += curl * (1.28 - number * 0.1);
    x += -Math.sin(heading) * -MILLIPEDE.spacing;
    y += Math.cos(heading) * -MILLIPEDE.spacing;
    parts[`segment-${String(number)}`] = {
      move: [x + bent.x * (1 - curl), y + behind, 0],
      turn: [0, 0, heading + bent.turn * (1 - curl)],
    };
    LEG_PLACES.forEach((place, index) => {
      for (const side of [1, -1] as const) {
        const { turn, long } = legSwing(behind - place, steps, side);
        const name = `limb-${String(number)}-${String(index)}-${side === 1 ? "right" : "left"}`;
        parts[name] = { turn: [0, 0, side * turn], grow: [long * (1 - 0.5 * curl), 1, 1] };
      }
    });
  }
  return parts;
}

/** The lids: 0 is sleepy as at rest, 1 is wide open, less than 0 is shut. */
function lids(open: number): Pose {
  return bothSides("lid-right", {
    move: [0, open >= 0 ? -4.4 * open : -5.2 * open, open < 0 ? -2.4 * open : 0],
    grow: [1, open >= 0 ? 1 - 0.45 * open : 1 - 0.25 * open, 1],
  });
}

/** The feelers tap the floor in turns. Now and then, it blinks slowly. */
function face(time: number): Pose {
  const tap = (phase: number): Vec3 => [0, 0, wave(time, 1.6, phase) * 0.24];
  const blink = Math.max(1 - Math.abs(((time + 1) % 3.4) - 0.2) / 0.2, 0);
  return addPoses(
    bothSides("feeler-right", { turn: tap(0) }, { turn: tap(0.45) }),
    bothSides("club-right", { turn: tap(0.2) }, { turn: tap(0.7) }),
    { head: { turn: [0, 0, wave(time, 0.36) * 0.1] } },
    lids(-blink),
  );
}

function death(time: number, t: number): FigurePose {
  const size = keys(
    [
      [0, 1],
      [0.09, 1.3],
      [0.22, 1],
      [MILLIPEDE_DEATH_SECONDS - 0.2, 0.9],
      [MILLIPEDE_DEATH_SECONDS, 0],
    ],
    t,
  );
  return {
    parts: addPoses(
      tail(time, time * 4),
      { torso: { turn: [0, 0, t * 3.2], grow: size } },
      lids(1),
      bothSides("eye-right", { grow: 1.2 }),
      bothSides("feeler-right", { turn: [0, 0, -0.8 * ease(t / 0.2)] }),
      Object.fromEntries(
        SHOWN.map((number) => [
          `segment-${String(number)}`,
          { grow: 1 - ease((t - 0.1 - number * 0.06) / 0.2) },
        ]),
      ),
    ),
    flash: 1 - ease(t / 0.15),
  };
}

function pose(input: FigureInput): FigurePose {
  const shown = moving(input);
  if (input.follower !== false)
    return { ...shown, parts: addPoses(shown.parts, { body: { move: GALLERY, grow: 0.92 } }) };
  const parts = { ...shown.parts };
  for (const number of SHOWN) parts[`segment-${String(number)}`] = { grow: 0 };
  return { ...shown, parts };
}

function moving({ motion, motionTime: t, time }: FigureInput): FigurePose {
  const steps = time * WAVES_PER_SECOND;
  switch (motion) {
    case "roll": {
      // It shuts its eyes and pulls in its feelers: it wants only peace.
      const shut = ease(t / 0.25);
      return {
        parts: addPoses(
          tail(time, steps * (1 + shut), shut),
          { head: { move: [0, -5 * shut, 0], grow: [1 + 0.06 * shut, 1 - 0.08 * shut, 1] } },
          lids(-shut),
          bothSides("feeler-right", { turn: [0, 0, 1.5 * shut], grow: 1 - 0.35 * shut }),
        ),
        flash: 0,
      };
    }
    case "spray": {
      // It strains: the body swells and trembles, the eyes are wide open.
      const swell = ease(t / 0.5);
      const pulse = wave(time, 3.2) * 0.05 * swell;
      return {
        parts: addPoses(
          tail(time, 0, 1),
          {
            torso: { grow: 1 + 0.07 * swell + pulse, move: [wave(time, 17) * 1.1, 0, 0] },
          },
          lids(swell),
          bothSides("eye-right", { grow: 1 + 0.15 * swell }),
          bothSides("pupil-right", { grow: 0.75 }),
          bothSides("feeler-right", { turn: [0, 0, 1.5 + pulse * 4], grow: 0.65 }),
        ),
        flash: t < 0.6 ? Math.max(wave(t * t * 3 + t * 2, 1), 0) * 0.4 : 0,
      };
    }
    case "hit": {
      const squash = 1 - ease(t / 0.22);
      return {
        parts: addPoses(tail(time, steps), face(time), lids(squash), {
          torso: { grow: [1 + 0.14 * squash, 1 - 0.12 * squash, 1], move: [0, -6 * squash, 0] },
        }),
        flash: squash,
      };
    }
    case "death":
      return death(time, t);
    default:
      return { parts: addPoses(tail(time, steps), face(time)), flash: 0 };
  }
}

export const millipede: Figure = {
  name: "millipede",
  label: "Tausendfüßer",
  spec: { root, shine: 0.6 },
  motions: [
    { name: "hover", label: "Kriechen", seconds: null },
    { name: "roll", label: "Einrollen", seconds: null },
    { name: "spray", label: "Sprühen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.22 },
    { name: "death", label: "Tod", seconds: MILLIPEDE_DEATH_SECONDS },
  ],
  pose,
};
