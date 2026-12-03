// Sandbag over the shoulder (Alec: "over-the-shoulder sandbag cleans", Triple Deuce: "sandbag
// ground-to-over-the-shoulders"). The technique (Onnit, Rob Kearney, Fitwill; looked up 2026-12-03):
// - The bag lies along the way, between the feet, under the hips. The stance is wide, so the bag fits between the feet.
// - The figure stands over the bag, hips back and down, a flat back, and grabs under the middle of the bag with
//   straight arms.
// - It lifts the bag into the lap (a front squat), and squeezes it against the chest.
// - The hips drive forward hard, up onto the toes. The bag goes up along the front of the body, and "up and back":
//   the arms push it over the near shoulder. It passes the head on the near side and lands a step behind the figure.
// - The figure turns around and steps forward to the bag: the next repetition goes over the other shoulder.
// The steps are one repetition: walk to the bag, lift, throw, turn. The second one is mirrored (`turnAxis`).
import { SANDBAG, type Exercise, type View } from "../exercise.ts";
import { handAt, shoulderOf } from "../poses.ts";
import { BODY, GRAVITY, GROUND, tiptoe, type Pose } from "../skeleton.ts";

/** The ankles at the lift. */
const FX = 110;
/** The way to the bag: the figure starts this far behind it. */
const WALK = 60;
const SX = FX - WALK;
const WIDE = 20;
/** The center of the bag on the floor: between the feet, a little in front of the ankles. */
const BAG_Y = GROUND - 4.5 - SANDBAG.above;
const AT_FEET = { x: FX + 4, y: BAG_Y };
/** Where the bag lands: the mirror of `AT_FEET` about the axis, so the next repetition finds it between the feet. */
const AXIS = (SX + FX) / 2;
const BEHIND = { x: 2 * AXIS - AT_FEET.x, y: BAG_Y };
/** The hands hold the bag from below at its middle: its center is `SANDBAG.above` above the hands. */
const handsFor = (bag: { x: number; y: number }) => ({ x: bag.x, y: bag.y + SANDBAG.above });

/** The height of the hip that stands with nearly straight legs: a wide stance makes it a little lower. */
const standY = (stance: number) => GROUND - 6 - Math.sqrt(79.5 ** 2 - (stance - BODY.hipHalf) ** 2);
const stand = (x: number, stance: number): Pose => {
  const hip = { x, y: standY(stance) };
  return {
    hip,
    lean: 0,
    head: -2,
    feet: { x, y: GROUND - 6 },
    stance,
    grip: 19,
    hands: handAt(hip, 0, 3, 62),
    elbowsOut: 0,
  };
};
const START = stand(SX, 11);
// Two steps to the bag: the near foot first, then the far foot. The feet go wide, beside the bag.
const midHip = { x: (SX + FX) / 2, y: standY(15) + 4 };
const STEP_NEAR: Pose = {
  ...START,
  hip: midHip,
  feet: [{ x: FX, y: GROUND - 6 }, tiptoe(SX, 118)],
  toes: [90, 118],
  stance: 15,
};
const STEP_NEAR_UP: Pose = {
  ...STEP_NEAR,
  hip: { x: midHip.x - 8, y: standY(13) },
  feet: [
    { x: (SX + FX) / 2, y: GROUND - 20 },
    { x: SX, y: GROUND - 6 },
  ],
  toes: [100, 95],
  stance: 13,
};
const STEP_FAR_UP: Pose = {
  ...STEP_NEAR,
  hip: { x: FX - 6, y: standY(18) + 2 },
  feet: [
    { x: FX, y: GROUND - 6 },
    { x: (SX + FX) / 2 + 6, y: GROUND - 20 },
  ],
  toes: [90, 100],
  stance: 18,
};
const OVER = stand(FX, WIDE);

