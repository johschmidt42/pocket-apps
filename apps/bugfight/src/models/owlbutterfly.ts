import { OWL_BUTTERFLY } from "../content/owlbutterflies.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// An owl butterfly ("Bananenfalter", Caligo) from above: +y is its head. Each wing has two sides, one over the other:
// the upper side (+z) and the underside (-z). The upper side is a dull blue gray at the root and a warm brown at the
// edge, with a cream band across the fore wing. The underside is brown as bark, with fine wavy lines and a big eye spot
// on the hind wing, as the eye of an owl. Closed, the wings lie swept back and turned over: the player sees the
// underside. Open, they lie flat and wide: the player sees the upper side, and the pupils of its eye spots stare at
// Seven. The input `open` (0 to 1) says how far the wings are open.

export const OWL_COLORS = {
  body: "#4a3a30",
  bodyLight: "#7a6450",
  root: "#656c74",
  rootLight: "#80868c",
  edge: "#6e5038",
  band: "#d9c9a4",
  bark: "#6b5440",
  barkLight: "#93785a",
  barkDark: "#3f3026",
  ring: "#b8934a",
  pupil: "#1e1814",
  glint: "#efe6d0",
};
const C = OWL_COLORS;

/** The open wings of the figure reach a little past the open radius in the sim, as large as a death's-head hawkmoth. */
const SIZE = OWL_BUTTERFLY.openRadius / 50;

/** A thin layer of a wing: one side of it. `z` is +0.5 for the upper side and -0.5 for the underside. */
function side(name: string, z: number, size: Vec3, at: Vec3, color: string, parts: Part[]): Part {
  return {
    name,
    at: [at[0], at[1], at[2] + z],
    shape: { kind: "sphere", size },
    color,
    shine: 0,
    parts,
  };
}

/** A spot on one side of a wing. `z` is its side (+1 upper, -1 under). */
function spot(
  name: string,
  at: Vec3,
  z: number,
  size: Vec3,
  color: string,
  parts: Part[] = [],
): Part {
  return {
    name,
    at: [at[0], at[1], z * (size[2] + 0.3)],
    shape: { kind: "sphere", size },
    color,
    outline: false,
    shine: 0,
    parts,
  };
}

/** A wavy line of the bark on the underside. */
function barkLine(name: string, y: number, width: number, turn: number): Part {
  return {
    name,
    at: [-1, y, -0.9],
    turn: [0, 0, turn],
    shape: { kind: "sphere", size: [width, 0.9, 0.4] },
    color: C.barkDark,
    outline: false,
    shine: 0,
  };
}

/** An eye spot: a dark middle in an ochre ring, with a small glint. `z` is its side. */
function eyeSpot(prefix: string, at: Vec3, z: number, radius: number): Part {
  return spot(`${prefix}-ring-right`, at, z, [radius, radius * 1.05, 0.4], C.ring, [
    spot(`${prefix}-pupil-right`, [0, 0, 0], z, [radius * 0.62, radius * 0.66, 0.3], C.pupil, [
      spot(
        `${prefix}-glint-right`,
        [radius * 0.2, radius * 0.25, 0],
        z,
        [radius * 0.17, radius * 0.17, 0.2],
        C.glint,
      ),
    ]),
  ]);
}

const foreWing: Part = {
  name: "wing-fore-right",
  at: [6, 9, 2],
  turn: [0, 0, -1.15],
  parts: [
    {
      // The wing turns over at this joint, along its length.
      name: "fore-flip-right",
      parts: [
        side("fore-upper-right", 0.5, [14, 29, 0.6], [-1, 26, 0], C.edge, [
          spot("fore-root-right", [0.5, -12, 0], 1, [10, 13, 0.3], C.root),
          spot("fore-root-light-right", [1, -15, 0], 1, [6, 7, 0.25], C.rootLight),
          {
            name: "fore-band-right",
            at: [-0.5, 6, 0.7],
            turn: [0, 0, 0.35],
            shape: { kind: "sphere", size: [12, 3.6, 0.35] },
            color: C.band,
            outline: false,
            shine: 0,
          },
        ]),
        side("fore-under-right", -0.5, [14, 29, 0.6], [-1, 26, 0], C.bark, [
          barkLine("fore-line-0-right", -10, 11, 0.2),
          barkLine("fore-line-1-right", -2, 12, -0.15),
          barkLine("fore-line-2-right", 7, 11, 0.25),
          barkLine("fore-line-3-right", 15, 9, -0.1),
          spot("fore-bark-light-right", [2, 20, 0], -1, [6, 5, 0.25], C.barkLight),
          eyeSpot("fore-eye", [1, 10, 0], -1, 3.2),
        ]),
      ],
    },
  ],
};

const hindWing: Part = {
  name: "wing-hind-right",
  at: [6, -1, 1],
  turn: [0, 0, -2.05],
  parts: [
    {
      name: "hind-flip-right",
      parts: [
        side("hind-upper-right", 0.5, [15, 20, 0.6], [0, 17, 0], C.root, [
          spot("hind-edge-right", [0, 9, 0], 1, [13, 10, 0.3], C.edge),
          eyeSpot("hind-stare", [1, 7, 0], 1, 3.6),
        ]),
        side("hind-under-right", -0.5, [15, 20, 0.6], [0, 17, 0], C.bark, [
          barkLine("hind-line-0-right", -9, 12, -0.2),
          barkLine("hind-line-1-right", 13, 10, 0.2),
          eyeSpot("hind-owl", [0, 3, 0], -1, 7.5),
        ]),
      ],
    },
  ],
};

