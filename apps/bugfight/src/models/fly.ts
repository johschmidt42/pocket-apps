import { pair, type Part } from "./model.ts";
import {
  addPoses,
  bothSides,
  ease,
  keys,
  wave,
  type PartPose,
  type Pose,
  type Vec3,
} from "./pose.ts";

// The body that all flies share: the house fly, the greenbottle and the fruit fly. The player sees a fly from above: +y is
// forward (its head), +z is up to the camera. The marks of a fly: very large red eyes that are nearly the whole head, a
// short thick body, only two wings (not four), and six legs with knees. The view turns the whole figure to the direction
// of its flight. Thus no pose moves the top part "body": the poses move "torso" and the parts under it.

/** The looks of a fly: its colors and its shapes. The lengths are in units of the sketch: a body is about 45 long. */
export type FlyLook = {
  thorax: string;
  /** The stripes along the thorax. */
  stripe: string;
  abdomen: string;
  head: string;
  eye: string;
  leg: string;
  wing: string;
  vein: string;
  /** The pale lower side: it shows when the fly dies on its back. */
  belly: string;
  /** The three radii of the thorax and of the abdomen. */
  thoraxSize: Vec3;
  abdomenSize: Vec3;
  /** The glint of the body. */
  shine?: number;
  legWidth: number;
  /** More parts on the abdomen, for example bands. Their places count from the middle of the abdomen. */
  marks: Part[];
};

const PUPIL = "#1a0c10";
const GLINT = "#fff6ea";
const SWEAT = "#bfe9ff";

/** The middle of the abdomen is this far behind its joint. */
export function abdomenMiddle(size: Vec3): number {
  return -size[1] * 0.72;
}

/** A band around the abdomen at the height `y` (behind its joint), a little larger than the abdomen there. */
export function abdomenBand(
  name: string,
  size: Vec3,
  y: number,
  color: string,
  width: number,
  over = 0.35,
): Part {
  const along = (y - abdomenMiddle(size)) / size[1];
  const part = Math.sqrt(Math.max(1 - along * along, 0.05));
  return {
    name,
    at: [0, y, 0],
    shape: { kind: "sphere", size: [size[0] * part + over, width, size[2] * part + over] },
    color,
    outline: false,
  };
}

/** A leg with a knee and a foot. The angles are for the right side: a negative angle points out to the right. */
function leg(look: FlyLook, name: string, at: Vec3, upper: number, knee: number, long = 1): Part {
  const thigh = 10 * long;
  const shin = 11 * long;
  const radius = look.legWidth;
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, upper],
    shape: { kind: "capsule", radius, length: thigh },
    shapeAt: [0, thigh / 2, 0],
    color: look.leg,
    parts: [
      {
        name: `shin-${name}-right`,
        at: [0, thigh, 0],
        turn: [0, 0, knee],
        shape: { kind: "capsule", radius: radius * 0.8, length: shin },
        shapeAt: [0, shin / 2, 0],
        color: look.leg,
        parts: [
          {
            name: `foot-${name}-right`,
            at: [0, shin, 0],
            shape: { kind: "sphere", size: [radius * 1.35, radius * 1.7, radius] },
            color: look.leg,
          },
        ],
      },
    ],
  };
}

