import { SEED_TRIGGERS } from "../content/weapons.ts";
import type { FigureInput, Part } from "./model.ts";
import { keys, type Pose } from "./pose.ts";

// The two triggers of the "Kernspucker" (the fork of chapter 8): the rapid fire and the drawn shot. Each one is a thing on the
// workbench (`workshop-items.ts`) and a small part on Seven, between his drum and his barrels (`seven.ts`). Brass and dark
// iron, as the other parts. The red-hot core tells how warm the gun is, the pale pearl tells that the big stone is ready.

const BRASS = "#d9a441";
const BRIGHT_BRASS = "#f0c050";
const DARK_BRASS = "#8a5a1c";
const IRON = "#4a4f5c";
const DARK_IRON = "#2f3340";
const HOT = "#ff7a1c";
const HOTTEST = "#ffd98a";
const PEARL = "#fff3d0";
const STONE = "#f3d39a";
const WOOD = "#6b3f1a";

/** The guard of a trigger on the bench: a ring of brass on a block of dark wood, and the curved iron trigger in it. */
function guard(lean: number): Part[] {
  return [
    {
      name: "grip",
      at: [0, 4.6, -1],
      turn: [0, 0, Math.PI / 2],
      shape: { kind: "capsule", radius: 4, length: 26 },
      color: WOOD,
      shine: 0.4,
      parts: [-7, 7].map((y): Part => ({
        name: `grip-band-${y < 0 ? "left" : "right"}`,
        at: [0, y, 0],
        turn: [Math.PI / 2, 0, 0],
        shape: { kind: "torus", radius: 4.1, tube: 1.1 },
        color: BRASS,
        shine: 0.9,
      })),
    },
    {
      name: "guard",
      at: [0, -6.4, 0],
      shape: { kind: "torus", radius: 8.4, tube: 1.5 },
      color: BRIGHT_BRASS,
      shine: 0.9,
    },
    {
      // The trigger hangs from the grip. Its two pieces make a hook for the finger.
      name: "hook",
      at: [0, 1, 1.4],
      turn: [0, 0, lean],
      shape: { kind: "capsule", radius: 1.7, length: 8 },
      shapeAt: [0, -3.4, 0],
      color: IRON,
      shine: 0.8,
      parts: [
        {
          name: "hook-tip",
          at: [0, -7, 0],
          turn: [0, 0, -0.75],
          shape: { kind: "capsule", radius: 1.6, length: 5.4 },
          shapeAt: [0, -1.8, 0],
          color: IRON,
          shine: 0.8,
        },
      ],
    },
  ];
}

/** A flat light with no shade. */
function light(name: string, at: [number, number, number], size: number, color: string): Part {
  return {
    name,
    at,
    shape: { kind: "sphere", size: [size, size, size] },
    color,
    surface: "flat",
    outline: false,
  };
}

/** The rapid fire on the bench: the trigger under a red-hot gun, and a row of stones that fly close behind each other. */
export const RAPID_ITEM: Part = {
  name: "body",
  parts: [
    ...guard(0.35),
    // The warm coil on the grip.
    ...[-3.2, 0, 3.2].map((x, index): Part => ({
      name: `coil-${String(index)}`,
      at: [x, 4.6, 0],
      turn: [0, Math.PI / 2, 0],
      shape: { kind: "torus", radius: 4.4, tube: 1.1 },
      color: index === 1 ? HOTTEST : HOT,
      surface: "flat",
      outline: false,
    })),
    ...[-11, -3.6, 3.8, 11.2].map((x, index): Part => ({
      name: `stone-${String(index)}`,
      at: [x, 13.6, 2],
      turn: [0, 0, -Math.PI / 2],
      shape: { kind: "sphere", size: [2.3, 3.1, 2.3] },
      color: STONE,
      shine: 0.6,
    })),
    ...[-11, -3.6, 3.8].map((x, index): Part => ({
      name: `tail-${String(index)}`,
      at: [x - 3.4, 13.6, 0],
      turn: [0, 0, Math.PI / 2],
      shape: { kind: "capsule", radius: 0.8, length: 4.4 },
      color: HOT,
      surface: "flat",
      outline: false,
    })),
  ],
};

/** The drawn shot on the bench: the trigger pulled far back by a strong spring, and one big stone that shines. */
export const DRAWN_ITEM: Part = {
  name: "body",
  parts: [
    ...guard(-0.55),
    // The spring that pulls the trigger back, inside the guard.
    ...[-6.4, -4.4, -2.4].map((x, index): Part => ({
      name: `spring-${String(index)}`,
      at: [x, -5.4, 1.4],
      turn: [0, Math.PI / 2, 0.25],
      shape: { kind: "torus", radius: 2.4, tube: 0.8 },
      color: DARK_BRASS,
      shine: 0.8,
    })),
    {
      name: "big-stone",
      at: [0, 14.4, 2],
      shape: { kind: "sphere", size: [6.6, 7.4, 6.6] },
      color: STONE,
      shine: 1,
    },
    // A star of light at its top left, as the glint at the muzzle in the game.
    light("glint", [-3.4, 18.6, 8.4], 1.7, "#ffffff"),
    ...[0, Math.PI / 2].map((lean): Part => ({
      name: `ray-${lean === 0 ? "up" : "across"}`,
      at: [-3.4, 18.6, 8.2],
      turn: [0, 0, lean],
      shape: { kind: "capsule", radius: 0.55, length: 9 },
      color: PEARL,
      surface: "flat",
      outline: false,
    })),
  ],
};