const root: Part = {
  name: "body",
  parts: [
    {
      name: "torso",
      parts: [
        ...pair(hindWing),
        ...pair(foreWing),
        {
          name: "belly",
          at: [0, -4, 0],
          shape: { kind: "sphere", size: [6.5, 19, 6] },
          shapeAt: [0, -12, 0],
          color: C.body,
        },
        {
          name: "back",
          at: [0, 7, 2],
          shape: { kind: "sphere", size: [8.5, 11, 7] },
          color: C.bodyLight,
          shine: 0,
        },
        {
          name: "head",
          at: [0, 19, 1],
          shape: { kind: "sphere", size: [5.5, 4.5, 5] },
          color: C.body,
          parts: [
            ...pair({
              name: "eye-right",
              at: [3.8, 1.5, 1.5],
              shape: { kind: "sphere", size: [2.4, 2.6, 2.6] },
              color: C.barkDark,
              shine: 0.6,
            }),
            ...pair({
              name: "antenna-right",
              at: [2, 4, 1],
              turn: [0, 0, -0.35],
              shape: { kind: "capsule", radius: 0.9, length: 22 },
              shapeAt: [0, 11, 0],
              color: C.barkDark,
              outline: false,
              parts: [
                {
                  name: "antenna-club-right",
                  at: [0, 22, 0],
                  shape: { kind: "sphere", size: [1.8, 3.2, 1.8] },
                  color: C.bark,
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

/**
 * The wings at `open` (0 closed, 1 open): closed, they are swept back and turned over, so that the underside shows.
 * `flip` turns them over a part of the way back (the flutter shows the upper side for a moment).
 */
function wings(open: number, flip: number): Pose {
  const over = (1 - open) * (1 - flip);
  const back = 1 - open;
  return addPoses(
    bothSides("wing-fore-right", { turn: [0, 0, -1.45 * back] }),
    bothSides("wing-hind-right", { turn: [0, 0, -0.7 * back] }),
    bothSides("fore-flip-right", { turn: [0, Math.PI * over, 0] }),
    bothSides("hind-flip-right", { turn: [0, Math.PI * over, 0] }),
  );
}

/** The slow beat of its glide. */
function gliding(time: number): Pose {
  const beat = wave(time, 1.3);
  return addPoses(
    bothSides("fore-flip-right", { turn: [0, beat * 0.18, 0] }),
    bothSides("hind-flip-right", { turn: [0, beat * 0.15, 0] }),
    bothSides("wing-fore-right", { turn: [0, 0, beat * 0.05] }),
    { belly: { turn: [0, 0, wave(time, 0.9) * 0.08] } },
    bothSides("antenna-right", { turn: [0, 0, wave(time, 1.1) * 0.06] }),
  );
}

/** The pupils of the eye spots on the upper side look at Seven: to its head, where it turns to Seven. */
function staring(amount: number): Pose {
  return bothSides("hind-stare-pupil-right", {
    move: [0, 1.2 * amount, 0],
    grow: 1 + 0.2 * amount,
  });
}

function pose(input: FigureInput): FigurePose {
  const t = input.motionTime;
  // Without the input (the gallery), the motion decides.
  const open = clamp(input.open ?? (input.motion === "spread" ? 1 : 0), 0, 1);
  const glide = gliding(input.time);
  const size: Pose = { torso: { grow: SIZE } };
  switch (input.motion) {
    case "flutter": {
      // The warning: the wings flip half over, fast, again and again, and the blue flashes.
      const flip = 0.5 + 0.5 * wave(input.time, 7);
      return { parts: addPoses(size, glide, wings(open, flip * 0.55)), flash: 0 };
    }
    case "spread":
      return { parts: addPoses(size, glide, wings(open, 0), staring(open)), flash: 0 };
    case "hit": {
      const dent = 1 - ease(t / 0.2);
      return {
        parts: addPoses(size, glide, wings(open, 0), staring(open), {
          torso: { grow: [1 + 0.08 * dent, 1 - 0.08 * dent, 1] },
        }),
        flash: dent * 0.7,
      };
    }
    case "death": {
      // Its wings close, and it spins down as a dry leaf.
      const fold = ease(t / 0.3);
      const small = keys(
        [
          [0, 1],
          [0.1, 1.15],
          [0.9, 0],
        ],
        t,
      );
      return {
        parts: addPoses(size, wings(open * (1 - fold), 0), {
          torso: { turn: [0, 0, t * 6], grow: Math.max(small, 0.001) },
        }),
        flash: 1 - ease(t / 0.12),
      };
    }
    default:
      return { parts: addPoses(size, glide, wings(open, 0)), flash: 0 };
  }
}

export const owlbutterfly: Figure = {
  name: "owlbutterfly",
  label: "Bananenfalter",
  spec: { root, shine: 0 },
  motions: [
    { name: "glide", label: "Gleiten", seconds: null },
    { name: "flutter", label: "Flattern", seconds: null },
    { name: "spread", label: "Flügel ausbreiten", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Tod", seconds: 0.9 },
  ],
  pose,
};
