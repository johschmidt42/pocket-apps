import { HARLEQUIN, HARLEQUIN_LEAD } from "../content/harlequins.ts";
import { pair, type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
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

// The harlequin ladybug ("Asiatischer Marienkäfer"), the rival of Seven, and the leader of its squad. The player sees
// them from above: +y is forward (the head), +z is up to the camera. The view turns the whole figure to its flight.
// Thus no pose moves the top part "body": the poses move "torso".
//
// They must not look like Seven. He is red with 7 spots, round and friendly, with goggles on a black head, and his wing
// covers stand wide open. A harlequin is orange with many small spots, and has the sign of a real one: the black "M" on
// its pale neck shield. It holds its covers back, as the wings of a fighter plane, has mean eyes under black brows, and
// a gun of its own under its head. The leader is the dark form of the same beetle: black with big orange spots. He
// wears a white scarf, as the ace of a squad.

const ORANGE = "#ff8a1c";
const BLACK = "#1d1a22";
const NIGHT = "#26222e";
const FLAME = "#ff7416";
const PALE = "#fff3d6";
const BELLY = "#5a3322";
const WING = "#ffe9c4";
const LEG = "#2a2028";
const EYE = "#fffbe8";
const RAGE = "#ff3a1c";
const STEEL = "#5d6675";
const MUZZLE = "#ff4fa0";
const SCARF = "#fdf8ee";
const SCARF_END = "#ffb04a";

/** The right wing cover: a high dome. Its hinge is at the shoulder. The left one is its mirror picture. */
const COVER: Vec3 = [9.5, 15.5, 7];
const COVER_AT: Vec3 = [5.6, -14.5, -1];

/** A spot on the right cover: its place from the middle of the cover, and its radius. */
type Spot = [x: number, y: number, size: number];

/** The many spots of the orange form, and the two big ones of the black form. */
const MANY_SPOTS: Spot[] = [
  [-3.6, 10.5, 2],
  [2.6, 9.6, 2.2],
  [-5.6, 3.4, 2],
  [0.4, 3.4, 2.7],
  [6.2, 2.8, 2.1],
  [-4, -4.6, 2.3],
  [3, -4.2, 2.5],
  [-2.2, -10.8, 1.9],
  [3.4, -10.4, 1.8],
];
const BIG_SPOTS: Spot[] = [
  [0.8, 5.2, 4.6],
  [0, -6.6, 3.8],
];

function coverSpot(index: number, [x, y, size]: Spot, color: string): Part {
  const [a, b, c] = COVER;
  const z = c * Math.sqrt(Math.max(1 - (x / a) ** 2 - (y / b) ** 2, 0));
  return {
    name: `spot-${String(index + 1)}-right`,
    at: [COVER_AT[0] + x, COVER_AT[1] + y, COVER_AT[2] + z],
    face: [x / a ** 2, y / b ** 2, z / c ** 2],
    shape: { kind: "sphere", size: [size, size, 0.8] },
    color,
    outline: false,
  };
}

/** A thin leg. The angles are for the right side: a negative angle points out to the right. */
function leg(name: string, at: Vec3, turn: number): Part {
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 1.1, length: 7 },
    shapeAt: [0, 4, 0],
    color: LEG,
  };
}

/** A stroke of the "M" on the neck shield. */
function stroke(name: string, at: Vec3, turn: number, length: number): Part {
  return {
    name,
    at,
    turn: [0, 0, turn],
    shape: { kind: "capsule", radius: 0.95, length },
    color: BLACK,
    outline: false,
  };
}

/** The scarf of the leader: a knot behind his neck, and two ends that flutter over his back. */
function scarf(): Part[] {
  const end = (side: "right" | "left", at: Vec3, turn: number): Part => ({
    name: `scarf-${side}`,
    at,
    turn: [0, 0, turn],
    shape: { kind: "sphere", size: [2.4, 6.4, 0.9] },
    shapeAt: [0, -5.4, 0],
    color: SCARF,
    parts: [
      {
        name: `scarf-end-${side}`,
        at: [0, -10, 0],
        shape: { kind: "sphere", size: [2.7, 5.4, 0.9] },
        shapeAt: [0, -4, 0],
        color: SCARF,
        parts: [
          {
            name: `scarf-tip-${side}`,
            at: [0, -7.4, 0.5],
            shape: { kind: "sphere", size: [2, 1.5, 0.8] },
            color: SCARF_END,
            outline: false,
          },
        ],
      },
    ],
  });
  return [
    {
      name: "scarf-ring",
      at: [0, 4.6, 5.6],
      shape: { kind: "sphere", size: [8.6, 2.7, 3] },
      color: SCARF,
    },
    end("right", [2, 4, 8.4], 0.28),
    end("left", [-0.6, 4, 8.8], -0.12),
  ];
}

