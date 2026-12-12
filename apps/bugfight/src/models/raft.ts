import { type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, ease, keys, wave, type PartPose, type Pose } from "./pose.ts";

// A living raft of fire ants, seen from above, as they make it in a real flood: the ants hold on to each other's legs
// and float as a flat disc, with the white brood dry in the middle. Ants climb over the raft, each a little in its own
// way. The raft loses its outer ants as it loses its hit points (input `wear`). Before they spit, the ants rear up and
// blink (input `ripe`). It is about 100 field units wide.

const FIRE = "#e8481f";
const DEEP = "#a32a12";
const DARK = "#4b1a10";
const LEG = "#4a170c";
const MAT = "#5c2010";
const BROOD = "#f6ecd2";

/** One ant of the raft: its ring, its place on it (0 to 1) and its own turn against the way out of the raft. */
type Rafter = { ring: number; place: number; turn: number; size: number };

/** The outer ants lie on the rim, most of them with the head out: they come off first. The inner ones climb around. */
const OUTER: Rafter[] = Array.from({ length: 9 }, (_, index) => ({
  ring: 35 + (index % 3) * 2,
  place: index / 9,
  turn: [0.25, -0.5, 0.6, -0.15, 2.7, 0.4, -0.6, 0.1, -0.3][index] ?? 0,
  size: 1.28,
}));
const INNER: Rafter[] = Array.from({ length: 4 }, (_, index) => ({
  ring: 19,
  place: index / 4 + 0.07,
  turn: [1.4, -1.2, 2.1, -1.7][index] ?? 0,
  size: 1.05,
}));
const RAFTERS = [...INNER, ...OUTER];

/** The name of the part of an ant. */
const nameOf = (index: number) => `ant-${String(index + 1)}`;

/** An ant from above, with its head to +y: a fat dark back part, a small middle, a big head and six bent legs. */
function rafter({ ring, place, turn, size }: Rafter, index: number): Part {
  const angle = place * 2 * Math.PI;
  const name = nameOf(index);
  const leg = (number: number, side: number, along: number, out: number): Part => ({
    name: `${name}-leg-${String(number)}`,
    at: [side * 2, along, -1],
    turn: [0, 0, -side * out],
    shape: { kind: "capsule", radius: 0.75, length: 9 },
    shapeAt: [0, 5.5, 0],
    color: LEG,
    outline: false,
  });
  return {
    name,
    at: [Math.cos(angle) * ring, Math.sin(angle) * ring, index < INNER.length ? 13 : 8],
    turn: [0, 0, angle - Math.PI / 2 + turn],
    shape: { kind: "sphere", size: [3.4 * size, 4.6 * size, 3.2] },
    color: DEEP,
    parts: [
      {
        name: `${name}-back`,
        at: [0, -9.5 * size, 0.5],
        shape: { kind: "sphere", size: [5.6 * size, 7 * size, 5] },
        color: DARK,
        shine: 0.8,
      },
      {
        name: `${name}-head`,
        at: [0, 7.8 * size, 0.8],
        shape: { kind: "sphere", size: [5 * size, 4.8 * size, 4.4] },
        color: FIRE,
        shine: 0.6,
        parts: [1, -1].flatMap((side): Part[] => [
          {
            name: `${name}-eye-${side === 1 ? "a" : "b"}`,
            at: [side * 2.6 * size, 1.6 * size, 3.4],
            shape: { kind: "sphere", size: [1.7, 1.9, 1.2] },
            color: "#fffdf2",
            surface: "flat",
            outline: false,
            parts: [
              {
                name: `${name}-pupil-${side === 1 ? "a" : "b"}`,
                at: [0, 0.6, 0.9],
                shape: { kind: "sphere", size: [0.85, 0.95, 0.6] },
                color: "#14141a",
                surface: "flat",
                outline: false,
              },
            ],
          },
          {
            name: `${name}-feeler-${side === 1 ? "a" : "b"}`,
            at: [side * 2 * size, 3.6 * size, 1],
            turn: [0, 0, -side * 0.6],
            shape: { kind: "capsule", radius: 0.6, length: 6 },
            shapeAt: [0, 3.5, 0],
            color: LEG,
            outline: false,
          },
        ]),
      },
      leg(1, 1, 2, 0.8),
      leg(2, 1, 0, 1.5),
      leg(3, 1, -2, 2.3),
      leg(4, -1, 2, 0.8),
      leg(5, -1, 0, 1.5),
      leg(6, -1, -2, 2.3),
    ],
  };
}

/** The brood in the middle: larvae and pupae, white and dry. */
const PALE: [number, number, number][] = [
  [0, 0, 0.3],
  [-7, 4, 1.2],
  [7, 3, -0.8],
  [-4, -7, -0.5],
  [5, -6, 0.9],
  [0, 8, 1.6],
];

