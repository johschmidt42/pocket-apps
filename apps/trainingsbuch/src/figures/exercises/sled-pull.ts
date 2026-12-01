// Arm-over-arm sled pull (Fournier): the figure stays on its spot and pulls a sled to itself with a rope, one
// hand over the other. As in the photo of the user (HYROX, 2026-12-01): a deep squat with the feet flat, the thighs
// level and the torso nearly upright. The whole body works: the torso leans forward at each grab and back in the pull,
// and the legs push: the hips go back and up in the pull and sink again at the grab.
// A hand pulls the rope back to the chest while the other reaches forward, and the rope never stops: the hands pull
// together for a moment.
// The rope is under tension (a loaded sled): it goes nearly straight from the sled to the front hand. A hand that
// reaches forward grabs exactly this rope, with a straight arm (the user saw hands that grabbed the air, 2026-12-01).
// So each of the four pulls of a loop has its own grab: the rope is flat while the sled is far, and steeper when it is
// near. Behind the chest, the rope falls to a pile in front of the feet.
// The sled comes nearer at the speed of the rope: in one loop, from outside the picture to near the figure. Then it
// fades out, and the rope to the next sled, far away, fades in.
import { sledHitch, type Exercise, type View } from "../exercise.ts";
import { BODY, GROUND, item, up, type Pose, type Step } from "../skeleton.ts";

/** The time of one cycle (two pulls), in seconds. One loop has two cycles. */
const CYCLE = 1.5;
const CYCLES = 2;
/** The number of poses in one cycle. */
const POSES = 60;
/** The part of a cycle in which one hand pulls. More than half: both hands pull for a moment, twice. */
const PULL_PART = 0.6;
/** The ankles: the feet are flat. */
const FEET = { x: 80, y: GROUND - 6 };
/** The knee is over the toes, the thigh is level: the hip is one thigh behind the knee, at its height. */
const SHIN_ANGLE = 25;
const knee = {
  x: FEET.x + Math.sin((SHIN_ANGLE * Math.PI) / 180) * BODY.shin,
  y: FEET.y - Math.cos((SHIN_ANGLE * Math.PI) / 180) * BODY.shin,
};
const HIP = { x: knee.x - BODY.thigh + 0.5, y: knee.y };
/**
 * The whole body works: at each grab the torso leans forward and reaches far (`LEAN + ROCK`), in the pull it leans
 * back and the hips sink back (`LEAN - ROCK`), so the weight of the body pulls too. One rock per pull, two per cycle.
 */
const LEAN = 14;
const ROCK = 11;
/**
 * The legs work too: in each pull they push against the floor, the knees open a little, and the hips go back and up
 * (`SIT_BACK`, `RISE`). At the grab, the knees bend again, and the hips sink back into the deep squat.
 */
const SIT_BACK = 6;
const RISE = 8;
/** The hands are near the middle: the rope is between them. */
const GRIP = 4;
/** How high the returning hand goes above the rope in the middle of its way. */
const LIFT = 12;

/** How far the body is in its rock: 1 at the grab (forward), 0 in the middle of the pull (back). */
const rockOf = (cycle: number) => (1 + Math.cos(4 * Math.PI * cycle)) / 2;
const hipAt = (rock: number) => ({
  x: HIP.x - SIT_BACK * (1 - rock),
  y: HIP.y - RISE * (1 - rock),
});
const leanAt = (rock: number) => LEAN - ROCK + 2 * ROCK * rock;
const shoulderAt = (rock: number) => {
  const hip = hipAt(rock);
  return { x: hip.x + up(leanAt(rock)).x * BODY.torso, y: hip.y + up(leanAt(rock)).y * BODY.torso };
};
/** The shoulder in the middle of the rock: the rope ends in front of the chest here. */
const shoulder = shoulderAt(0.5);
/** The shoulder at the grab: the arm reaches the rope from here. */
const forward = shoulderAt(1);
/** The end of a pull: the hand in front of the chest, the elbow behind the body. The rope goes from here to the floor. */
const TOP = { x: shoulder.x + 14, y: shoulder.y + 6 };
/** The arm in the side view, 1 shorter than its reach: the hand is out to the side of the shoulder by `13 - GRIP`. */
const ARM = Math.sqrt(61 ** 2 - (BODY.shoulderHalf - GRIP) ** 2);
/** The time of one loop, and the number of pulls in it. Pull `k` grabs at the part `k / PULLS` of the loop. */
const LOOP = CYCLE * CYCLES;
const PULLS = 2 * CYCLES;
/** How long one hand holds the rope, as a part of the loop. */
const HOLD = (PULL_PART * CYCLE) / LOOP;
/** The near end of the sled at the end of the loop. */
const SLED_X = FEET.x + 112;

const wrap = (part: number) => part - Math.floor(part);
type Spot = { x: number; y: number };

/**
 * The grabs of the four pulls and the way the sled goes in one loop. Each grab is on the rope from the hitch to the
 * other hand at that moment, and the way of the sled is the way of the rope. Each depends on the one before, around
 * the loop, so a few rounds find them.
 */
