import { ATLAS_MOTH } from "../content/atlasmoth.ts";
import {
  COBRA_PICTURE,
  FORE_FRAME,
  HIND_FRAME,
  WING_PICTURES,
  wingPicture,
  type WingFrame,
} from "./atlasmoth-wings.ts";
import { bossDeath, BOSS_DEATH_MOTION_SECONDS } from "./boss-death.ts";
import {
  ANGRY,
  bossEye,
  bossFlash,
  DAZED,
  face,
  FURIOUS,
  mixMood,
  restMood,
  SURPRISED,
  type Mood,
} from "./boss-face.ts";
import {
  pair,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
  type PictureName,
} from "./model.ts";
import { addPoses, bothSides, clamp, ease, keys, wave, type PartPose, type Pose } from "./pose.ts";

// The Atlas Moth ("Der Atlasspinner"), the second mini boss of chapter 6, seen from above: a giant red brown moth with
// four huge painted wings (`atlasmoth-wings.ts`, `render/atlasmoth-painter.ts`), a furry body with a cream collar, an
// angry face and two feathery antennas. Its front is at -y. The tips of its fore wings are snake heads: a head rears up
// as a picture of its own ("cobra-right") and strikes. In the input, `tilt` is the side of the snake head that rears
// (1 right, -1 left), `open` how far it rears (0 to 1), `arm` the turn of its wing, and `wear` 1 gives the torn wings of
// phase 3. See `ATLAS_MOTH` and `sim/atlasmoth.ts`.

const FUR = "#8c3a22";
const FUR_DARK = "#6a2716";
const FUR_LIT = "#b2593a";
const COLLAR = "#ecdcb8";
const HEAD = "#93412a";
const BROW = "#2e120b";
const PALP = "#c98a5a";
const MAW = "#3d0a12";
const ANTENNA = "#c58447";
const TONGUE = "#c23a48";

const EYES = 0.7;

/** The joint of a wing at its root, turned to the line of the sim, with its picture (whole, and torn). */
function wing(
  kind: "fore" | "hind",
  frame: WingFrame,
  side: "right" | "left",
  extra: Part[] = [],
): Part {
  const spec = ATLAS_MOTH.wings[kind];
  const mirror = side === "right" ? 1 : -1;
  const { width, height, middleAlong, middleBehind } = wingPicture(frame);
  const picture = (name: string, of: PictureName): Part => ({
    name: `${kind}-${name}-${side}`,
    at: [0, 0, 0],
    shape: { kind: "picture", picture: of, width, height },
    shapeAt: [mirror * middleAlong, middleBehind, 0],
    outline: false,
  });
  const pictures = WING_PICTURES[kind][side];
  return {
    name: `${kind}wing-${side}`,
    at: [
      (mirror * spec.rootX) / ATLAS_MOTH.size,
      spec.rootY / ATLAS_MOTH.size,
      kind === "fore" ? 2.6 : 1.4,
    ],
    turn: [0, 0, mirror * spec.angle],
    parts: [picture("whole", pictures.whole), picture("torn", pictures.torn), ...extra],
  };
}

/** The snake head at the tip of a fore wing: it is not there until it rears. Its tongue flickers. */
function cobra(side: "right" | "left"): Part {
  const mirror = side === "right" ? 1 : -1;
  return {
    name: `cobra-${side}`,
    at: [mirror * FORE_FRAME.length, 0, 3],
    turn: [0, 0, mirror * 0.5],
    shape: { kind: "picture", picture: "atlas-cobra", ...COBRA_PICTURE },
    outline: false,
    parts: [
      {
        name: `tongue-${side}`,
        at: [0, -COBRA_PICTURE.height / 2 + 1, -0.5],
        parts: [
          {
            name: `tongue-root-${side}`,
            turn: [0, 0, Math.PI],
            shape: { kind: "capsule", radius: 0.55, length: 4 },
            shapeAt: [0, 2.2, 0],
            color: TONGUE,
            outline: false,
          },
          ...[-1, 1].map((fork): Part => ({
            name: `tongue-fork-${fork > 0 ? "out" : "in"}-${side}`,
            at: [0, -4.4, 0],
            turn: [0, 0, Math.PI + fork * 0.45],
            shape: { kind: "capsule", radius: 0.4, length: 1.8 },
            shapeAt: [0, 1.1, 0],
            color: TONGUE,
            outline: false,
          })),
        ],
      },
    ],
  };
}