/** The parts of a harlequin ladybug in the colors of one form. */
function rootOf(cover: string, spot: string, spots: Spot[], extra: Part[]): Part {
  return {
    name: "body",
    parts: [
      {
        name: "torso",
        parts: [
          ...pair(leg("front", [7, 8, -4], -0.95)),
          ...pair(leg("mid", [9, 0, -4], -1.6)),
          ...pair(leg("rear", [8, -8, -4], -2.3)),
          {
            name: "abdomen",
            at: [0, -7, -1],
            shape: { kind: "sphere", size: [10.5, 15, 6.5] },
            color: BELLY,
            shine: 0.05,
          },
          ...pair({
            // The thin wing: it stands out to the side under its cover and beats.
            name: "wing-right",
            at: [4, 4, 0],
            turn: [0, 0, 1.05],
            shape: { kind: "sphere", size: [5.6, 13.5, 0.5] },
            shapeAt: [1.5, -13.5, 0],
            color: WING,
            surface: "wing",
          }),
          ...pair({
            name: "cover-right",
            at: [2.2, 6, 5],
            turn: [-0.12, 0.22, 0.4],
            shape: { kind: "sphere", size: COVER },
            shapeAt: COVER_AT,
            color: cover,
            parts: spots.map((each, index) => coverSpot(index, each, spot)),
          }),
          {
            // The gun: one dark barrel under the head. Before a burst, its muzzle glows in the pink of the shots.
            name: "gun",
            at: [0, 17, -2],
            shape: { kind: "cylinder", radius: 2.1, length: 13 },
            shapeAt: [0, 6.5, 0],
            color: STEEL,
            parts: [
              {
                name: "muzzle",
                at: [0, 12.6, 0],
                turn: [Math.PI / 2, 0, 0],
                shape: { kind: "torus", radius: 2.2, tube: 1.1 },
                color: NIGHT,
              },
              {
                name: "muzzle-glow",
                at: [0, 14, 1],
                shape: { kind: "sphere", size: [4.4, 4.4, 2] },
                color: MUZZLE,
                surface: "flat",
                outline: false,
              },
              {
                name: "muzzle-core",
                at: [0, 14, 3],
                shape: { kind: "sphere", size: [2.2, 2.2, 1] },
                color: "#ffffff",
                surface: "flat",
                outline: false,
              },
            ],
          },
          {
            // The pale neck shield with the black "M": the sign of a real harlequin ladybug.
            name: "shield",
            at: [0, 9, 4],
            shape: { kind: "sphere", size: [12.6, 7, 5.4] },
            color: PALE,
            shine: 0.15,
            parts: [
              ...pair(stroke("m-side-right", [4.7, -0.4, 5], -0.12, 4.6)),
              ...pair(stroke("m-middle-right", [2, 0.6, 5.4], -0.75, 3.8)),
            ],
          },
          {
            name: "head",
            at: [0, 16, 4.4],
            shape: { kind: "sphere", size: [8, 6, 5.6] },
            color: BLACK,
            parts: [
              ...pair({
                name: "eye-right",
                at: [4, 1.6, 4],
                shape: { kind: "sphere", size: [3.5, 3.1, 1.8] },
                color: EYE,
                surface: "flat",
                parts: [
                  {
                    name: "rage-right",
                    at: [0, 0, 0.9],
                    shape: { kind: "sphere", size: [3.2, 2.8, 1.4] },
                    color: RAGE,
                    surface: "flat",
                    outline: false,
                  },
                  {
                    name: "pupil-right",
                    at: [-0.9, 0.9, 2.2],
                    shape: { kind: "sphere", size: [1.3, 1.4, 0.7] },
                    color: BLACK,
                    surface: "flat",
                    outline: false,
                  },
                ],
              }),
              ...pair({
                // The mean brow over the back half of the eye. Its inner end points forward: the head mostly points
                // down to Seven, and there the brow must be low in the middle.
                name: "brow-right",
                at: [4.4, -0.6, 7.2],
                turn: [0, 0, 1.08],
                shape: { kind: "capsule", radius: 1.35, length: 5.4 },
                color: cover === ORANGE ? "#b8480c" : FLAME,
                outline: false,
              }),
              ...pair({
                name: "antenna-right",
                at: [4, 4.6, 1],
                turn: [0, 0, -0.7],
                shape: { kind: "capsule", radius: 0.8, length: 5 },
                shapeAt: [0, 3, 0],
                color: LEG,
                parts: [
                  {
                    name: "antenna-tip-right",
                    at: [0, 6.4, 0],
                    shape: { kind: "sphere", size: [1.5, 1.8, 1.5] },
                    color: LEG,
                  },
                ],
              }),
            ],
          },
          ...extra,
        ],
      },
    ],
  };
}