const { grabs, travel } = (() => {
  let travel = 160;
  let grabs: Spot[] = Array.from({ length: PULLS }, () => ({ x: TOP.x + 50, y: TOP.y + 10 }));
  for (let round = 0; round < 40; round++) {
    const next: Spot[] = [];
    for (let k = 0; k < PULLS; k++) {
      const before = next[k - 1] ?? item(grabs, PULLS - 1);
      // The other hand has pulled for a quarter of the loop on its way from its grab to `TOP`.
      const done = 1 / PULLS / HOLD;
      const other = {
        x: before.x + (TOP.x - before.x) * done,
        y: before.y + (TOP.y - before.y) * done,
      };
      const hitch = sledHitch(SLED_X + travel * (1 - k / PULLS));
      const length = Math.hypot(hitch.x - other.x, hitch.y - other.y);
      const d = { x: (hitch.x - other.x) / length, y: (hitch.y - other.y) / length };
      // On this line, as far from the shoulder (torso forward) as the straight arm.
      const px = other.x - forward.x;
      const py = other.y - forward.y;
      const b = px * d.x + py * d.y;
      const t = -b + Math.sqrt(Math.max(0, b * b - (px * px + py * py - ARM * ARM)));
      next.push({ x: other.x + d.x * t, y: other.y + d.y * t });
    }
    grabs = next;
    // The rope moves with the front hand: on average one pull in each quarter of the loop.
    const mean =
      grabs.reduce((sum, grab) => sum + Math.hypot(TOP.x - grab.x, TOP.y - grab.y), 0) / PULLS;
    travel = (mean / HOLD) * 1;
  }
  return { grabs, travel };
})();

/** The pull of a hand that grabbed last before this part of the loop, and how long ago. */
function lastPull(hand: 0 | 1, part: number) {
  const mine = Array.from({ length: PULLS }, (_, k) => k).filter((k) => k % 2 === hand);
  return mine
    .map((k) => ({ k, since: wrap(part - k / PULLS) }))
    .reduce((a, b) => (b.since < a.since ? b : a));
}

/** One hand at a part of the loop: on the rope from its grab to `TOP`, then back to its next grab above the rope. */
function handOf(hand: 0 | 1, part: number): Spot {
  const { k, since } = lastPull(hand, part);
  const grab = item(grabs, k);
  if (since <= HOLD) {
    const done = since / HOLD;
    return { x: grab.x + (TOP.x - grab.x) * done, y: grab.y + (TOP.y - grab.y) * done };
  }
  // The way back: a smooth curve that leaves the rope and meets it again at the speed and in the direction of a pull.
  const nextGrab = item(grabs, (k + 2) % PULLS);
  const back = 2 / PULLS - HOLD;
  const s = (since - HOLD) / back;
  const seconds = back * LOOP;
  const velocity = (from: Spot) => ({
    x: (TOP.x - from.x) / (HOLD * LOOP),
    y: (TOP.y - from.y) / (HOLD * LOOP),
  });
  const v0 = velocity(grab);
  const v1 = velocity(nextGrab);
  const h00 = 2 * s ** 3 - 3 * s ** 2 + 1;
  const h10 = s ** 3 - 2 * s ** 2 + s;
  const h01 = -2 * s ** 3 + 3 * s ** 2;
  const h11 = s ** 3 - s ** 2;
  // Up and forward, away from the rope.
  const chord = Math.hypot(nextGrab.x - TOP.x, nextGrab.y - TOP.y);
  const across = { x: (nextGrab.y - TOP.y) / chord, y: -(nextGrab.x - TOP.x) / chord };
  const lift = LIFT * Math.sin(Math.PI * s);
  return {
    x: h00 * TOP.x + h01 * nextGrab.x + seconds * (h10 * v0.x + h11 * v1.x) + lift * across.x,
    y: h00 * TOP.y + h01 * nextGrab.y + seconds * (h10 * v0.y + h11 * v1.y) + lift * across.y,
  };
}

/** The pose at one part of the loop. In each cycle, the near hand grabs at 0, the far hand at 0.5. */
function pose(part: number): Pose {
  const cycle = part * CYCLES;
  const rock = rockOf(cycle);
  return {
    hip: hipAt(rock),
    lean: leanAt(rock),
    head: -6,
    feet: FEET,
    stance: 12,
    knees: 0.35,
    hands: [handOf(0, part), handOf(1, part)],
    grip: GRIP,
    elbowsOut: 0.35,
  };
}

const SIDE: View = { label: "Seite", yaw: 0, box: [26, 64, 254, 148] };

const start = pose(0);
const steps: Step[] = [];
const count = POSES * CYCLES;
for (let i = 1; i <= count; i++) {
  const label =
    i % POSES === 1 ? "Rechts zieht" : i % POSES === POSES / 2 + 1 ? "Links zieht" : undefined;
  steps.push({
    to: i === count ? start : pose(i / count),
    seconds: CYCLE / POSES,
    ...(label === undefined ? {} : { label }),
    ease: "linear",
    arms: "line",
  });
}

export const SLED_PULL: Exercise = {
  key: "sled-pull",
  title: "Sled Pull",
  equipment: {
    kind: "sled",
    x: SLED_X,
    posts: "far",
    rope: {
      pull: travel,
      pile: FEET.x + 30,
      top: TOP,
      holds: Array.from({ length: PULLS }, (_, k) => ({
        hand: k % 2 === 0 ? 0 : 1,
        from: k / PULLS,
        to: wrap(k / PULLS + HOLD),
      })),
    },
  },
  views: [SIDE],
  start,
  steps,
};
