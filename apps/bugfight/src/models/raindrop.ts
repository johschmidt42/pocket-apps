import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { addPoses, ease, keys, wave, type Pose } from "./pose.ts";
import { teardropTip } from "./teardrop.ts";

// A big raindrop of the shower of rain, the hazard level of the tutorial: a glossy drop of water, round at the bottom
// and pointed at the top, as a child draws it. It has no face: it is weather, not an enemy. Its bright shine makes it
// a target: Seven can burst it for pollen. +y is up, +z is to the camera.

const WATER = "#4fa9ec";
const WATER_LIGHT = "#9fd8ff";
const SHINE = "#ffffff";

/** The radius of the round bottom of the drop. */
const DROP_RADIUS = 32;

/** The pointed top: its point is 2.1 radii over the middle of the ball. */
const TIP = teardropTip(DROP_RADIUS, 2.1);

const root: Part = {
  name: "body",
  parts: [
    {
      // The round bottom: most of the drop.
      name: "drop",
      at: [0, -12, 0],
      shape: { kind: "sphere", size: [DROP_RADIUS, DROP_RADIUS, DROP_RADIUS * 0.92] },
      color: WATER,
      surface: "soft",
      parts: [
        {
          // The pointed top: a cone that touches the ball all around (its sides are tangents of the ball). Thus the
          // drop has no edge. A cone looks better with no outline: the round bottom has one.
          name: "tip",
          at: [0, TIP.middle, 0],
          shape: { kind: "cone", radius: TIP.radius, length: TIP.length },
          color: WATER,
          surface: "soft",
          outline: false,
        },
        {
          // The light that the water lets through glows at the bottom, on the side away from the sun.
          name: "glow",
          at: [6.4, -16, 16],
          shape: { kind: "sphere", size: [17.6, 11.2, 8] },
          color: WATER_LIGHT,
          surface: "flat",
          outline: false,
        },
        {
          // The long shine of the sun at the top left.
          name: "shine",
          at: [-13, 10, 25],
          turn: [0, 0, 0.4],
          shape: { kind: "sphere", size: [4, 10, 2] },
          color: SHINE,
          surface: "flat",
          outline: false,
        },
        {
          name: "shine-dot",
          at: [-19, -4, 22],
          shape: { kind: "sphere", size: [2.6, 2.6, 1.4] },
          color: SHINE,
          surface: "flat",
          outline: false,
        },
      ],
    },
  ],
};

/** The motion in the fall: the water wobbles. */
function fall(input: FigureInput): Pose {
  const wobble = wave(input.time, 2.4) * 0.05;
  return { body: { grow: [1 + wobble, 1 - wobble, 1 + wobble] } };
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  switch (input.motion) {
    case "hit": {
      // A stone dents it: it squashes and springs back.
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(fall(input), { body: { grow: [1 + 0.22 * squash, 1 - 0.2 * squash, 1] } }),
        flash: squash,
      };
    }
    case "death": {
      // It splashes: it gets wide and flat, and it is gone. The splinters are the splash.
      const wide = keys(
        [
          [0, 1],
          [0.08, 1.6],
          [0.2, 0],
        ],
        t,
      );
      const flat = keys(
        [
          [0, 1],
          [0.08, 0.45],
          [0.2, 0],
        ],
        t,
      );
      return { parts: { body: { grow: [wide, flat, wide] } }, flash: 1 - ease(t / 0.12) };
    }
    default:
      return { parts: fall(input), flash: 0 };
  }
}

export const raindrop: Figure = {
  name: "raindrop",
  label: "Regentropfen",
  spec: { root },
  motions: [
    { name: "fall", label: "Fallen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    // As long as the dead figure stays (`DEATH_SECONDS` in `render/enemies-view.ts`): it stays gone after its splash.
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
