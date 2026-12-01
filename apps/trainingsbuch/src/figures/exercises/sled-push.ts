// Sled push: the figure pushes a loaded sled on the spot, as on a treadmill. The body is one long line from
// the back foot to the head, the strides are long: the back leg pushes until it is nearly straight, the front knee comes
// far forward under the chest. The feet stay on the balls, the heels do not touch the ground. Two forms (photos of the
// user, 2026-12-01): high, the hands at the height of the shoulders with bent arms and the chest near the uprights; low
// (HYROX), the torso nearly level and straight arms down to the middle of the uprights.
// One function makes a pose from the part of the loop, as in `farmers-carry.ts`. The loop is two steps. The sled moves
// with the figure, the ground moves back under both.
import type { Exercise, View } from "../exercise.ts";
import { BODY, item, tiptoeFromToe, up, type Pose, type Step } from "../skeleton.ts";

const RAD = Math.PI / 180;
/** The number of poses in one loop. */
const POSES = 50;
/** The part of the loop in which one foot is on the ground. */
const STANCE = 0.65;
/** The speed of the belt, in units per second: 1.1 m/s, a heavy push. */
const BELT = 105;
/** The x of the hip. */
const X = 90;
/** The tip of the toe at the landing and at the toe-off, relative to `X`. */
const LAND = 30;
const TOE_OFF = -74;
/** The time of one loop (two steps), in seconds. A foot moves from `LAND` to `TOE_OFF` on the belt. */
const LOOP = (LAND - TOE_OFF) / (BELT * STANCE);
const THIGH = BODY.thigh;
const SHIN = BODY.shin;
/** Half the distance between the hands: the uprights are 24 in apart. */
const GRIP = 25;

type Knot = readonly [part: number, value: number];
type Spot = { x: number; y: number };

/**
 * A smooth curve through the knots that repeats after 1. It has no corner at a knot and no overshoot between
 * two knots (a monotone cubic curve). The parts of the knots must rise and be in the range 0 to 1.
 * A copy from `run.ts`.
 */
function periodic(knots: Knot[]): (part: number) => number {
  const count = knots.length;
  const knot = (k: number) => item(knots, ((k % count) + count) % count);
  const x = (k: number) => knot(k)[0] + Math.floor(k / count);
  const y = (k: number) => knot(k)[1];
  const slope = (k: number) => (y(k + 1) - y(k)) / (x(k + 1) - x(k));
  const tangent = (k: number) => {
    const before = slope(k - 1);
    const after = slope(k);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  return (part) => {
    const p = part - Math.floor(part);
    let k = -1;
    while (k + 1 < count && x(k + 1) <= p) k++;
    const width = x(k + 1) - x(k);
    const t = (p - x(k)) / width;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * y(k) +
      (t3 - 2 * t2 + t) * width * tangent(k) +
      (-2 * t3 + 3 * t2) * y(k + 1) +
      (t3 - t2) * width * tangent(k + 1)
    );
  };
}

const wrap = (part: number) => part - Math.floor(part);

/** The angle of the foot over the loop of one leg: on the ball of the foot, the heel rises in the push. */
const toesOf = periodic([
  [0, 118],
  [0.25, 110],
  [0.5, 128],
  [0.65, 150],
  [0.75, 142],
  [0.9, 120],
]);

/** The ankle of a foot on the belt. The tip of the toe moves back at the speed of the belt. */
const planted = (part: number): Spot => tiptoeFromToe(X + LAND - BELT * LOOP * part, toesOf(part));

/** The angles of a leg from the hip to an ankle: where the thigh points (0 down, positive forward) and the bend of the knee. */
function anglesTo(hip: Spot, ankle: Spot): { thigh: number; knee: number } {
  const dx = ankle.x - hip.x;
  const dy = ankle.y - hip.y;
  const half = Math.acos(Math.min(Math.hypot(dx, dy) / (THIGH + SHIN), 1)) / RAD;
  return { thigh: Math.atan2(dx, dy) / RAD + half, knee: 2 * half };
}