/** A feathery antenna: a shaft with barbs on both sides. All barbs have one shape: the figure draws them together. */
function antenna(): Part {
  const barbs = 9;
  return {
    name: "antenna-right",
    at: [3.4, -7.4, 6.4],
    turn: [0, 0, -2.6],
    shape: { kind: "capsule", radius: 0.8, length: 22 },
    shapeAt: [0, 11, 0],
    color: ANTENNA,
    outline: false,
    parts: Array.from({ length: barbs }, (_, index) => index).flatMap((index) => {
      const along = 3 + index * 2.3;
      // Near the tip the barbs lie closer to the shaft: the antenna is narrow there.
      const spread = 1.15 - (index / (barbs - 1)) * 0.75;
      return [-1, 1].map((side): Part => ({
        name: `barb-${String(index)}-${side > 0 ? "out" : "in"}-right`,
        at: [0, along, 0],
        turn: [0, 0, -side * spread],
        shape: { kind: "capsule", radius: 0.42, length: 4.2 },
        shapeAt: [0, 2.4, 0],
        color: ANTENNA,
        outline: false,
      }));
    }),
  };
}

const THORAX: Part = {
  name: "thorax",
  at: [0, 0, 8],
  shape: { kind: "sphere", size: [13.5, 14.5, 8.5] },
  color: FUR,
  surface: "soft",
  shine: 0.2,
  parts: [
    {
      name: "thorax-lit",
      at: [-2.6, 2, 4.4],
      shape: { kind: "sphere", size: [8, 9, 4] },
      color: FUR_LIT,
      outline: false,
    },
    {
      // The cream collar at its front.
      name: "collar",
      at: [0, -11.5, 3.2],
      shape: { kind: "sphere", size: [10.5, 3.4, 4] },
      color: COLLAR,
      surface: "soft",
      outline: false,
    },
    ...pair({
      // The furry caps over the roots of its wings, with a cream edge.
      name: "shoulder-right",
      at: [8.5, -2.5, 3],
      turn: [0, 0, 0.25],
      shape: { kind: "sphere", size: [4.6, 8.6, 3.4] },
      color: FUR_DARK,
      surface: "soft",
      shine: 0,
      parts: [
        {
          name: "shoulder-edge-right",
          at: [2.6, 0, 0.6],
          shape: { kind: "sphere", size: [1.4, 7.4, 2.6] },
          color: COLLAR,
          outline: false,
        },
      ],
    }),
  ],
};

/** Its abdomen: furry, with cream rings. Its tip curls in the display. */
const ABDOMEN: Part = {
  name: "abdomen",
  at: [0, 9, 6],
  shape: { kind: "sphere", size: [9.4, 12.4, 7] },
  shapeAt: [0, 10, 0],
  color: FUR,
  surface: "soft",
  shine: 0.2,
  parts: [
    ...[4, 9, 14, 19].map((y, index): Part => {
      const part = (y - 10) / 12.4;
      const round = Math.sqrt(Math.max(1 - part * part, 0.1));
      return {
        name: `ring-${String(index)}`,
        at: [0, y, 0.4],
        shape: { kind: "sphere", size: [9.6 * round, 1.2, 7.2 * round] },
        color: index % 2 === 0 ? COLLAR : "#d9b98a",
        outline: false,
      };
    }),
  ],
};

const HEAD_PART: Part = {
  name: "head",
  at: [0, -17, 9.5],
  shape: { kind: "sphere", size: [11.6, 9.4, 8.4] },
  color: HEAD,
  surface: "soft",
  shine: 0.3,
  parts: [
    ...pair(bossEye([5.4, -3, 5.4], HEAD, EYES)),
    ...pair({
      name: "brow-right",
      at: [5.8, 2.6, 9.2],
      turn: [0, 0, -1.3],
      shape: { kind: "capsule", radius: 1.6, length: 7 },
      color: BROW,
      outline: false,
    }),
    ...pair({
      // The furry palps at its face: it has no mouth to eat with.
      name: "palp-right",
      at: [2, -8.4, 2.6],
      shape: { kind: "sphere", size: [2.3, 3, 2] },
      color: PALP,
      surface: "soft",
      outline: false,
    }),
    {
      // A dark slit between the palps: it shows only in a cry.
      name: "maw",
      at: [0, -9, 3],
      shape: { kind: "sphere", size: [2.6, 1.6, 1.2] },
      color: MAW,
      outline: false,
    },
    ...pair(antenna()),
  ],
};

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        wing("hind", HIND_FRAME, "right"),
        wing("hind", HIND_FRAME, "left"),
        wing("fore", FORE_FRAME, "right", [cobra("right")]),
        wing("fore", FORE_FRAME, "left", [cobra("left")]),
        ABDOMEN,
        THORAX,
        HEAD_PART,
      ],
    },
  ],
};