/** The parts of the triggers on Seven. */
export const TRIGGER_PART_NAMES = { rapid: "trigger-rapid", drawn: "trigger-drawn" } as const;

/** The teeth of the wheel of the rapid fire. */
const TEETH = 6;

/** The rapid fire on Seven: a small wheel with teeth that turns while he fires. Its core gets red-hot. */
const SEVEN_RAPID: Part = {
  name: TRIGGER_PART_NAMES.rapid,
  parts: [
    {
      name: "trigger-wheel",
      parts: [
        ...Array.from({ length: TEETH }, (_, index): Part => {
          const angle = (index / TEETH) * 2 * Math.PI;
          return {
            name: `trigger-tooth-${String(index)}`,
            at: [Math.sin(angle) * 5.4, Math.cos(angle) * 5.4, 0],
            shape: { kind: "sphere", size: [1.7, 1.7, 1.5] },
            color: BRIGHT_BRASS,
            shine: 0.8,
          };
        }),
        {
          name: "trigger-rim",
          shape: { kind: "torus", radius: 4.4, tube: 1.5 },
          color: BRASS,
          shine: 0.9,
        },
        {
          // A spoke, so that the eye sees the turn.
          name: "trigger-spoke",
          turn: [0, 0, Math.PI / 2],
          shape: { kind: "capsule", radius: 0.9, length: 7 },
          color: DARK_BRASS,
          outline: false,
        },
      ],
    },
    {
      name: "trigger-core",
      at: [0, 0, 1],
      shape: { kind: "sphere", size: [2.4, 2.4, 1.6] },
      color: DARK_IRON,
      outline: false,
    },
    light("trigger-heat", [0, 0, 2], 3, HOT),
    light("trigger-hottest", [0, 0, 3.4], 1.8, HOTTEST),
  ],
};

/** The drawn shot on Seven: a hammer on two rails. It goes back to the drum while it draws, and a pearl shines when it is ready. */
const SEVEN_DRAWN: Part = {
  name: TRIGGER_PART_NAMES.drawn,
  parts: [
    ...[-1, 1].map((side): Part => ({
      name: `trigger-rail-${side < 0 ? "left" : "right"}`,
      at: [3.6 * side, 0, 0],
      shape: { kind: "capsule", radius: 1.1, length: 11 },
      color: DARK_BRASS,
      shine: 0.7,
    })),
    {
      name: "trigger-hammer",
      at: [0, 0, 1.4],
      parts: [
        {
          name: "trigger-hammer-bar",
          turn: [0, 0, Math.PI / 2],
          shape: { kind: "capsule", radius: 2, length: 11 },
          color: BRIGHT_BRASS,
          shine: 0.9,
        },
        {
          name: "trigger-hammer-head",
          at: [0, 0, 1],
          shape: { kind: "sphere", size: [2.9, 2.9, 2.2] },
          color: IRON,
          shine: 0.8,
        },
        light("trigger-ready", [0, 0, 3], 2.4, PEARL),
      ],
    },
  ],
};

/** The triggers of Seven, in one joint. It lies on his shield, between the drum and the barrels. `at` is its place. */
export function triggerPart(at: [number, number, number]): Part {
  return { name: "trigger", at, parts: [SEVEN_RAPID, SEVEN_DRAWN] };
}

/** How far the hammer of the drawn shot goes to the front (at rest) and to the back (ready). */
const HAMMER_WAY = 3.4;

/** Seven shows the trigger that he has: the wheel turns and gets hot, the hammer goes back. */
export function triggerPose({
  trigger = "plain",
  triggerPull = 0,
  triggerTurn = 0,
}: Pick<FigureInput, "trigger" | "triggerPull" | "triggerTurn">): Pose {
  const pose: Pose = {};
  for (const way of SEED_TRIGGERS) {
    if (way !== "plain" && way !== trigger) pose[TRIGGER_PART_NAMES[way]] = { grow: 0 };
  }
  if (trigger === "rapid") {
    pose["trigger-wheel"] = { turn: [0, 0, -triggerTurn] };
    pose["trigger-heat"] = { grow: triggerPull };
    pose["trigger-hottest"] = {
      grow: keys(
        [
          [0.5, 0],
          [1, 1],
        ],
        triggerPull,
      ),
    };
  }
  if (trigger === "drawn") {
    pose["trigger-hammer"] = { move: [0, HAMMER_WAY * (1 - 2 * triggerPull), 0] };
    pose["trigger-ready"] = { grow: triggerPull >= 1 ? 1 : 0 };
  }
  return pose;
}
