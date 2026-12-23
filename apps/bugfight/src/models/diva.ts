import { DIVA, type DivaLook } from "../content/diva.ts";
import { bossDeath, BOSS_DEATH_MOTION_SECONDS } from "./boss-death.ts";
import {
  ANGRY,
  bossEye,
  bossFlash,
  DAZED,
  face,
  FURIOUS,
  mixMood,
  PROUD,
  restMood,
  SURPRISED,
  type Mood,
} from "./boss-face.ts";
import { DIVA_WING_PICTURES, divaWingPicture } from "./diva-wings.ts";
import {
  pair,
  partNames,
  type Figure,
  type FigureInput,
  type FigurePose,
  type Part,
} from "./model.ts";
import { addPoses, bothSides, ease, keys, wave, type Pose, type Vec3 } from "./pose.ts";

// The Diva ("Die Diva"), the first mini boss of chapter 7, seen from above: a giant old cicada. Her front is at -y. A broad
// head with eyes far apart, heavy mauve lids, three red jewels on her forehead (the ocelli of a cicada), a striped face
// plate and dark red lips. A collar of old gold fur, a gold "W" on her back, and large clear wings with gold veins
// (`diva-wings.ts`). Her two drums are ribbed domes at the sides of her belly: they bulge and glow on each beat, and they
// can break. After her last moult, her body is pale green. Each colored part has two skins, a dark and a pale one: the pose
// shows one of them. `DivaLook` in the input gives the drums, the skin and the swollen belly.

const BLACK = "#1d2621";
const GREEN = "#2c4a37";
const GREEN_LIT = "#416249";
const GOLD = "#b48d3e";
const GOLD_DARK = "#7d5f28";
const PALE = "#a9c98f";
const PALE_LIT = "#c0d8a2";
const PALE_DARK = "#7fa672";
const LID = "#8d6a86";
const EYE = "#d99a86";
const JEWEL = "#c8372c";
const LIPS = "#8e1f30";
const MAW = "#2c0610";
const BROW = "#15100c";
const LEG = "#26352b";
const LEG_PALE = "#8fb37c";
const DRUM_HOT = "#ffc65a";
const HOLE = "#120d0c";

const EYES = 0.78;

/** The two skins of a part: the same shape in its dark and in its pale color. */
function skins(name: string, part: Omit<Part, "name">, pale: string, side = ""): Part[] {
  return [
    { ...part, name: `${name}-dark${side}` },
    { ...part, name: `${name}-pale${side}`, color: pale },
  ];
}

/** A wing at its root: the picture with gold veins, and the pale one. */
function wing(kind: "fore" | "hind", side: "right" | "left", at: Vec3): Part {
  const mirror = side === "right" ? 1 : -1;
  const { width, height, middleX, middleY } = divaWingPicture(kind);
  const pictures = DIVA_WING_PICTURES[kind][side];
  const picture = (skin: "dark" | "pale"): Part => ({
    name: `${kind}-${skin}-${side}`,
    shape: { kind: "picture", picture: pictures[skin], width, height },
    shapeAt: [mirror * middleX, middleY, 0],
    outline: false,
  });
  return {
    name: `${kind}wing-${side}`,
    at: [mirror * at[0], at[1], at[2]],
    parts: [picture("dark"), picture("pale")],
  };
}

/** A leg in two parts. The angle is for the right side: 0 points to her back, more turns it to her front. */
function leg(name: string, at: Vec3, turn: number, knee: number, length: number): Part {
  const limb = (radius: number, far: number): Omit<Part, "name"> => ({
    shape: { kind: "capsule", radius, length: far },
    shapeAt: [0, far / 2, 0],
    color: LEG,
    shine: 0.5,
  });
  return {
    name: `leg-${name}-right`,
    at,
    turn: [0, 0, -turn],
    parts: [
      ...skins(`thigh-${name}`, limb(1.9, length), LEG_PALE, "-right"),
      {
        name: `shin-${name}-right`,
        at: [0, length + 0.5, 0],
        turn: [0, 0, -knee],
        parts: skins(`foot-${name}`, limb(1.3, length * 0.95), LEG_PALE, "-right"),
      },
    ],
  };
}

