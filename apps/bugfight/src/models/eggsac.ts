import { type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, ease, keys, wave } from "./pose.ts";

// The egg sac of the spider mother: a round ball of white silk, seen from the front. Loose threads lie over it. The
// eggs show as small shadows through the silk. As it ripens, it swells, and the eggs in it move: the young spiderlings
// wake. Its input `ripe` goes from 0 to 1.

const SILK = "#f4f1e6";
const LOOSE = "#e2ddd0";
const EGG = "#cfc6a8";

/** The small shadows of the eggs: their place on the front of the ball. */
const EGGS: [number, number][] = [
  [-4, 3],
  [3, 4.5],
  [5, -2],
  [-2, -4],
  [0.5, 0],
  [-5.5, -1],
];

/** The shadow of one egg through the silk. */
function egg(x: number, y: number, index: number): Part {
  return {
    name: `egg-${String(index + 1)}`,
    at: [x, y, 9.4],
    shape: { kind: "sphere", size: [2.4, 2.4, 1.2] },
    color: EGG,
    outline: false,
  };
}

const root: Part = {
  name: "body",
  parts: [
    {
      name: "sac",
      shape: { kind: "sphere", size: [13, 13.5, 11] },
      color: SILK,
      // Silk is matte.
      shine: 0,
      parts: [
        ...EGGS.map(([x, y], index) => egg(x, y, index)),
        {
          // Loose threads over the ball: two thin rings.
          name: "thread-1",
          turn: [0.3, 0.5, 0],
          shape: { kind: "torus", radius: 12.6, tube: 0.35 },
          color: LOOSE,
          outline: false,
        },
        {
          name: "thread-2",
          turn: [-0.4, -0.7, 0.6],
          shape: { kind: "torus", radius: 12.4, tube: 0.3 },
          color: LOOSE,
          outline: false,
        },
        {
          // The tuft of silk at the top, where it hangs.
          name: "tuft",
          at: [0, 12.5, 0],
          shape: { kind: "sphere", size: [3, 3.4, 3] },
          color: SILK,
          shine: 0,
        },
      ],
    },
  ],
};

function pose(input: FigureInput): FigurePose {
  const { time } = input;
  const t = input.motionTime;
  const ripe = input.ripe ?? (input.motion === "ripen" ? Math.min(t / 4, 1) : 0);
  // It swells as it ripens, and it twitches more and more: the spiderlings move in it.
  const twitch = ripe * ripe * wave(time, 6) * 0.06;
  const eggs: FigurePose["parts"] = {};
  EGGS.forEach((_, index) => {
    eggs[`egg-${String(index + 1)}`] = {
      move: [
        wave(time, 3, index * 0.17) * ripe * 0.8,
        wave(time, 2.6, index * 0.29) * ripe * 0.8,
        0,
      ],
    };
  });
  const base = addPoses(
    {
      sac: {
        grow: [1 + 0.18 * ripe + twitch, 1 + 0.18 * ripe - twitch, 1 + 0.18 * ripe],
        turn: [0, 0, wave(time, 0.5) * 0.08],
      },
    },
    eggs,
  );
  switch (input.motion) {
    case "hit": {
      const squash = 1 - ease(t / 0.25);
      return {
        parts: addPoses(base, { sac: { grow: [1 + 0.15 * squash, 1 - 0.12 * squash, 1] } }),
        flash: squash,
      };
    }
    case "death": {
      // It bursts: it grows fast and is gone. The splinters of the effects show the silk.
      const size = keys(
        [
          [0, 1.2],
          [0.08, 1.5],
          [0.2, 0],
        ],
        t,
      );
      return { parts: addPoses(base, { body: { grow: size } }), flash: 1 };
    }
    default:
      return { parts: base, flash: 0 };
  }
}

export const eggsac: Figure = {
  name: "eggsac",
  label: "Eikokon",
  spec: { root },
  motions: [
    { name: "ripen", label: "Reifen", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.25 },
    { name: "death", label: "Platzen", seconds: 0.5 },
  ],
  pose,
};
