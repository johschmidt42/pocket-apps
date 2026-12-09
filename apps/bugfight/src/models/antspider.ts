import type { Figure, Part } from "./model.ts";
import { addPoses, wave, type Pose } from "./pose.ts";
import { spider } from "./spider.ts";

// A sister of the mechanic: an ant-mimic jumping spider (as Myrmarachne). She looks like an ant and lives among the
// ants of the nest without harm: she runs the workshops of the ant nest (see "The workshops of the ant nest" in
// CAMPAIGN.md). She has the teal sleeves, the belt and the goggles of her family, a dark red-brown fur, a long, narrow
// back body as an ant has, and a headband with false antennas: her disguise.

/** The colors of the mechanic that her sister has in red-brown, as an ant. */
const RECOLOR: Record<string, string> = {
  "#26232d": "#3b1a12",
  "#2f2b38": "#4a2217",
};

/** The false antennas on their headband: they bend forward and down, as the antennas of an ant. */
function falseAntenna(side: "right" | "left"): Part {
  const sign = side === "right" ? 1 : -1;
  return {
    name: `false-antenna-${side}`,
    at: [5 * sign, 13.5, 3],
    turn: [0.35, 0, -0.45 * sign],
    shape: { kind: "capsule", radius: 0.55, length: 11 },
    shapeAt: [0, 5.5, 0],
    color: "#2a120c",
    parts: [
      {
        name: `false-antenna-tip-${side}`,
        at: [0, 11, 0],
        turn: [1.1, 0, 0],
        shape: { kind: "capsule", radius: 0.5, length: 7 },
        shapeAt: [0, 3.5, 0],
        color: "#2a120c",
        parts: [
          {
            name: `false-antenna-ball-${side}`,
            at: [0, 7.2, 0],
            shape: { kind: "sphere", size: [1.3, 1.3, 1.3] },
            color: "#c23a2a",
          },
        ],
      },
    ],
  };
}

const headband: Part = {
  name: "headband",
  at: [0, 9.5, 0],
  turn: [0.2, 0, 0],
  shape: { kind: "torus", radius: 12.5, tube: 0.8 },
  color: "#c23a2a",
  outline: false,
  parts: [falseAntenna("right"), falseAntenna("left")],
};

/** A copy of a part of the mechanic: red-brown, with no white spots on the back body, and the headband on the head. */
function asSister(part: Part): Part {
  const color = part.color === undefined ? undefined : (RECOLOR[part.color] ?? part.color);
  const parts = (part.parts ?? []).filter((child) => !child.name.startsWith("spot-")).map(asSister);
  return {
    ...part,
    ...(color === undefined ? {} : { color }),
    ...(part.parts === undefined && part.name !== "carapace"
      ? {}
      : { parts: part.name === "carapace" ? [...parts, headband] : parts }),
  };
}

/** Her back body is long and narrow, as the gaster of an ant. Her false antennas sway when she moves. */
function antLike(time: number): Pose {
  return {
    abdomen: { grow: [0.72, 0.8, 1.35] },
    "false-antenna-right": { turn: [0.08 * wave(time, 1.3), 0, 0] },
    "false-antenna-left": { turn: [0.08 * wave(time, 1.3, 0.4), 0, 0] },
  };
}

export const antSpider: Figure = {
  name: "antspider",
  label: "Ameisenspringspinne",
  spec: { ...spider.spec, root: asSister(spider.spec.root) },
  motions: spider.motions,
  pose(input) {
    const pose = spider.pose(input);
    return { ...pose, parts: addPoses(pose.parts, antLike(input.time)) };
  },
};