/** A beat of its wings: 1 at the top, a fast stroke down, then slowly up again. `part` goes from 0 to 1 in a beat. */
export function beatLift(part: number): number {
  const t = part - Math.floor(part);
  return t < 0.25 ? 1 - ease(t / 0.25) : ease((t - 0.25) / 0.75);
}

/** The four wings: `lift` up (0 flat, 1.3 high), `sweep` back (more than 0) or forward. The hind wings follow a little. */
function wings(lift: number, sweep = 0, hindLift = lift * 0.85): Pose {
  return addPoses(
    bothSides("forewing-right", { turn: [0, -lift, sweep] }),
    bothSides("hindwing-right", { turn: [0, -hindLift, sweep * 0.6] }),
  );
}

/** Its antennas: `back` folds them back over its head, `twitch` makes them tremble. */
function antennas(time: number, back = 0, twitch = 0.06): Pose {
  return bothSides(
    "antenna-right",
    { turn: [0, 0, -back + twitch * wave(time, 1.1)] },
    { turn: [0, 0, -back + twitch * wave(time, 1.1, 0.35)] },
  );
}

/** The torn wings of phase 3. */
function dress(input: FigureInput): Pose {
  const torn = (input.wear ?? 0) >= 1;
  return addPoses(
    bothSides("fore-whole-right", { grow: torn ? 0 : 1 }),
    bothSides("fore-torn-right", { grow: torn ? 1 : 0 }),
    bothSides("hind-whole-right", { grow: torn ? 0 : 1 }),
    bothSides("hind-torn-right", { grow: torn ? 1 : 0 }),
  );
}

/** The face for a mood, and its slit: 0 is shut, 1 is wide open. */
function mothFace(input: FigureInput, mood: Mood, open = 0): Pose {
  return addPoses(face(input, mood, EYES), {
    maw: { grow: [0.5 + 0.8 * open, Math.max(open, 0.001), 1] },
    ...bothSides("palp-right", { move: [1.1 * open, -0.6 * open, 0] }),
  });
}

/** It breathes. All motions lie on top of it. */
function alive(input: FigureInput): Pose {
  const breath = wave(input.time, 0.5);
  return addPoses(dress(input), {
    figure: { grow: ATLAS_MOTH.size },
    abdomen: {
      grow: [1 + 0.03 * breath, 1 - 0.015 * breath, 1],
      turn: [0, 0, 0.03 * wave(input.time, 0.7)],
    },
    thorax: { grow: 1 + 0.015 * breath },
  });
}

/**
 * A snake head: it grows out of the tip of the wing on the side `side` (`open` from 0 to 1), sways as a cobra and
 * flickers its tongue. Its wing turns `arm` at its root.
 */
function snake(input: FigureInput, side: number, open: number, arm = 0): Pose {
  if (open <= 0 && arm === 0) return {};
  const { time } = input;
  const sway = 0.18 * wave(time, 1.6) * (1 - 0.6 * Math.abs(arm));
  const flick = open > 0.6 && wave(time, 7) > 0 ? 1 : 0.001;
  const head = {
    grow: open * (1.2 + 0.07 * wave(time, 3.2)),
    move: [0, -2 * open, 7 * open] satisfies [number, number, number],
    turn: [0, 0, sway - 0.35 * open] satisfies [number, number, number],
  };
  return addPoses(
    oneSide("cobra-right", side, head),
    oneSide("tongue-right", side, { grow: [1, flick, 1] }),
    oneSide("forewing-right", side, { turn: [0, -0.15 * open, arm] }),
  );
}

/** The pose of one part of the right side (1) or of its mirror part on the left side (-1). Its other part does not move. */
function oneSide(rightName: string, side: number, partPose: PartPose): Pose {
  const both = bothSides(rightName, partPose);
  const name = side > 0 ? rightName : rightName.replace("right", "left");
  const one = both[name];
  return one === undefined ? {} : { [name]: one };
}