// Over the bag: the hips back and down, the back flat, the straight arms reach under the middle of the bag.
const GRAB: Pose = {
  hip: { x: FX - 35, y: 161 },
  lean: 64,
  head: -26,
  feet: { x: FX, y: GROUND - 6 },
  stance: WIDE,
  knees: 0.5,
  grip: 9,
  hands: handsFor(AT_FEET),
  elbowsOut: 0.1,
};
// The bag comes off the floor with straight arms, up the shins.
const PULL: Pose = {
  ...GRAB,
  hip: { x: FX - 34, y: 146 },
  lean: 50,
  head: -18,
  hands: handsFor({ x: FX + 8, y: 160 }),
};
// The lap: a front squat. The bag lies on the thighs, and the arms squeeze it against the chest.
const LAP_HIP = { x: FX - 24, y: 160 };
const LAP_LEAN = 24;
const LAP_BAG = { x: shoulderOf(LAP_HIP, LAP_LEAN).x + 32, y: 140 };
const LAP: Pose = {
  ...GRAB,
  hip: LAP_HIP,
  lean: LAP_LEAN,
  head: -10,
  knees: 0.6,
  hands: handsFor(LAP_BAG),
  elbowsOut: 0.5,
};
// The hips drive forward: up on the toes, the torso a little back. The bag is high on the chest.
const TOES = 122;
const ON_TOES = tiptoe(FX + 1, TOES);
const EXTEND_HIP = { x: FX + 3, y: ON_TOES.y - 79.6 };
const EXTEND_LEAN = -8;
const EXTEND_SHOULDER = shoulderOf(EXTEND_HIP, EXTEND_LEAN);
const EXTEND: Pose = {
  ...GRAB,
  hip: EXTEND_HIP,
  lean: EXTEND_LEAN,
  head: 4,
  feet: ON_TOES,
  toes: TOES,
  knees: 0.05,
  hands: handsFor({ x: EXTEND_SHOULDER.x + 24, y: EXTEND_SHOULDER.y + 4 }),
  elbowsOut: 0.6,
};
// The arms push the bag up and back: it leaves the hands just in front of the near shoulder, and flies over it.
const RELEASE_BAG = { x: EXTEND_SHOULDER.x + 6, y: EXTEND_SHOULDER.y - 14 };
const RELEASE: Pose = {
  ...EXTEND,
  lean: -12,
  head: 6,
  hands: handsFor(RELEASE_BAG),
  elbowsOut: 0.4,
};
// The arms follow the bag up and back for a moment: the hands go past the near shoulder. Still on the toes.
const FOLLOW: Pose = {
  ...RELEASE,
  lean: -10,
  head: 2,
  hands: { x: EXTEND_SHOULDER.x + 4, y: EXTEND_SHOULDER.y - 30 },
  grip: 14,
  elbowsOut: 0.6,
};
// Down from the toes: the feet flat, the arms come down.
const LANDED_HIP = { x: FX, y: standY(WIDE) + 4 };
const LANDED: Pose = {
  ...stand(FX, WIDE),
  hip: LANDED_HIP,
  lean: 2,
  hands: handAt(LANDED_HIP, 2, 10, 44),
  elbowsOut: 0.2,
};
const END = stand(FX, 11);

/** The bag rises this much above the release. It passes the head on the near side (`side` in `DROP`). */
const RISE = 14;
/** The time in the air: up by `RISE`, then down to the floor. */
const AIR = (() => {
  const v = Math.sqrt(2 * GRAVITY * RISE);
  return (v + Math.sqrt(v * v + 2 * GRAVITY * (BEHIND.y - RELEASE_BAG.y))) / GRAVITY;
})();
/** The bag flies over the near shoulder and down behind the figure. */
const DROP = { from: RELEASE_BAG, to: BEHIND, side: 24, spin: 180 };

const SIDE: View = { label: "Seite", yaw: 0, box: [SX - 50, 10, FX - SX + 110, 202] };

export const SANDBAG_OVER_SHOULDER: Exercise = {
  key: "sandbag-over-shoulder",
  title: "Sandbag over Shoulder",
  equipment: { kind: "sandbag", along: true },
  views: [SIDE],
  start: START,
  steps: [
    { to: START, seconds: 0.15, label: "Zum Sandsack", rest: AT_FEET },
    {
      to: STEP_NEAR,
      via: [STEP_NEAR_UP],
      seconds: 0.42,
      ease: "inOut",
      legs: "line",
      rest: AT_FEET,
    },
    { to: OVER, via: [STEP_FAR_UP], seconds: 0.42, ease: "inOut", legs: "line", rest: AT_FEET },
    { to: GRAB, seconds: 0.7, label: "Greifen", ease: "inOut", anchor: "feet", rest: AT_FEET },
    { to: GRAB, seconds: 0.12, rest: AT_FEET },
    { to: PULL, seconds: 0.3, label: "In den Schoß", ease: "in", anchor: "feet" },
    { to: LAP, seconds: 0.35, ease: "out", anchor: "feet" },
    { to: LAP, seconds: 0.12 },
    { to: EXTEND, seconds: 0.3, label: "Hüfte strecken", ease: "in", anchor: "feet" },
    { to: RELEASE, seconds: 0.1, ease: "linear", anchor: "feet" },
    {
      to: FOLLOW,
      seconds: 0.14,
      label: "Über die Schulter",
      ease: "out",
      anchor: "feet",
      drop: DROP,
    },
    { to: LANDED, seconds: 0.5, ease: "inOut", anchor: "feet", arms: "fk", drop: DROP },
    { to: END, seconds: AIR - 0.64, ease: "soft", anchor: "feet", drop: DROP },
    { to: END, seconds: 0.2, rest: BEHIND },
    {
      to: START,
      seconds: 0.6,
      label: "Umdrehen",
      ease: "linear",
      turn: true,
      legs: "carry",
      arms: "carry",
      rest: BEHIND,
    },
  ],
  turnAxis: AXIS,
};