export type Form = {
  key: string;
  title: string;
  /** The height of the hip in the middle of its bob. */
  hipY: number;
  lean: number;
  head: number;
  /** The hands relative to the shoulder joint, in the side view. */
  hand: Spot;
  elbowsOut: number;
  box: View["box"];
};

/** A sled push in one form. The near leg lands at 0, the far leg at 0.5. `sled-push-low.ts` is the low form. */
export function sledPush(form: Form): Exercise {
  /** The hip. It is a little higher in the middle of each stance, when the leg pushes. */
  const hipOf = (part: number): Spot => ({
    x: X,
    y: form.hipY + 1.2 * Math.cos(4 * Math.PI * part),
  });

  // The swing curves start and end with the angles that the leg has on the belt: no jump at the toe-off and the landing.
  const EDGE = 1 / POSES;
  const stanceAngles = (part: number) => anglesTo(hipOf(part), planted(part));
  const edges = [0, EDGE, STANCE - EDGE, STANCE].map((part) => ({ part, ...stanceAngles(part) }));
  const edge = (field: "thigh" | "knee"): Knot[] => edges.map((e) => [e.part, e[field]]);
  const land = stanceAngles(0);
  const off = stanceAngles(STANCE);
  /** The thigh in the swing: it comes forward from far behind, and the knee drives up under the chest. */
  const thighOf = periodic([
    ...edge("thigh"),
    [0.74, (off.thigh + land.thigh) / 2 - 10],
    [0.84, land.thigh + 12],
    [0.93, land.thigh + 5],
  ]);
  /** The knee in the swing: it folds so that the foot clears the ground, then the shin opens to the landing. */
  const kneeOf = periodic([
    ...edge("knee"),
    [0.74, 112],
    [0.84, land.knee + 30],
    [0.93, land.knee + 10],
  ]);

  const ankleOf = (part: number, hip: Spot): Spot => {
    const p = wrap(part);
    if (p <= STANCE + 1e-9) return planted(p);
    const thigh = thighOf(p) * RAD;
    const shin = (thighOf(p) - kneeOf(p)) * RAD;
    return {
      x: hip.x + THIGH * Math.sin(thigh) + SHIN * Math.sin(shin),
      y: hip.y + THIGH * Math.cos(thigh) + SHIN * Math.cos(shin),
    };
  };

  const shoulder = {
    x: X + up(form.lean).x * BODY.torso,
    y: form.hipY + up(form.lean).y * BODY.torso,
  };
  const hands = { x: shoulder.x + form.hand.x, y: shoulder.y + form.hand.y };

  const pose = (part: number): Pose => {
    const hip = hipOf(part);
    return {
      hip,
      lean: form.lean,
      head: form.head,
      feet: [ankleOf(part, hip), ankleOf(part + 0.5, hip)],
      toes: [toesOf(part), toesOf(part + 0.5)],
      stance: 7,
      knees: 0.05,
      hands,
      grip: GRIP,
      elbowsOut: form.elbowsOut,
    };
  };

  const start = pose(0);
  const steps: Step[] = [];
  for (let i = 1; i <= POSES; i++) {
    steps.push({
      to: i === POSES ? start : pose(i / POSES),
      seconds: LOOP / POSES,
      ...(i === 1 ? { label: "Rechter Schritt" } : {}),
      ...(i === POSES / 2 + 1 ? { label: "Linker Schritt" } : {}),
      ease: "linear",
      legs: "line",
      arms: "line",
    });
  }
  return {
    key: form.key,
    title: form.title,
    equipment: { kind: "sled", x: hands.x, posts: "near" },
    belt: BELT * LOOP,
    views: [{ label: "Seite", yaw: 0, box: form.box }],
    start,
    steps,
  };
}

// The hands at the height of the shoulders, near the chest: the elbows are bent and point down and back.
export const SLED_PUSH: Exercise = sledPush({
  key: "sled-push",
  title: "Sled Push",
  hipY: 138,
  lean: 56,
  head: -32,
  hand: { x: 24, y: 6 },
  elbowsOut: 0.15,
  box: [0, 60, 262, 152],
});