/** The motion in the air. All other motions lie on top of it. `open` is how far the covers stand out (0: swept back). */
function flight(input: FigureInput, open: number): Pose {
  const { time } = input;
  const swing = (perSecond: number, phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, perSecond, phase) * size],
  });
  const flutter = wave(time, 11) * 0.03;
  const blink = (time + 1.3) % 3.3 < 0.1 ? 0.2 : 1;
  return addPoses(
    { torso: { move: [0, wave(time, 1.3) * 0.8, 0], turn: [0, wave(time, 0.7) * 0.08, 0] } },
    bothSides("cover-right", { turn: [flutter - 0.2 * open, 0, 0.62 * open] }),
    bothSides(
      "wing-right",
      { turn: [wave(time, 19) * 0.3, 0, 0.35 * open + wave(time, 19, 0.25) * 0.2] },
      { turn: [wave(time, 19) * 0.3, 0, 0.35 * open + wave(time, 19, 0.25) * 0.2] },
    ),
    bothSides("eye-right", { grow: [1, blink, 1] }),
    bothSides("antenna-right", swing(2, 0, 0.12), swing(2, 0.4, 0.12)),
    bothSides("leg-front-right", swing(1.1, 0, 0.1), swing(1.1, 0.5, 0.1)),
    bothSides("leg-rear-right", swing(1.1, 0.5, 0.1), swing(1.1, 1, 0.1)),
  );
}

/** The scarf of the leader flutters in the wind of his flight. */
function scarfPose({ time }: FigureInput): Pose {
  const swing = (phase: number, size: number): PartPose => ({
    turn: [0, 0, wave(time, 2.6, phase) * size],
  });
  return {
    "scarf-right": swing(0, 0.16),
    "scarf-left": swing(0.35, 0.16),
    "scarf-end-right": swing(0.8, 0.4),
    "scarf-end-left": swing(0.15, 0.4),
  };
}

/** The gun glows with this strength: 0 is off. */
function glow(strength: number): Pose {
  return {
    "muzzle-glow": { grow: strength },
    "muzzle-core": { grow: strength },
  };
}

/** Furious eyes: red and pulsing, with steep brows. */
function rage(input: FigureInput): Pose {
  if (input.angry !== true) return bothSides("rage-right", { grow: 0 });
  return addPoses(
    { torso: { move: [wave(input.time, 21) * 0.7, 0, 0] } },
    bothSides("rage-right", { grow: 1 + 0.12 * wave(input.time, 4) }),
    bothSides("brow-right", { turn: [0, 0, -0.16], move: [-0.4, 0.5, 0] }),
  );
}

/** The seconds of the barrel roll at the end of the air show. */
const ROLL_SECONDS = 0.7;
/** The seconds of the death: it spins down as a plane that was shot. */
export const HARLEQUIN_DEATH_SECONDS = 0.9;