/** A snake head is not there until it rears: a part with no pose has no size. */
function hideSnakes(parts: Pose): Pose {
  const hidden: Pose = {};
  for (const name of ["cobra-right", "cobra-left"])
    if (parts[name] === undefined) hidden[name] = { grow: 0 };
  return { ...parts, ...hidden };
}

/** The snake head of the input (the sim gives its side, how far it rears, and the turn of its wing). */
function snakeOfInput(input: FigureInput): Pose {
  return snake(input, input.tilt ?? 0, input.open ?? 0, input.arm ?? 0);
}

/** It rests flat on the floor with its wings open, as a dead leaf. Its eyes are shut, its antennas lie back. */
function rest(input: FigureInput): Pose {
  return addPoses(
    alive(input),
    mothFace(input, DAZED),
    wings(-0.05, 0.12),
    antennas(input.time, 0.7, 0.02),
    bothSides("eye-right", { grow: [1, 0.1, 1] }),
  );
}

/** It wakes: its eyes open wide, its antennas rise, then its face turns furious and its wings tremble. */
function wake(input: FigureInput): Pose {
  const t = input.motionTime;
  const { noticeSeconds } = ATLAS_MOTH.entrance;
  const open = ease(t / 0.25);
  const anger = ease((t - noticeSeconds * 0.45) / 0.35);
  const shiver = anger * wave(t, 12) * 0.08;
  return addPoses(
    alive(input),
    mothFace(input, mixMood(SURPRISED, FURIOUS, anger), 0.3 * anger),
    wings(shiver + 0.2 * anger, 0.12 * (1 - anger)),
    antennas(input.time, 0.7 * (1 - open), 0.05),
    bothSides("eye-right", { grow: [1, 0.1 + 0.9 * open, 1] }),
    { thorax: { grow: 1 + 0.05 * anger } },
  );
}

/** Its slow, heavy flight: one deep beat each second. */
function hover(input: FigureInput, perSecond = ATLAS_MOTH.hover.beatsPerSecond, depth = 0.8): Pose {
  const lift = beatLift(input.time * perSecond);
  return addPoses(
    alive(input),
    mothFace(input, restMood(input)),
    wings(0.1 + depth * lift, -0.06 * (1 - lift)),
    antennas(input.time, -0.05 * (1 - lift)),
    { body: { grow: 1 + 0.025 * (1 - lift), move: [0, 0, 2 * lift] } },
    snakeOfInput(input),
  );
}

/** It flies up from the floor: fast strong beats. */
function rise(input: FigureInput): Pose {
  return addPoses(hover(input, 2.2, 1.1), mothFace(input, FURIOUS, 0.2));
}

/** It lifts its wings high and back: it gathers the air for a gust. */
function lift(input: FigureInput): Pose {
  const up = ease(input.motionTime / (ATLAS_MOTH.gust.liftSeconds * 0.85));
  const tremble = 0.04 * wave(input.time, 9) * up;
  return addPoses(
    alive(input),
    mothFace(input, mixMood(ANGRY, FURIOUS, up), 0.3 * up),
    wings(1.25 * up + tremble, 0.28 * up),
    antennas(input.time, -0.15 * up),
    { body: { grow: 1 + 0.06 * up } },
  );
}

/** It beats its wings down hard, again and again: each beat makes the wind. */
function beat(input: FigureInput): Pose {
  const part = input.motionTime / ATLAS_MOTH.gust.beatSeconds;
  const up = beatLift(part);
  const slam = 1 - up;
  return addPoses(
    alive(input),
    mothFace(input, FURIOUS, 0.5 + 0.4 * slam),
    wings(-0.1 + 1.35 * up, 0.28 * up - 0.3 * slam),
    antennas(input.time, 0.25 * slam),
    { body: { grow: [1 + 0.05 * slam, 1 - 0.04 * slam, 1], move: [0, -2 * slam, 0] } },
  );
}

/** A snake head rears and strikes. The moth leans to its side and keeps its other wings slow. */
function strike(input: FigureInput): Pose {
  const side = input.tilt ?? 1;
  const open = input.open ?? 0;
  return addPoses(
    hover(input, 0.6, 0.35),
    mothFace(input, mixMood(ANGRY, FURIOUS, open), 0.3 * open),
    {
      body: { turn: [0, 0.12 * side * open, -0.06 * side * open] },
      head: { turn: [0, 0, -0.15 * side * open] },
    },
  );
}