/** The bubbles of foam at the rim of the raft: their places, and their sizes. */
const FOAM = Array.from({ length: 26 }, (_, index) => ({
  place: index / 26 + 0.012 * ((index * 5) % 4),
  ring: 37 + ((index * 7) % 5) * 1.6,
  size: 2.4 + ((index * 3) % 5) * 0.8,
}));
const foamOf = (index: number) => `foam-${String(index + 1)}`;

const root: Part = {
  name: "body",
  parts: [
    // The water foams around the raft.
    ...FOAM.map(({ place, ring, size }, index): Part => ({
      name: foamOf(index),
      at: [Math.cos(place * 2 * Math.PI) * ring, Math.sin(place * 2 * Math.PI) * ring, -8],
      shape: { kind: "sphere", size: [size, size, 1.5] },
      color: index % 3 === 0 ? "#a9dcef" : "#eefaff",
      surface: "flat",
      outline: false,
    })),
    {
      // The mat of legs and bodies under the ants that the player sees.
      name: "mat",
      shape: { kind: "sphere", size: [35, 34, 8] },
      color: MAT,
      shine: 0,
    },
    ...PALE.map(([x, y, turn], index): Part => ({
      name: `brood-${String(index + 1)}`,
      at: [x, y, 11],
      turn: [0, 0, turn],
      shape: { kind: "sphere", size: [3.6, 6, 3.4] },
      color: BROOD,
      shine: 0.5,
    })),
    ...RAFTERS.map(rafter),
  ],
};

/** The raft turns slowly on the water: once in this many seconds. */
const TURN_SECONDS = 22;

function pose(input: FigureInput): FigurePose {
  const { time } = input;
  const t = input.motionTime;
  const wear = input.wear ?? 0;
  const ripe = input.ripe ?? 0;
  const parts: Pose = {};
  RAFTERS.forEach((_, index) => {
    const outer = index - INNER.length;
    // The outer ants let go one after the other as the raft loses its hit points.
    const lost = outer >= 0 && ((outer * 4) % OUTER.length) / OUTER.length < wear * 0.85 - 0.08;
    parts[nameOf(index)] = {
      // Each ant holds on and shifts a little, in its own time. They rear up before they spit.
      turn: [0, 0, wave(time, 0.9, index * 0.31) * 0.14],
      move: [wave(time, 0.7, index * 0.17) * 1.1, wave(time, 0.8, index * 0.43) * 1.1, 0],
      grow: lost ? 0 : 1 + ripe * (0.22 + 0.06 * wave(time, 9, index * 0.2)),
    };
  });
  PALE.forEach((_, index) => {
    parts[`brood-${String(index + 1)}`] = {
      grow: 1 + 0.06 * wave(time, 0.6, index * 0.22),
    };
  });
  // The bubbles of the foam swell and shrink, each in its own time.
  FOAM.forEach((_, index) => {
    parts[foamOf(index)] = { grow: 1 + 0.35 * wave(time, 0.9, index * 0.29) };
  });
  // It bobs on the water: a little wider, a little narrower, and it turns.
  const bob = wave(time, 0.45) * 0.025;
  const body: PartPose = {
    turn: [0, 0, (time / TURN_SECONDS) * 2 * Math.PI],
    grow: [1 + bob, 1 - bob, 1],
  };
  const flash = ripe * (0.16 + 0.16 * wave(time, 6));
  switch (input.motion) {
    case "hit": {
      const shake = 1 - ease(t / 0.2);
      return {
        parts: addPoses({ ...parts, body }, { body: { grow: 1 + 0.07 * shake } }),
        flash: Math.max(Math.max(flash, 0), shake * 0.7),
      };
    }
    case "death": {
      // It falls apart: the ants lose their hold and fly to all sides.
      const apart = ease(t / 0.4);
      const gone = keys(
        [
          [0, 1],
          [0.2, 0.9],
          [0.45, 0],
        ],
        t,
      );
      const flying: Pose = { body, mat: { grow: 1 - ease(t / 0.15) } };
      RAFTERS.forEach(({ place, ring }, index) => {
        const angle = place * 2 * Math.PI;
        flying[nameOf(index)] = {
          move: [Math.cos(angle) * ring * 1.6 * apart, Math.sin(angle) * ring * 1.6 * apart, 0],
          turn: [0, 0, apart * (index % 2 === 0 ? 3 : -3)],
          grow: gone,
        };
      });
      for (let index = 0; index < FOAM.length; index++) flying[foamOf(index)] = { grow: gone };
      for (let index = 0; index < PALE.length; index++)
        flying[`brood-${String(index + 1)}`] = { grow: gone };
      return { parts: flying, flash: 1 - ease(t / 0.15) };
    }
    default:
      return { parts: { ...parts, body }, flash: Math.max(flash, 0) };
  }
}

export const raft: Figure = {
  name: "raft",
  label: "Ameisenfloß",
  spec: { root },
  motions: [
    { name: "drift", label: "Treiben", seconds: null },
    { name: "hit", label: "Treffer", seconds: 0.2 },
    { name: "death", label: "Zerfall", seconds: 0.5 },
  ],
  pose,
};