/** The parts of a fly, under the joint "torso". `extra` goes under the torso too. */
export function flyRoot(look: FlyLook, extra: Part[] = []): Part {
  const [thoraxX, thoraxY, thoraxZ] = look.thoraxSize;
  const [abdomenX, abdomenY, abdomenZ] = look.abdomenSize;
  const shine = look.shine === undefined ? {} : { shine: look.shine };
  const stripe = (side: number, at: number): Part => ({
    name: `stripe-${String(side)}-right`,
    at: [at, 0.5, thoraxZ * Math.sqrt(1 - (at / thoraxX) ** 2) * 0.86],
    shape: { kind: "capsule", radius: thoraxX * 0.085, length: thoraxY * 1.02 },
    color: look.stripe,
    outline: false,
  });
  return {
    name: "body",
    parts: [
      {
        name: "torso",
        parts: [
          ...pair(leg(look, "front", [thoraxX * 0.5, thoraxY * 0.62, -2], -0.85, 0.75)),
          ...pair(leg(look, "mid", [thoraxX * 0.75, 0, -2], -1.45, -0.35, 1.05)),
          ...pair(leg(look, "rear", [thoraxX * 0.6, -thoraxY * 0.55, -2], -2.2, -0.35, 1.2)),
          {
            name: "abdomen",
            at: [0, -thoraxY * 0.62, -1],
            shape: { kind: "sphere", size: look.abdomenSize },
            shapeAt: [0, abdomenMiddle(look.abdomenSize), 0],
            color: look.abdomen,
            ...shine,
            parts: [
              {
                name: "belly",
                at: [0, abdomenMiddle(look.abdomenSize), -abdomenZ * 0.35],
                shape: { kind: "sphere", size: [abdomenX * 0.9, abdomenY * 0.9, abdomenZ * 0.74] },
                color: look.belly,
                outline: false,
              },
              ...look.marks,
            ],
          },
          {
            name: "thorax",
            shape: { kind: "sphere", size: look.thoraxSize },
            color: look.thorax,
            ...shine,
            parts: [...pair(stripe(1, thoraxX * 0.2)), ...pair(stripe(2, thoraxX * 0.56))],
          },
          ...pair({
            // One wing for each side. At rest, it lies along the body and points out a little.
            name: "wing-right",
            at: [thoraxX * 0.62, thoraxY * 0.25, thoraxZ * 0.75],
            turn: [0, 0, 0.42],
            shape: { kind: "sphere", size: [thoraxX * 0.78, thoraxY * 1.75, 0.5] },
            shapeAt: [thoraxX * 0.16, -thoraxY * 1.6, 0],
            color: look.wing,
            surface: "wing",
            parts: [
              {
                // The thick front vein and two thin ones: they show the wing on a bright ground.
                name: "vein-front-right",
                at: [thoraxX * 0.74, -thoraxY * 1.3, 0.4],
                turn: [0, 0, 0.1],
                shape: { kind: "capsule", radius: 0.75, length: thoraxY * 2.2 },
                color: look.vein,
                outline: false,
              },
              {
                name: "vein-mid-right",
                at: [thoraxX * 0.22, -thoraxY * 1.5, 0.4],
                turn: [0, 0, 0.06],
                shape: { kind: "capsule", radius: 0.42, length: thoraxY * 2.4 },
                color: look.vein,
                outline: false,
              },
            ],
          }),
          {
            name: "head",
            at: [0, thoraxY * 1.12, 0.5],
            shape: { kind: "sphere", size: [thoraxX * 0.66, thoraxY * 0.5, thoraxZ * 0.72] },
            color: look.head,
            parts: [
              {
                // The soft mouth of a fly.
                name: "mouth",
                at: [0, thoraxY * 0.52, -1],
                shape: { kind: "capsule", radius: thoraxX * 0.14, length: thoraxY * 0.22 },
                color: look.head,
              },
              ...pair({
                name: "antenna-right",
                at: [thoraxX * 0.14, thoraxY * 0.42, 2],
                turn: [0, 0, -0.3],
                shape: { kind: "capsule", radius: 0.6, length: thoraxY * 0.3 },
                shapeAt: [0, thoraxY * 0.18, 0],
                color: look.leg,
                outline: false,
              }),
              ...pair({
                name: "eye-right",
                at: [thoraxX * 0.52, thoraxY * 0.08, thoraxZ * 0.3],
                turn: [0, 0, -0.2],
                shape: {
                  kind: "sphere",
                  size: [thoraxX * 0.5, thoraxY * 0.56, thoraxZ * 0.66],
                },
                color: look.eye,
                shine: 0.9,
                parts: [
                  {
                    name: "pupil-right",
                    at: [-thoraxX * 0.06, thoraxY * 0.16, thoraxZ * 0.56],
                    shape: { kind: "sphere", size: [thoraxX * 0.17, thoraxY * 0.19, 1] },
                    color: PUPIL,
                    surface: "flat",
                    outline: false,
                    parts: [
                      {
                        name: "glint-right",
                        at: [thoraxX * 0.06, thoraxY * 0.07, 0.8],
                        shape: { kind: "sphere", size: [thoraxX * 0.07, thoraxX * 0.07, 0.5] },
                        color: GLINT,
                        surface: "flat",
                        outline: false,
                      },
                    ],
                  },
                  {
                    // The lid: it covers the back half of the eye of a tired fly. Else it has no size.
                    name: "lid-right",
                    at: [0, -thoraxY * 0.12, thoraxZ * 0.16],
                    shape: {
                      kind: "sphere",
                      size: [thoraxX * 0.54, thoraxY * 0.46, thoraxZ * 0.62],
                    },
                    color: look.head,
                  },
                ],
              }),
            ],
          },
          ...pair({
            // Drops of sweat of a tired fly: they fly off its head. Else they have no size.
            name: "sweat-right",
            at: [thoraxX * 1.15, thoraxY * 1.35, thoraxZ],
            turn: [0, 0, -0.7],
            shape: { kind: "sphere", size: [2, 3.2, 1.6] },
            color: SWEAT,
            surface: "flat",
          }),
          ...extra,
        ],
      },
    ],
  };
}

