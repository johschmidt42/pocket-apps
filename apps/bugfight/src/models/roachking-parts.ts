import { bossEye, face, type Mood } from "./boss-face.ts";
import { pair, type FigureInput, type Part } from "./model.ts";
import { addPoses, bothSides, wave, type PartPose, type Pose, type Vec3 } from "./pose.ts";

// The head of the Cockroach King ("Der Schabenkönig"): it sits on his body (`roachking.ts`), and in phase 2 it is a figure of its
// own (`roachkinghead.ts`). A broad brown face with the eyes of the bosses, thick brows, a curled moustache (the feelers
// beside the mouth of a real cockroach) and a bent crown cork as his crown. His long antennas are not a part of the figure:
// they are as long as the field, and `render/roachking-feelers.ts` draws them.

export const DARK = "#3a1a12";
export const BROWN = "#8a4322";
export const CHESTNUT = "#b9632f";
export const LIT = "#e2955a";
export const AMBER = "#dd9250";
export const PALE = "#e8bd8c";
const MAW = "#3d0a12";
const TONGUE = "#c24a5a";
const HAIR = "#26100b";
const TOOTH = "#f3e6cf";

/** The figure is this much larger than its parts. */
export const KING_SIZE = 3.2;
const EYES = 0.86;

/** The crown: a crown cork, painted (`render/roachking-painter.ts`). Its size in the units of the figure. */
export const CROWN_PICTURE = { width: 27, height: 19 };
/** His cloak: a torn bag of chips. */
export const CLOAK_PICTURE = { width: 64, height: 60 };

/** The crown at this place. He has two of them in the model: on his head, and on his neck while the head is off. */
export const crown = (name: string, at: Vec3): Part => ({
  name,
  at,
  shape: { kind: "picture", picture: "roach-crown", ...CROWN_PICTURE },
  outline: false,
});

/** His head. The joint is his neck: it looks along -y. */
export const kingHead = (at: Vec3): Part => ({
  name: "head",
  at,
  parts: [
    {
      name: "skull",
      at: [0, -7, 0],
      shape: { kind: "sphere", size: [14.6, 10.8, 8] },
      color: CHESTNUT,
      surface: "soft",
      shine: 0.8,
      parts: [
        {
          name: "forehead",
          at: [0, 5, 5.4],
          shape: { kind: "sphere", size: [8, 2.4, 2] },
          color: LIT,
          outline: false,
        },
      ],
    },
    {
      // The lower face: lighter, with the mouth.
      name: "muzzle",
      at: [0, -14.5, 1.6],
      shape: { kind: "sphere", size: [9, 5.6, 6] },
      color: AMBER,
      surface: "soft",
    },
    {
      name: "maw",
      at: [0, -16.4, 5.6],
      shape: { kind: "sphere", size: [6.6, 4.2, 2.6] },
      color: MAW,
      parts: [
        {
          name: "tongue",
          at: [0, -1.4, 1.8],
          shape: { kind: "sphere", size: [3.6, 2, 1] },
          color: TONGUE,
          outline: false,
        },
        ...pair({
          name: "tooth-right",
          at: [2.2, 2.6, 1.8],
          turn: [0, 0, Math.PI],
          shape: { kind: "cone", radius: 1.2, length: 3.2 },
          color: TOOTH,
          outline: false,
        }),
      ],
    },
    ...pair({
      // His moustache: thick at the middle, thin and curled up at its ends.
      name: "moustache-right",
      at: [1.2, -12.6, 8.4],
      turn: [0, 0, -1.95],
      shape: { kind: "capsule", radius: 2, length: 5.5 },
      shapeAt: [0, 3.6, 0],
      color: HAIR,
      shine: 0.4,
      parts: [
        {
          name: "moustache-mid-right",
          at: [0, 7.6, 0],
          turn: [0, 0, 0.75],
          shape: { kind: "capsule", radius: 1.45, length: 4.4 },
          shapeAt: [0, 2.6, 0],
          color: HAIR,
          shine: 0.4,
          parts: [
            {
              name: "moustache-end-right",
              at: [0, 5.6, 0],
              turn: [0, 0, 1.25],
              shape: { kind: "capsule", radius: 0.95, length: 3.4 },
              shapeAt: [0, 1.9, 0],
              color: HAIR,
            },
          ],
        },
      ],
    }),
    ...pair(bossEye([7, -5, 7], BROWN, EYES)),
    ...pair({
      name: "brow-right",
      at: [7.4, 2.4, 13],
      turn: [0, 0, -1.3],
      shape: { kind: "capsule", radius: 2.1, length: 9.5 },
      color: HAIR,
      outline: false,
    }),
    ...pair({
      // The roots of his antennas.
      name: "root-right",
      at: [2.6, -0.6, 8.5],
      shape: { kind: "sphere", size: [2.3, 2.3, 2] },
      color: DARK,
    }),
    crown("crown", [0.6, 10.2, 11]),
  ],
});

/** The face for a mood, and the mouth: 0 is shut, 1 is wide open. */
export function kingFace(input: FigureInput, mood: Mood, open = 0): Pose {
  return addPoses(face(input, mood, EYES), {
    maw: { grow: [0.4 + 0.75 * open, Math.max(open, 0.001), 1], move: [0, -2.4 * open, 0] },
    muzzle: { move: [0, -1.8 * open, 0] },
  });
}

/** His moustache twitches, and it lifts with his mouth. */
export function moustache(time: number, lift = 0, perSecond = 1.3): Pose {
  const twitch = (phase: number): PartPose => ({
    turn: [0, 0, 0.09 * wave(time, perSecond, phase) + 0.45 * lift],
  });
  return addPoses(
    bothSides("moustache-right", twitch(0), twitch(0.4)),
    bothSides("moustache-end-right", { turn: [0, 0, 0.2 * wave(time, perSecond * 1.6)] }),
  );
}
