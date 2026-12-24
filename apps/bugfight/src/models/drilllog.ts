import { DRILL_LOG } from "../content/drillmaster.ts";
import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { addPoses, clamp, ease, wave, type Pose, type Vec3 } from "./pose.ts";

// A log of the Drillmaster that rolls, seen from above, in field units. It lies along x and rolls along -y: the part
// "spin-…" turns around x, and the ridges of the bark come over the top. In the input, `earth` is its piece (0: a short
// core of fresh wood, 1: a solid piece of a trunk, 2: a hollow piece), `rollX` its turn, and `wear` the part of its life
// that is gone. See `DRILL_LOG` and `sim/drillmaster-things.ts`.

/** The pieces, with their size and their colors. */
const PIECES = [
  {
    name: "core",
    half: DRILL_LOG.core.half,
    radius: DRILL_LOG.radius,
    ground: "#a98359",
    ridges: ["#bd9668", "#94704a", "#b18b5f"],
  },
  {
    name: "solid",
    half: DRILL_LOG.trunk.half,
    radius: DRILL_LOG.trunk.radius,
    ground: "#4c4138",
    ridges: ["#6d6052", "#5b4e43", "#7a6d5d"],
  },
  {
    name: "hollow",
    half: DRILL_LOG.trunk.half,
    radius: DRILL_LOG.trunk.radius,
    ground: "#7f6a50",
    ridges: ["#9a8262", "#86704f", "#a58d6b"],
  },
] as const;

const DARK = "#1c1410";
const RIDGES = 11;

type Piece = (typeof PIECES)[number];

/** A place on the bark: `along` the log, at the angle `around` it. */
const onBark = ({ radius }: Piece, along: number, around: number, out: number): Vec3 => [
  along,
  Math.cos(around) * (radius + out),
  Math.sin(around) * (radius + out),
];

/** The ridges of the bark: long uneven ribs all around. */
function ridges(piece: Piece): Part[] {
  const { half, radius } = piece;
  return Array.from({ length: RIDGES }, (_, ridge) => ridge).flatMap((ridge) => {
    const around = (ridge / RIDGES) * Math.PI * 2;
    const cut = half * 0.7 * Math.sin(ridge * 2.7);
    const thick = radius * (0.12 + 0.05 * Math.sin(ridge * 4.1));
    const color = piece.ridges[ridge % piece.ridges.length] ?? piece.ground;
    // Each rib has two parts with a gap between them.
    return [
      [-half + thick, cut - thick * 1.4],
      [cut + thick * 1.4, half - thick],
    ].flatMap(([from = 0, to = 0], part): Part[] =>
      to - from < thick * 2
        ? []
        : [
            {
              name: `${piece.name}-ridge-${String(ridge)}-${String(part)}`,
              at: onBark(
                piece,
                (from + to) / 2,
                around + 0.09 * (part === 0 ? 1 : -1),
                -thick * 0.35,
              ),
              shape: { kind: "capsule", radius: thick, length: to - from - thick },
              shapeTurn: [0, 0, Math.PI / 2],
              color,
              surface: "soft",
              shine: 0,
              outline: false,
            },
          ],
    );
  });
}

/** Dark cracks and holes in the bark: more of them show, the more the piece is worn. */
function cracks(piece: Piece): Part[] {
  return [0, 1, 2, 3, 4, 5].map((crack): Part => {
    const around = crack * 2.4 + 0.3;
    const hole = piece.name === "hollow" && crack < 3;
    const long = piece.half * (hole ? 0.3 : 0.62);
    return {
      name: `${piece.name}-crack-${String(crack)}`,
      at: onBark(piece, piece.half * 0.5 * Math.sin(crack * 3.3), around, 1.5),
      face: [0, Math.cos(around), Math.sin(around)],
      shape: { kind: "sphere", size: [long, hole ? piece.radius * 0.34 : piece.radius * 0.1, 4] },
      color: DARK,
      surface: "flat",
      outline: false,
    };
  });
}

/** The sawn ends are a little round: from above, the log has no hard corner. */
function ends(piece: Piece): Part[] {
  return [-1, 1].map((side): Part => ({
    name: `${piece.name}-end-${side > 0 ? "right" : "left"}`,
    at: [side * (piece.half - 3), 0, 0],
    shape: { kind: "sphere", size: [9, piece.radius * 0.97, piece.radius * 0.97] },
    color: piece.name === "core" ? "#c49d6e" : "#8d7355",
    surface: "soft",
    shine: 0,
    outline: false,
  }));
}

const root: Part = {
  name: "figure",
  parts: PIECES.map((piece): Part => ({
    name: piece.name,
    parts: [
      {
        name: `spin-${piece.name}`,
        shape: { kind: "cylinder", radius: piece.radius, length: piece.half * 2 - 14 },
        shapeTurn: [0, 0, Math.PI / 2],
        color: piece.ground,
        surface: "soft",
        shine: 0,
        parts: [...ridges(piece), ...cracks(piece), ...ends(piece)],
      },
      {
        // The light and the shade stay while the bark turns.
        name: `shade-${piece.name}`,
        at: [0, 0, piece.radius + 9],
        shape: {
          kind: "picture",
          picture: "drill-log-shade",
          width: piece.half * 2 - 2,
          height: piece.radius * 2.14,
        },
        outline: false,
      },
    ],
  })),
};

/** Only the piece of this log shows, with its cracks. */
function look(input: FigureInput): Pose {
  const shown = input.earth ?? 0;
  const wear = clamp(input.wear ?? 0, 0, 1);
  const pose: Pose = {};
  PIECES.forEach((piece, number) => {
    pose[piece.name] = { grow: number === shown ? 1 : 0.001 };
    pose[`spin-${piece.name}`] = { turn: [input.rollX ?? 0, 0, 0] };
    const least = piece.name === "hollow" ? 3 : 0;
    for (let crack = 0; crack < 6; crack++)
      pose[`${piece.name}-crack-${String(crack)}`] = {
        grow: crack < least + wear * 5 ? 1 : 0.001,
      };
  });
  return pose;
}

function pose(input: FigureInput): FigurePose {
  const { motion, motionTime: t, time } = input;
  if (motion === "death") {
    const part = clamp(t / 0.4, 0, 1);
    return {
      parts: addPoses(look({ ...input, wear: 1 }), {
        figure: { grow: [1 + 0.3 * part, Math.max(1 - part, 0.001), Math.max(1 - part, 0.001)] },
      }),
      flash: 0.4 * (1 - part),
    };
  }
  const hurt = motion === "hit" ? 1 - ease(t / 0.12) : 0;
  // It rocks to and fro before it rolls.
  const rocks = motion === "rock" ? ease(t / 0.15) : 0;
  return {
    parts: addPoses(look({ ...input, rollX: (input.rollX ?? 0) + 0.16 * rocks * wave(time, 3) }), {
      figure: {
        move: [0, 5 * rocks * wave(time, 3) + 3 * hurt, 0],
        grow: 0.86 + 0.14 * ease(motion === "rock" ? t / 0.2 : 1),
      },
    }),
    flash: 0.22 * hurt,
  };
}

export const drillLog: Figure = {
  name: "drilllog",
  label: "Rollendes Holz",
  spec: { root, shine: 0 },
  motions: [
    { name: "roll", label: "Rollen", seconds: null },
    { name: "rock", label: "Wackeln", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.12 },
    { name: "death", label: "Zerbrechen", seconds: 0.5 },
  ],
  pose,
};