/** A drum at the side of her belly: a dark frame, a ribbed gold skin, the light on a beat, and the hole when it broke. */
function drum(): Part {
  const rib = (index: number): Part => ({
    name: `drum-rib-${String(index)}-right`,
    at: [-3.6 + index * 2.4, 0, 5.2 - Math.abs(index - 1.5) * 0.5],
    shape: { kind: "capsule", radius: 0.6, length: 10 - Math.abs(index - 1.5) * 2.4 },
    color: GOLD_DARK,
    outline: false,
  });
  return {
    name: "drum-right",
    at: [DIVA.drum.x / DIVA.size, DIVA.drum.y / DIVA.size, 17],
    turn: [0, 0.32, -0.18],
    parts: [
      ...skins(
        "drum-frame",
        {
          shape: { kind: "sphere", size: [8.2, 10, 4.2] },
          color: BLACK,
          surface: "soft",
          shine: 0.25,
        },
        PALE_DARK,
        "-right",
      ),
      {
        name: "drum-skin-right",
        parts: [
          {
            name: "drum-dome-right",
            shape: { kind: "sphere", size: [6.4, 8.2, 5.4] },
            color: GOLD,
            surface: "soft",
            shine: 0.25,
            outline: false,
          },
          ...[0, 1, 2, 3].map(rib),
        ],
      },
      {
        // The light on a beat: a bright dome over the skin.
        name: "drum-light-right",
        shape: { kind: "sphere", size: [6.7, 8.6, 5.6] },
        color: DRUM_HOT,
        surface: "flat",
        shines: true,
        outline: false,
      },
      {
        name: "drum-hole-right",
        at: [0, 0, 3.6],
        shape: { kind: "sphere", size: [5.4, 6.8, 1.4] },
        color: HOLE,
        surface: "flat",
        outline: false,
        parts: [-0.9, 0.5, 2.2, 3.7].map((turn, index): Part => ({
          // Torn pieces of the skin around the hole.
          name: `drum-rag-${String(index)}-right`,
          at: [Math.cos(turn) * 4.6, Math.sin(turn) * 5.8, 0.8],
          turn: [0, 0, turn + Math.PI / 2],
          shape: { kind: "cone", radius: 1.9, length: 4.6 },
          color: GOLD,
          outline: false,
        })),
      },
    ],
  };
}

/** Her belly: broad, with gold rings. It swells when she breathes in. */
const BELLY: Part = {
  name: "belly",
  at: [0, 8, 6],
  parts: [
    ...skins(
      "belly-skin",
      {
        shape: { kind: "sphere", size: [15.5, 20, 9] },
        shapeAt: [0, 13, 0],
        color: GREEN,
        surface: "soft",
        shine: 0.18,
      },
      PALE,
    ),
    ...[5, 12, 19, 25].flatMap((y, index): Part[] => {
      const part = (y - 13) / 20;
      const round = Math.sqrt(1 - part * part);
      return skins(
        `ring-${String(index)}`,
        {
          at: [0, y, 0.5],
          shape: { kind: "sphere", size: [15.7 * round, 1.25, 9.2 * round] },
          color: GOLD,
          outline: false,
        },
        PALE_LIT,
      );
    }),
  ],
};

/** A stroke of the gold "W" on her back. */
function stroke(name: string, at: Vec3, turn: number, length: number): Part[] {
  return skins(
    name,
    {
      at,
      turn: [0, 0, turn],
      shape: { kind: "capsule", radius: 1, length },
      color: GOLD,
      outline: false,
    },
    PALE_LIT,
    "-right",
  );
}

const THORAX: Part = {
  name: "thorax",
  at: [0, -1, 8],
  parts: [
    ...skins(
      "thorax-skin",
      {
        shape: { kind: "sphere", size: [18.5, 14.5, 10] },
        color: GREEN,
        surface: "soft",
        shine: 0.18,
      },
      PALE,
    ),
    ...skins(
      "thorax-lit",
      {
        at: [-4, 1, 4.6],
        shape: { kind: "sphere", size: [10, 8, 5] },
        color: GREEN_LIT,
        outline: false,
      },
      PALE_LIT,
    ),
    ...stroke("w-out", [8, 1, 8.8], -0.42, 9).flatMap(pair),
    ...stroke("w-in", [3.2, 1.6, 9.8], 0.42, 7).flatMap(pair),
    {
      // Her collar of old gold fur.
      name: "collar",
      at: [0, -10.5, 2.6],
      shape: { kind: "sphere", size: [18, 4.4, 6] },
      color: GOLD,
      surface: "soft",
      shine: 0,
      outline: false,
    },
    ...[3, 8, 13].flatMap((x, index) =>
      pair({
        name: `fur-${String(index)}-right`,
        at: [x, -11.4 + index * 1.2, 4 - index * 0.8],
        shape: { kind: "sphere", size: [3.6, 4.6, 3.8] },
        color: index % 2 === 0 ? "#c9a558" : GOLD,
        surface: "soft",
        shine: 0,
        outline: false,
      }),
    ),
  ],
};