/** A fly that is awake: no lids, no sweat. Each motion starts with it. */
export const AWAKE: Pose = {
  ...bothSides("lid-right", { grow: 0 }),
  ...bothSides("sweat-right", { grow: 0 }),
};

const swing = (time: number, perSecond: number, phase: number, size: number): PartPose => ({
  turn: [0, 0, wave(time, perSecond, phase) * size],
});

/** The wings in the flight: open to the sides (`open`: 1 is the flight, 0 the rest), and they beat fast. */
export function wingsOpen(time: number, open: number, beats = 22): Pose {
  return bothSides("wing-right", {
    turn: [0, wave(time, beats) * 0.75 * open, (0.72 + wave(time, beats, 0.25) * 0.16) * open],
  });
}

/** The flight: the wings beat, the legs hang back and tremble, the body bobs. */
export function flight(time: number): Pose {
  return addPoses(
    AWAKE,
    wingsOpen(time, 1),
    {
      torso: { move: [0, wave(time, 1.6) * 1.2, 0], turn: [0, 0, wave(time, 1.1) * 0.06] },
      abdomen: { turn: [0, 0, wave(time, 1.1, 0.4) * 0.07] },
    },
    bothSides("leg-front-right", swing(time, 2, 0, 0.1), swing(time, 2, 0.5, 0.1)),
    bothSides("leg-mid-right", { turn: [0, 0, -0.35 + wave(time, 2, 0.2) * 0.08] }),
    bothSides("leg-rear-right", { turn: [0, 0, -0.3 + wave(time, 2, 0.6) * 0.08] }),
    bothSides("antenna-right", swing(time, 3, 0, 0.2), swing(time, 3, 0.3, 0.2)),
  );
}

/**
 * The death of a fly: it turns on its back, its legs twitch in the air, it spins and is gone. `seconds`: the length of
 * the motion.
 */
export function onItsBack(t: number, seconds: number): Pose {
  const size = keys(
    [
      [0, 1],
      [0.1, 1.28],
      [0.22, 1],
      [seconds - 0.22, 0.95],
      [seconds, 0],
    ],
    t,
  );
  const twitch = wave(t, 9) * 0.35 * (1 - ease(t / seconds));
  return addPoses(
    AWAKE,
    wingsOpen(t, 0.9, 12),
    { torso: { turn: [0, Math.PI * ease(t / 0.2), 0], grow: size } },
    bothSides("leg-front-right", { turn: [0, 0, twitch] }, { turn: [0, 0, -twitch] }),
    bothSides("leg-mid-right", { turn: [0, 0, -twitch] }, { turn: [0, 0, twitch] }),
    bothSides("leg-rear-right", { turn: [0, 0, twitch] }, { turn: [0, 0, -twitch] }),
    bothSides("shin-front-right", { turn: [0, 0, 0.9] }),
    bothSides("shin-mid-right", { turn: [0, 0, 0.9] }),
    bothSides("shin-rear-right", { turn: [0, 0, 0.9] }),
  );
}
