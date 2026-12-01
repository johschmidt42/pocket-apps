// Burpee to Target: a burpee, then a jump that touches a target with both hands. The target is 15 cm
// (6 in) above the reach of the figure that stands with its arms up (Hammy). The figure jumps exactly so high that
// the hands touch the lower edge of the target at the top of the jump.
import { TARGET, type Exercise } from "../exercise.ts";
import { handAt } from "../poses.ts";
import { BODY, GRAVITY, type Pose } from "../skeleton.ts";
import { ABSORB, LAND, RISE, STAND, TAKEOFF, TO_THE_FLOOR } from "./burpee.ts";

/** 96 units are 1 m: 15 cm. */
const ABOVE_REACH = 14.4;
/** The hands at the top: a little in front of the shoulders, nearly as wide as the shoulders. */
const FORWARD = 2;
const GRIP = 8;
/** How high a straight arm reaches above its shoulder with this grip. 0.2 less: the arm is just straight. */
const REACH = Math.sqrt(62 ** 2 - FORWARD ** 2 - (BODY.shoulderHalf - GRIP) ** 2) - 0.2;

/** The shoulders of the figure that stands. */
const STAND_SHOULDER_Y = STAND.hip.y - BODY.torso;
/** The lower edge of the target: 15 cm above the top of the hands of the figure that stands with its arms up. */
const TARGET_Y = STAND_SHOULDER_Y - REACH - TARGET.hand - ABOVE_REACH;

// The top of the jump. The hip is straight above the takeoff, the arms are straight, and the hands touch the target.
const apexHip = { x: TAKEOFF.hip.x, y: TARGET_Y + TARGET.hand + REACH + BODY.torso };
const TARGET_X = apexHip.x + FORWARD;
const TOUCH: Pose = {
  hip: apexHip,
  lean: 0,
  feet: { x: apexHip.x, y: apexHip.y + BODY.thigh + BODY.shin },
  toes: 150,
  stance: BODY.hipHalf,
  knees: 0.1,
  grip: GRIP,
  hands: handAt(apexHip, 0, FORWARD, -REACH),
};

/** The time in the air. The hip rises from the takeoff to the top: GRAVITY * AIR² / 8. */
const AIR = Math.sqrt((8 * (TAKEOFF.hip.y - apexHip.y)) / GRAVITY);

export const BURPEE_TO_TARGET: Exercise = {
  key: "burpee-to-target",
  title: "Burpee to Target",
  equipment: { kind: "target", x: TARGET_X, y: TARGET_Y },
  // The figure lies level (the head reaches x = 228). The target plate goes up to y = -41, and its strap to the top.
  views: [{ label: "Seite", yaw: 0, box: [40, -50, 204, 262] }],
  start: STAND,
  steps: [
    ...TO_THE_FLOOR,
    // A lower jump than in the burpee: the legs push slower, and the hip leaves the ground at the speed of the flight.
    { to: RISE, seconds: 0.46, label: "Sprung", ease: "in", anchor: "feet" },
    { to: TAKEOFF, seconds: 0.13, ease: "linear", anchor: "feet" },
    {
      to: TOUCH,
      seconds: AIR / 2,
      label: "Ziel berühren",
      ease: "linear",
      flight: true,
      legs: "carry",
    },
    { to: LAND, seconds: AIR / 2, ease: "linear", flight: true, legs: "carry" },
    { to: ABSORB, seconds: 0.3, label: "Landung", ease: "out" },
    { to: STAND, seconds: 0.36, label: "Stehen", ease: "soft", anchor: "feet" },
  ],
};