const HEAD: Part = {
  name: "head",
  at: [0, -17, 9],
  parts: [
    ...skins(
      "head-skin",
      {
        shape: { kind: "sphere", size: [16.5, 9.2, 8.4] },
        color: GREEN,
        surface: "soft",
        shine: 0,
      },
      PALE,
    ),
    // The striped plate of her face, over her mouth.
    ...skins(
      "plate",
      {
        at: [0, -5.6, 3.6],
        shape: { kind: "sphere", size: [6, 5.4, 5.6] },
        color: BLACK,
        surface: "soft",
        shine: 0.6,
        outline: false,
      },
      PALE_DARK,
    ),
    ...[0, 1, 2].map((index): Part => ({
      name: `stripe-${String(index)}`,
      at: [0, -3 - index * 2.5, 8.7 - index * 0.7],
      turn: [0, 0, Math.PI / 2],
      shape: { kind: "capsule", radius: 0.55, length: 6.2 - index },
      color: GOLD,
      outline: false,
    })),
    {
      name: "lips",
      at: [0, -11.4, 3.4],
      shape: { kind: "sphere", size: [4.6, 2.5, 2.4] },
      color: LIPS,
      surface: "soft",
      shine: 0.8,
      outline: false,
      parts: [
        {
          name: "maw",
          at: [0, -0.3, 1.6],
          shape: { kind: "sphere", size: [3.2, 1.5, 1.4] },
          color: MAW,
          surface: "flat",
          outline: false,
        },
      ],
    },
    // Her diadem: three red jewels.
    ...pair({
      name: "jewel-right",
      at: [2.7, 3.2, 7.9],
      shape: { kind: "sphere", size: [1.5, 1.5, 1.2] },
      color: JEWEL,
      shine: 1,
      outline: false,
    }),
    {
      name: "jewel-top",
      at: [0, 0.6, 8.6],
      shape: { kind: "sphere", size: [1.8, 1.8, 1.3] },
      color: JEWEL,
      shine: 1,
      outline: false,
    },
    ...pair({ ...bossEye([13.4, -2, 4.6], LID, EYES), color: EYE }),
    ...pair({
      name: "brow-right",
      at: [12.2, 3.4, 9.6],
      turn: [0, 0, -1.35],
      shape: { kind: "capsule", radius: 1.6, length: 9 },
      color: BROW,
      outline: false,
    }),
    {
      // Her beauty spot.
      name: "mole",
      at: [-7.4, -6.6, 5.8],
      shape: { kind: "sphere", size: [0.9, 0.9, 0.6] },
      color: MAW,
      surface: "flat",
      outline: false,
    },
    ...pair({
      name: "feeler-right",
      at: [7.6, -6.8, 5],
      turn: [0, 0, -2.5],
      shape: { kind: "capsule", radius: 0.45, length: 7 },
      shapeAt: [0, 4, 0],
      color: BROW,
      outline: false,
    }),
  ],
};

/** The old shell that she rips off: a half to each side. It shows only in her last moult. */
const HUSK: Part[] = pair({
  name: "husk-right",
  at: [0, 4, 9],
  shape: { kind: "half", size: [19, 34, 11] },
  color: "#6d5a34",
  surface: "soft",
  shine: 0.3,
});

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        ...pair(leg("front", [11, -9, 3], 2.15, -0.9, 12)),
        ...pair(leg("middle", [15, -1, 2], 1.35, 0.9, 14)),
        ...pair(leg("back", [13, 7, 1], 0.75, 0.75, 16)),
        wing("hind", "right", [12, 3, 12]),
        wing("hind", "left", [12, 3, 12]),
        BELLY,
        THORAX,
        wing("fore", "right", [12, -4, 15.5]),
        wing("fore", "left", [12, -4, 15.5]),
        ...pair(drum()),
        HEAD,
        ...HUSK,
      ],
    },
  ],
};