/** The animator of one form: its size, and the motions that only this form has on top of all others. */
function poseOf(size: number, own: (input: FigureInput) => Pose = () => ({})) {
  return (input: FigureInput): FigurePose => {
    const t = input.motionTime;
    const on = (open: number, motion: Pose, flash = 0, light = 0): FigurePose => ({
      parts: addPoses(flight(input, open), rage(input), own(input), glow(light), motion, {
        torso: { grow: size },
      }),
      flash,
    });
    switch (input.motion) {
      case "airshow":
        // In the show, it flies flat and fast, with its covers swept back.
        return on(0.15, { torso: { grow: [0.95, 1.07, 1] } });
      case "roll": {
        // A barrel roll around its long axis: it leaves the row to its place.
        const part = Math.min(t / ROLL_SECONDS, 1);
        const lift = Math.sin(Math.PI * part);
        return on(0.3, {
          torso: { turn: [0, ease(part) * 2 * Math.PI, 0], grow: 1 + 0.16 * lift },
        });
      }
      case "warn": {
        // The warning: its covers snap open, it rears back, shakes and blinks.
        const up = ease(t / 0.14);
        const blink = wave(t, 6, 0.25) > 0 ? 0.4 : 0;
        return on(
          0.35 + 0.85 * up,
          {
            torso: {
              move: [wave(t, 17) * 0.9, -4 * up, 0],
              grow: [1 + 0.1 * up, 1 - 0.07 * up, 1],
            },
          },
          blink,
        );
      }
      case "command": {
        // The leader sends a pair: he throws his covers open two times, and grows.
        const clap = Math.max(wave(t, 4), 0);
        return on(0.4 + 0.9 * clap, {
          torso: { grow: 1 + 0.12 * clap },
          ...bothSides("antenna-right", { turn: [0, 0, 0.5 * clap] }),
        });
      }
      case "plunge":
        // Long and narrow, with its covers swept back: a plane in its dive.
        return on(0, {
          torso: { grow: [0.88, 1.16, 1], turn: [0, wave(input.time, 3) * 0.12, 0] },
        });
      case "aim": {
        // It brakes with wide covers, and its muzzle glows more and more.
        const up = ease(t / 0.15);
        const charge = 0.35 + 0.75 * ease(t / HARLEQUIN.aimSeconds);
        return on(
          0.95 * up,
          {
            torso: { grow: [1 + 0.08 * up, 1 - 0.06 * up, 1] },
            ...bothSides("brow-right", { move: [0, 0.6 * up, 0] }),
          },
          0,
          charge * (1 + 0.15 * wave(t, 9)),
        );
      }
      case "shoot": {
        // Each shot kicks it back.
        const shot = (t % HARLEQUIN.shotGapSeconds) / HARLEQUIN.shotGapSeconds;
        const kick = 1 - ease(shot * 1.4);
        return on(
          0.95,
          {
            torso: { move: [0, -4.5 * kick, 0], grow: [1 + 0.1 * kick, 1 - 0.1 * kick, 1] },
            gun: { move: [0, -3 * kick, 0] },
          },
          0,
          0.5 + 1.2 * kick,
        );
      }
      case "reel":
        // It staggers: its covers flap one after the other, and its eyes roll.
        return on(0.4, {
          torso: { turn: [0, wave(t, 1.6) * 0.45, wave(t, 2.3) * 0.35] },
          "cover-right": { turn: [0, 0, 0.4 + wave(t, 3) * 0.4] },
          "cover-left": { turn: [0, 0, -0.4 - wave(t, 3, 0.5) * 0.4] },
          ...bothSides("brow-right", { turn: [0, 0, 0.9], move: [0, -1.8, 0] }),
          ...bothSides("eye-right", { grow: 1.25 }),
          ...bothSides(
            "pupil-right",
            { move: [0.9 + Math.cos(t * 11) * 1.2, -0.9 + Math.sin(t * 11) * 1.2, 0] },
            { move: [-0.9 + Math.cos(t * 11 + 2) * 1.2, -0.9 + Math.sin(t * 11 + 2) * 1.2, 0] },
          ),
        });
      case "hit": {
        const squash = 1 - ease(t / 0.25);
        return on(
          0.4 + 0.5 * squash,
          { torso: { grow: [1 + 0.16 * squash, 1 - 0.14 * squash, 1] } },
          squash,
        );
      }
      case "death": {
        // A plane that was shot down: it spins faster and faster, one cover breaks off, and it gets smaller and smaller.
        const part = Math.min(t / HARLEQUIN_DEATH_SECONDS, 1);
        const shrink = keys(
          [
            [0, 1],
            [0.1, 1.2],
            [HARLEQUIN_DEATH_SECONDS, 0.12],
          ],
          t,
        );
        return on(
          0.8,
          {
            torso: { turn: [0.5 * part, 0, 4 * t + 13 * t * t], grow: shrink },
            "cover-right": { move: [46 * part, -20 * part, 6], turn: [0, 5 * part, 5 * part] },
            ...bothSides("brow-right", { turn: [0, 0, 0.9], move: [0, -1.8, 0] }),
          },
          1 - ease(t / 0.15),
        );
      }
      default:
        return on(0.4, {});
    }
  };
}

const MOTIONS: Figure["motions"] = [
  { name: "hover", label: "Formation", seconds: null },
  { name: "airshow", label: "Flugschau", seconds: null },
  { name: "roll", label: "Rolle", seconds: null },
  { name: "warn", label: "Warnen", seconds: null },
  { name: "plunge", label: "Sturzflug", seconds: null },
  { name: "aim", label: "Zielen", seconds: null },
  { name: "shoot", label: "Feuern", seconds: null },
  { name: "reel", label: "Verwirrt", seconds: null },
  { name: "hit", label: "Treffer", seconds: 0.25 },
  { name: "death", label: "Tod", seconds: HARLEQUIN_DEATH_SECONDS },
];

/** The figure is this much larger than its parts. */
const SIZE = 1.08;

export const harlequin: Figure = {
  name: "harlequin",
  label: "Harlekin",
  spec: { root: rootOf(ORANGE, BLACK, MANY_SPOTS, []), shine: 0.7 },
  motions: MOTIONS,
  pose: poseOf(SIZE),
};

export const harlequinLead: Figure = {
  name: "harlequinlead",
  label: "Harlekin-Anführer",
  spec: { root: rootOf(NIGHT, FLAME, BIG_SPOTS, scarf()), shine: 0.7 },
  motions: [...MOTIONS, { name: "command", label: "Befehlen", seconds: null }],
  pose: poseOf((SIZE * HARLEQUIN_LEAD.radius) / HARLEQUIN.radius, scarfPose),
};