/** It shivers: its wings tremble fast, and the scales fall. */
function shiver(input: FigureInput): Pose {
  const t = input.motionTime;
  const strong = ease(t / 0.2);
  const shake = wave(input.time, 15) * strong;
  return addPoses(
    alive(input),
    mothFace(input, FURIOUS, 0.4),
    wings(0.35 + 0.18 * shake, 0.05 * shake),
    antennas(input.time, 0.1, 0.2 * strong),
    { body: { move: [0.8 * shake, 0, 0], grow: 1 + 0.03 * strong } },
    bothSides("eye-right", { grow: [1, 0.6, 1] }),
  );
}

/** High over its shadow: its wings are spread wide and flat, it glides, and it looks down at Seven. */
function soar(input: FigureInput): Pose {
  const glide = wave(input.time, 0.45);
  return addPoses(
    alive(input),
    mothFace(input, FURIOUS, 0.2),
    wings(0.12 + 0.06 * glide, -0.08),
    antennas(input.time, -0.1),
    { body: { turn: [0.04 * glide, 0.05 * wave(input.time, 0.3), 0] } },
  );
}

/** It falls on the floor: its wings go up as it drops. */
function drop(input: FigureInput): Pose {
  const up = ease(input.motionTime / 0.18);
  return addPoses(
    alive(input),
    mothFace(input, FURIOUS, 0.7),
    wings(1.1 * up, 0.15),
    antennas(input.time, 0.2),
  );
}

/**
 * The display on the floor, as a real Atlas Moth in danger: it lies flat, its wings rock slowly forward and back, and
 * both snake heads rear up and sway. Its weak moment: its body is open.
 */
function display(input: FigureInput): Pose {
  const t = input.motionTime;
  const bang = Math.exp(-t * 7);
  const rock = wave(t, 0.8);
  const up = ease((t - 0.1) / 0.35);
  return addPoses(
    alive(input),
    mothFace(input, mixMood(ANGRY, FURIOUS, 0.5), 0.2),
    wings(-0.08 + 0.12 * Math.max(rock, 0), 0.14 * rock),
    antennas(input.time, 0.15, 0.1),
    snake(input, 1, up),
    snake(input, -1, up),
    {
      body: { grow: [1 + 0.12 * bang, 1 - 0.1 * bang, 1] },
      abdomen: { turn: [0, 0, 0.1 * wave(t, 0.8, 0.25)], grow: [1, 0.94, 1] },
    },
  );
}

/** It spirals around a lamp: fast, it banks into the turn. */
function circle(input: FigureInput): Pose {
  return addPoses(hover(input, 2.4, 0.7), mothFace(input, mixMood(ANGRY, FURIOUS, 0.5)), {
    body: { turn: [0, 0.25, 0] },
  });
}

/** It aims at Seven: its wings stay high and back, they tremble. */
function aim(input: FigureInput): Pose {
  const up = ease(input.motionTime / 0.25);
  return addPoses(
    alive(input),
    mothFace(input, FURIOUS, 0.6),
    wings(1.05 * up + 0.05 * wave(input.time, 11), 0.3 * up),
    antennas(input.time, -0.2 * up, 0.15),
  );
}

/** Its dive: its wings lie back tight, its body is long. */
function dive(input: FigureInput): Pose {
  return addPoses(
    alive(input),
    mothFace(input, FURIOUS, 0.8),
    wings(0.5, 0.55, 0.4),
    antennas(input.time, 0.45),
    { body: { grow: [0.92, 1.1, 1] } },
  );
}

/** It hit the floor (or the hot glass of a lamp): it lies flat and dazed, one wing bent up, its antennas twitch. */
function dazed(input: FigureInput, crashed: boolean): Pose {
  const t = input.motionTime;
  const bang = crashed ? Math.exp(-t * 5) : 0;
  const sway = wave(t, 0.7);
  return addPoses(
    alive(input),
    mothFace(input, DAZED),
    wings(0, 0.1),
    bothSides("forewing-right", { turn: [0, -0.45 - 0.1 * sway, 0.1] }, { turn: [0, 0.05, -0.05] }),
    antennas(input.time, 0.35, 0.25),
    {
      body: { grow: [1 + 0.18 * bang, 1 - 0.14 * bang, 1], turn: [0, 0, 0.05 * sway] },
      head: { turn: [0, 0, 0.12 * sway] },
    },
  );
}