/** The parts with a dark and a pale skin: the names of the dark ones. */
const DARK_SKINS = partNames(root).filter((name) => /-dark(-|$)/.test(name));

const AT_REST: DivaLook = {
  right: 0,
  left: 0,
  rightBroken: false,
  leftBroken: false,
  pale: false,
  swell: 0,
};

/** Shows her dark or her pale skin. */
function skin(pale: boolean): Pose {
  const shown: Pose = {};
  for (const name of DARK_SKINS) {
    shown[name] = { grow: pale ? 0 : 1 };
    shown[name.replace("dark", "pale")] = { grow: pale ? 1 : 0 };
  }
  return shown;
}

/** One drum: it bulges and glows on a beat (`glow`), or it is broken. */
function drumPose(side: "right" | "left", glow: number, broken: boolean): Pose {
  return {
    [`drum-${side}`]: { grow: 1 + 0.32 * glow },
    [`drum-skin-${side}`]: { grow: broken ? 0 : 1 },
    [`drum-light-${side}`]: { grow: glow > 0.05 ? 0.55 + 0.45 * glow : 0 },
    [`drum-hole-${side}`]: { grow: broken ? 1 : 0 },
  };
}

/** Her wings: `open` 0 lie along her belly, 1 are spread to the sides. `lift` raises them. */
function wings(open: number, lift = 0, shake = 0): Pose {
  return addPoses(
    bothSides("forewing-right", { turn: [0, -lift, 1.12 - 1.2 * open + shake] }),
    bothSides("hindwing-right", { turn: [0, -lift * 0.7, 1.3 - 0.85 * open + shake] }),
  );
}

/** The face for a mood. `open` opens her mouth: 0 is shut, 1 is the high note. */
function divaFace(input: FigureInput, mood: Mood, open = 0): Pose {
  return addPoses(face(input, mood, EYES), {
    lips: { grow: [1 - 0.12 * open, 1 + 1.35 * open, 1], move: [0, -2.4 * open, 0] },
    maw: { grow: [1, Math.max(open, 0.001), 1] },
  });
}

/** She breathes, and her drums follow the song. All motions lie on top of it. */
function alive(input: FigureInput, look: DivaLook = input.diva ?? AT_REST): Pose {
  const breath = wave(input.time, 0.45);
  const beat = Math.max(look.right, look.left);
  const swell = 1 + 0.02 * breath + 0.3 * look.swell + 0.05 * beat;
  return addPoses(
    skin(look.pale),
    drumPose("right", look.right, look.rightBroken),
    drumPose("left", look.left, look.leftBroken),
    bothSides("husk-right", { grow: 0 }),
    {
      figure: { grow: DIVA.size },
      belly: { grow: [swell, 1 + (swell - 1) * 0.6, 1] },
      thorax: { grow: 1 + 0.012 * breath },
    },
    bothSides("feeler-right", { turn: [0, 0, 0.12 * wave(input.time, 0.9)] }),
  );
}

/** Her front legs as arms: `out` to the sides, `up` to the front. */
function arms(out: number, up = 0): Pose {
  return bothSides("leg-front-right", { turn: [0, 0, 0.7 * out - 0.5 * up] });
}

/** She sits on her blossom, vain: she looks over the field with heavy lids and fans her wings a little. */
function sit(input: FigureInput): Pose {
  const fan = Math.max(wave(input.time, 0.32), 0);
  return addPoses(alive(input), divaFace(input, restMood(input)), wings(0.05 + 0.1 * fan), {
    head: { turn: [0, 0, 0.09 * wave(input.time, 0.21)] },
  });
}

/** In the bud, her wings and her legs are not to be seen: they come out as she grows. 1 is all folded. */
function folded(part: number): Pose {
  const grow = Math.max(1 - part, 0.001);
  return addPoses(
    ...[
      "forewing-right",
      "hindwing-right",
      "leg-front-right",
      "leg-middle-right",
      "leg-back-right",
    ].map((name) => bothSides(name, { grow })),
  );
}

/** In the bud: she sleeps, small and folded. */
function bud(input: FigureInput): Pose {
  return addPoses(
    alive(input),
    divaFace(input, DAZED),
    wings(-0.12),
    bothSides("eye-right", { grow: [1, 0.1, 1] }),
    folded(1),
    { body: { grow: 0.5 } },
  );
}

/** She climbs out of the bud, unfolds her wings, opens her eyes, and bows to Seven with her arms spread. */
function unfold(input: FigureInput): Pose {
  // In a short entrance, the sim gives her opening.
  const part = input.open ?? Math.min(input.motionTime / DIVA.entrance.openSeconds, 1);
  const out = ease((part - 0.3) / 0.25);
  const spread = ease((part - 0.45) / 0.25);
  const bow = keys(
    [
      [0.7, 0],
      [0.82, 1],
      [0.92, 1],
      [1, 0],
    ],
    part,
  );
  return addPoses(
    alive(input),
    divaFace(input, mixMood(SURPRISED, PROUD, ease((part - 0.55) / 0.15))),
    wings(-0.12 + 1.02 * spread - 0.75 * bow, 0.15 * spread),
    arms(spread, 0),
    folded(1 - ease((part - 0.32) / 0.25)),
    bothSides("eye-right", { grow: [1, 0.1 + 0.9 * spread, 1] }),
    {
      body: { grow: 0.5 + 0.5 * out + 0.06 * Math.sin(out * Math.PI), move: [0, -4 * bow, 0] },
      head: { move: [0, -2.5 * bow, -4 * bow], grow: [1, 1 - 0.12 * bow, 1] },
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

/** Her cry: her wings and her arms go wide, and she shakes. */
function scream(input: FigureInput, seconds: number, look?: DivaLook): Pose {
  const up = pulse(input.motionTime, seconds);
  const shake = wave(input.time, 17) * up;
  return addPoses(
    alive(input, look),
    divaFace(input, mixMood(restMood(input), FURIOUS, up), up),
    wings(0.05 + 0.95 * up, 0.12 * up, 0.05 * shake),
    arms(up, 0.4 * up),
    { body: { grow: 1 + 0.09 * up, move: [0.8 * shake, 0, 0] } },
  );
}

/** Her last cry of rage: her old shell cracks and flies off in two halves. Under it, she is pale green. */
function moult(input: FigureInput): Pose {
  const t = input.motionTime - DIVA.moultSeconds;
  const look = { ...(input.diva ?? AT_REST), pale: t >= 0 };
  if (t < 0) {
    // She swells and trembles in the shell that is too small.
    const strain = ease(input.motionTime / DIVA.moultSeconds);
    return addPoses(scream(input, DIVA.rageSeconds, look), {
      body: { grow: [1 + 0.1 * strain, 1, 1], move: [1.4 * strain * wave(input.time, 21), 0, 0] },
    });
  }
  const fly = Math.min(t / 0.75, 1);
  return addPoses(
    scream(input, DIVA.rageSeconds, look),
    bothSides("husk-right", {
      grow: Math.max(1 - fly * fly, 0),
      move: [70 * fly, -12 * fly, 14 * fly],
      turn: [0, 1.4 * fly, -1.5 * fly],
    }),
  );
}

/** She sings: her head goes up on each beat, her mouth opens, one arm conducts. */
function sing(input: FigureInput): Pose {
  const { right, left } = input.diva ?? AT_REST;
  const beat = Math.max(right, left);
  const sway = wave(input.time, 0.55);
  return addPoses(
    alive(input),
    divaFace(input, mixMood(restMood(input), FURIOUS, 0.35 * beat), 0.25 + 0.6 * beat),
    wings(0.32 + 0.16 * beat, 0.08 * beat, 0.02 * wave(input.time, 22) * beat),
    arms(0.5 + 0.4 * sway, 0.5 * beat),
    {
      body: { grow: [1 + 0.035 * beat, 1 - 0.02 * beat, 1] },
      head: { turn: [0, 0, 0.1 * sway], move: [0, -1.4 * beat, 0] },
    },
  );
}

/** A false note: she stops with a jerk, looks offended, and coughs. */
function cough(input: FigureInput): Pose {
  const t = input.motionTime;
  const jerk = Math.exp(-t * 6);
  const beat = t % 0.55;
  const hack = t > 0.45 ? Math.exp(-beat * 9) : 0;
  return addPoses(
    alive(input),
    divaFace(input, mixMood(SURPRISED, DAZED, ease((t - 0.35) / 0.3)), 0.2 + 0.7 * hack),
    wings(0.05 + 0.4 * jerk, 0, 0.06 * hack),
    arms(-0.6, 0.6),
    {
      body: { move: [0, 3 * jerk - 3 * hack, 0], grow: [1 - 0.05 * hack, 1 + 0.05 * hack, 1] },
      head: { turn: [0, 0, 0.16 * wave(t, 0.9)], move: [0, -3 * hack, 0] },
    },
  );
}

/** She breathes in: her head goes back, her arms open, her belly swells. */
function breathe(input: FigureInput): Pose {
  const { swell } = input.diva ?? AT_REST;
  const full = input.diva === undefined ? ease(input.motionTime / 1.6) : swell;
  return addPoses(
    alive(input, { ...(input.diva ?? AT_REST), swell: full }),
    divaFace(input, mixMood(restMood(input), SURPRISED, 0.5), 0.3 + 0.2 * full),
    wings(0.1 + 0.4 * full, 0.2 * full, 0.03 * wave(input.time, 9) * full),
    arms(0.9 * full, 0),
    {
      body: { move: [0, 5 * full, 0], grow: 1 + 0.05 * full },
      head: { move: [0, 2.6 * full, 3 * full] },
    },
  );
}

/** The high note: her mouth is wide open, her wings are spread, and all of her trembles. */
function belt(input: FigureInput): Pose {
  const shake = wave(input.time, 24);
  const out = ease(input.motionTime / 0.12);
  return addPoses(
    alive(input),
    divaFace(input, FURIOUS, out),
    wings(1.05 * out, 0.1, 0.04 * shake),
    arms(1, 0.8),
    {
      body: { move: [0.5 * shake, -5 * out, 0], grow: [1, 1 + 0.06 * out, 1] },
      head: { move: [0, -2 * out, 2], grow: 1 + 0.05 * out },
    },
  );
}

/** The note broke: she chokes on it, with thick cheeks, and gasps for air. */
function choke(input: FigureInput): Pose {
  const t = input.motionTime;
  const gulp = Math.max(wave(t, 1.7), 0);
  return addPoses(
    cough(input),
    divaFace(input, mixMood(SURPRISED, DAZED, 0.35 + 0.3 * wave(t, 0.8)), 0.35 + 0.4 * gulp),
    {
      head: { grow: [1 + 0.12 * gulp, 1 + 0.05 * gulp, 1] },
      belly: { grow: [1 + 0.12 * (1 - gulp), 1, 1] },
    },
  );
}

/** Her loud and heavy flight: her wings buzz, her body hangs and rocks. */
function fly(input: FigureInput): Pose {
  const { time } = input;
  const buzz = wave(time, 13);
  return addPoses(
    alive(input),
    divaFace(input, restMood(input), 0.15),
    wings(1.05, 0.25 + 0.35 * buzz, 0.1 * wave(time, 13, 0.25)),
    arms(-0.4),
    { body: { turn: [0, 0.07 * wave(time, 1.6), 0.05 * wave(time, 1.1)] } },
  );
}

/** She lifts off: she crouches, then her wings spread and buzz. */
function lift(input: FigureInput): Pose {
  const t = input.motionTime;
  const crouch = Math.sin(Math.min(t / 0.24, 1) * Math.PI);
  return addPoses(fly(input), {
    body: { grow: [1 + 0.08 * crouch, 1 - 0.1 * crouch, 1], move: [0, 3 * crouch, 0] },
  });
}

/** She lands with her whole weight: she sinks into the blossom, then she folds her wings. */
function land(input: FigureInput): Pose {
  const t = input.motionTime;
  const bang = Math.exp(-t * 8);
  return addPoses(
    alive(input),
    divaFace(input, restMood(input)),
    wings(0.05 + 0.95 * (1 - ease(t / 0.4)), 0.1 * bang),
    arms(0.8 * bang),
    { body: { grow: [1 + 0.16 * bang, 1 - 0.14 * bang, 1] } },
  );
}

/** She calls her chorus: both arms go up and beat the time. */
function call(input: FigureInput): Pose {
  const beat = wave(input.motionTime, 2.6);
  return addPoses(
    alive(input),
    divaFace(input, mixMood(restMood(input), FURIOUS, 0.4), 0.5),
    wings(0.45),
    arms(0.6 + 0.5 * beat, 0.9),
    { head: { move: [0, -1.5 * Math.abs(beat), 0] } },
  );
}

/** She aims for a dive: she crouches, her wings tremble. */
function aim(input: FigureInput): Pose {
  const down = ease(input.motionTime / 0.3);
  return addPoses(
    alive(input),
    divaFace(input, FURIOUS, 0.4 * down),
    wings(0.6 * down, 0.3 * down, 0.05 * wave(input.time, 15)),
    arms(-0.5),
    {
      body: {
        grow: [1 + 0.07 * down, 1 - 0.09 * down, 1],
        move: [0.7 * wave(input.time, 19) * down, 0, 0],
      },
    },
  );
}

/** Her dive: long and narrow, her wings swept back. */
function dive(input: FigureInput): Pose {
  return addPoses(
    alive(input),
    divaFace(input, FURIOUS, 0.9),
    wings(0.42, 0.15, 0.06 * wave(input.time, 21)),
    arms(-0.8),
    { body: { grow: [0.93, 1.09, 1] } },
  );
}

/** Dizzy after her tour: she sways on her blossom with loose wings. */
function dizzy(input: FigureInput): Pose {
  const sway = wave(input.motionTime, 0.75);
  return addPoses(
    alive(input),
    divaFace(input, DAZED, 0.25),
    wings(0.45 + 0.1 * sway, 0, 0.05 * sway),
    arms(0.3 * sway),
    {
      body: { turn: [0, 0, 0.14 * sway], move: [2 * sway, 0, 0] },
      head: { turn: [0, 0, 0.22 * wave(input.motionTime, 0.75, 0.2)] },
    },
  );
}

function poseOf(input: FigureInput): Pose {
  switch (input.motion) {
    case "bud":
      return bud(input);
    case "unfold":
      return unfold(input);
    case "roar":
      return scream(input, DIVA.roarSeconds);
    case "rage":
      return scream(input, DIVA.rageSeconds);
    case "moult":
      return moult(input);
    case "aria":
      return sing(input);
    case "cough":
      return cough(input);
    case "breathe":
      return breathe(input);
    case "belt":
      return belt(input);
    case "choke":
      return choke(input);
    case "lift":
      return lift(input);
    case "fly":
      return fly(input);
    case "land":
      return land(input);
    case "call":
      return call(input);
    case "aim":
      return aim(input);
    case "dive":
      return dive(input);
    case "dizzy":
      return dizzy(input);
    default:
      return sit(input);
  }
}

function pose(input: FigureInput): FigurePose {
  if (input.motion === "death") {
    // Her last note: it breaks off two times.
    const note = wave(input.motionTime, 1.3) > -0.4 ? 1 : 0.25;
    return bossDeath(
      input,
      addPoses(
        alive(input),
        divaFace(input, mixMood(SURPRISED, ANGRY, 0.3), note),
        wings(0.9, 0, 0.08 * wave(input.time, 18)),
        arms(1, 0.7),
      ),
    );
  }
  return { parts: poseOf(input), flash: bossFlash(0, input) };
}

export const diva: Figure = {
  name: "diva",
  label: "Die Diva",
  spec: { root, shine: 0.4 },
  motions: [
    { name: "sit", label: "Sitzen", seconds: null },
    { name: "bud", label: "In der Knospe", seconds: null },
    { name: "unfold", label: "Aufblühen", seconds: DIVA.entrance.openSeconds },
    { name: "roar", label: "Schrei", seconds: DIVA.roarSeconds },
    { name: "rage", label: "Wutschrei", seconds: DIVA.rageSeconds },
    { name: "moult", label: "Häutung", seconds: DIVA.rageSeconds },
    { name: "aria", label: "Arie", seconds: null },
    { name: "cough", label: "Falscher Ton", seconds: DIVA.song.coughSeconds },
    { name: "breathe", label: "Einatmen", seconds: DIVA.phases[1].breathSeconds },
    { name: "belt", label: "Hoher Ton", seconds: null },
    { name: "choke", label: "Verschlucken", seconds: DIVA.note.chokeSeconds },
    { name: "lift", label: "Abheben", seconds: null },
    { name: "fly", label: "Fliegen", seconds: null },
    { name: "land", label: "Landen", seconds: DIVA.flight.landSeconds },
    { name: "call", label: "Chor rufen", seconds: null },
    { name: "aim", label: "Zielen", seconds: null },
    { name: "dive", label: "Sturzflug", seconds: null },
    { name: "dizzy", label: "Schwindelig", seconds: null },
    { name: "death", label: "Tod", seconds: BOSS_DEATH_MOTION_SECONDS },
  ],
  pose,
};