/** It flutters at the light, as each moth: fast, small beats, its eyes on the lamp. */
function flutter(input: FigureInput): Pose {
  const { time } = input;
  return addPoses(
    alive(input),
    mothFace(input, mixMood(SURPRISED, ANGRY, 0.35)),
    wings(0.35 + 0.35 * beatLift(time * 5), 0),
    antennas(input.time, -0.2, 0.18),
    {
      body: {
        move: [1.2 * wave(time, 3.1), 1.2 * wave(time, 2.3), 0],
        turn: [0, 0, 0.08 * wave(time, 1.7)],
      },
    },
  );
}

const pulse = (t: number, seconds: number): number =>
  keys(
    [
      [0, 0],
      [0.25, 1],
      [seconds - 0.35, 1],
      [seconds, 0],
    ],
    t,
  );

/** Its cry: it spreads its wings wide forward, both snake heads rear up, and it shakes. */
function scream(input: FigureInput, seconds: number, beats: boolean): Pose {
  const t = input.motionTime;
  const up = pulse(t, seconds);
  const shake = wave(input.time, 16) * up;
  const flap = beats ? 0.4 * beatLift(t * 2.2) * up : 0;
  return addPoses(
    alive(input),
    mothFace(input, mixMood(restMood(input), FURIOUS, up), up),
    wings(0.3 * up + flap + 0.05 * shake, -0.22 * up),
    antennas(input.time, -0.3 * up, 0.2 * up),
    snake(input, 1, up),
    snake(input, -1, up),
    {
      body: { grow: 1 + 0.1 * up, move: [shake, 2 * up, 0] },
      head: { turn: [0, 0, 0.05 * shake] },
    },
  );
}

function poseOf(input: FigureInput): Pose {
  switch (input.motion) {
    case "rest":
      return rest(input);
    case "wake":
      return wake(input);
    case "takeoff":
      return rise(input);
    case "roar":
      return scream(input, ATLAS_MOTH.roarSeconds, false);
    case "rage":
      return scream(input, ATLAS_MOTH.rageSeconds, true);
    case "windup":
      return lift(input);
    case "flap":
      return beat(input);
    case "hood":
      return strike(input);
    case "shiver":
      return shiver(input);
    case "glide":
      return soar(input);
    case "drop":
      return drop(input);
    case "display":
      return display(input);
    case "circle":
      return circle(input);
    case "aim":
      return aim(input);
    case "plunge":
      return dive(input);
    case "crash":
      return dazed(input, true);
    case "dazed":
      return dazed(input, false);
    case "flutter":
      return flutter(input);
    default:
      return hover(input);
  }
}

function pose(input: FigureInput): FigurePose {
  if (input.motion === "death") {
    return bossDeath(
      input,
      hideSnakes(
        addPoses(
          alive(input),
          mothFace(input, SURPRISED, 1),
          wings(clamp(input.motionTime, 0, 1) * 0.6, -0.1),
        ),
      ),
    );
  }
  return { parts: hideSnakes(poseOf(input)), flash: bossFlash(0, input) };
}

export const atlasMoth: Figure = {
  name: "atlasmoth",
  label: "Atlasspinner",
  spec: { root, shine: 0.3 },
  motions: [
    { name: "hover", label: "Schweben", seconds: null },
    { name: "rest", label: "Ruhen", seconds: null },
    { name: "wake", label: "Aufwachen", seconds: ATLAS_MOTH.entrance.noticeSeconds },
    { name: "takeoff", label: "Aufsteigen", seconds: null },
    { name: "roar", label: "Schrei", seconds: ATLAS_MOTH.roarSeconds },
    { name: "rage", label: "Wutschrei", seconds: ATLAS_MOTH.rageSeconds },
    { name: "windup", label: "Ausholen", seconds: null },
    { name: "flap", label: "Flügelschlag", seconds: null },
    { name: "hood", label: "Kobra", seconds: null },
    { name: "shiver", label: "Schütteln", seconds: null },
    { name: "glide", label: "Gleiten", seconds: null },
    { name: "drop", label: "Fallen", seconds: null },
    { name: "display", label: "Drohen", seconds: null },
    { name: "circle", label: "Kreisen", seconds: null },
    { name: "aim", label: "Zielen", seconds: null },
    { name: "plunge", label: "Sturzflug", seconds: null },
    { name: "crash", label: "Aufprall", seconds: null },
    { name: "dazed", label: "Benommen", seconds: null },
    { name: "flutter", label: "Flattern", seconds: null },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
