import type { ReactNode } from "react";
import type { FlatPoint, Part } from "./draw-order.ts";
import {
  BACKPACK,
  CARRY_BAR,
  DIP_BARS,
  dumbbellHand,
  floorDumbbellZ,
  ringsHeld,
  ROWER_RAIL,
  SANDBAG,
  SLED,
  sledAt,
  sledHitch,
  sledOpacity,
  sledRopeHands,
  TARGET,
  type Equipment,
} from "./exercise.ts";
import {
  BENCH,
  BIKE,
  GHD,
  pedalOf,
  ringAnchor,
  RINGS,
  ROWER,
  SKIERG,
  strapOf,
} from "./machines.ts";
import {
  BALL,
  ballCenter,
  BELL,
  bellCenter,
  GROUND,
  heldBell,
  item,
  SIDES,
  up,
  vec,
  type Joints,
  type Vec,
} from "./skeleton.ts";

const PLATE = 17;
/** A plate of 20 kg that the hands hold at its edge. */
const HELD_PLATE = 20;
/** The depths of equipment that is behind the whole figure or in front of it. */
const BEHIND = -1e6;
const IN_FRONT = 1e6;
export const BACK = "var(--card)";
export const FAR = "color-mix(in oklab, var(--foreground) 38%, var(--card))";
const COLOR = "var(--chart-1)";

/** What the equipment needs to know about the moment and the camera. */
export type Scene = {
  joints: Joints;
  flat: (v: Vec) => FlatPoint;
  /** The same for a load on the floor: it keeps its place while the figure turns. */
  floor: (v: Vec) => FlatPoint;
  fromSide: boolean;
  /** How far the loop is, from 0 to 1. */
  progress: number;
  /** The center of a thrown ball or load while it is in the air, or of a load on the floor. */
  thrown: Vec | undefined;
  /** True: the load (`thrown`) lies on the floor. */
  resting: boolean;
  /** How far a dropped load has turned in the air, in degrees. */
  spin: number;
};

type Parts = Part<ReactNode>[];

const part = (depth: number, node: ReactNode): Part<ReactNode> => ({ depth, node });

/** A straight piece of equipment. */
function bar(
  key: string,
  depth: number,
  a: FlatPoint,
  b: FlatPoint,
  width: number,
  cap: "butt" | "round" = "round",
): Part<ReactNode> {
  return part(
    depth,
    <line
      key={key}
      x1={a.x}
      y1={a.y}
      x2={b.x}
      y2={b.y}
      stroke={COLOR}
      strokeWidth={width}
      strokeLinecap={cap}
    />,
  );
}

function disc(key: string, depth: number, center: FlatPoint, radius: number): Part<ReactNode> {
  return part(
    depth,
    <circle key={key} cx={center.x} cy={center.y} r={radius} fill={COLOR} stroke="none" />,
  );
}

/** A small ring around a place where the hands hold something. */
function grip(key: string, depth: number, center: FlatPoint, radius: number, width: number) {
  return part(
    depth,
    <circle
      key={key}
      cx={center.x}
      cy={center.y}
      r={radius}
      fill={BACK}
      stroke={COLOR}
      strokeWidth={width}
    />,
  );
}

function handsMiddle({ joints }: Scene): Vec {
  const [near, far] = joints.arms;
  return vec((near.end.x + far.end.x) / 2, (near.end.y + far.end.y) / 2, 0);
}

function barbell(scene: Scene, onBack: boolean, empty = false): Parts {
  const { flat, fromSide, joints } = scene;
  const middle = flat(handsMiddle(scene));
  if (fromSide) {
    const end = grip("bar", IN_FRONT, middle, 3, 2);
    return empty ? [end] : [disc("plate", BEHIND, middle, PLATE), end];
  }
  // The plates are outside the hands: with a wide grip, the bar is longer.
  const center = handsMiddle(scene);
  const reach = Math.max(
    40,
    Math.abs(joints.arms[0].end.z) + 9,
    Math.abs(joints.arms[1].end.z) + 9,
  );
  return SIDES.flatMap((side) => {
    const z = side === 0 ? 1 : -1;
    const plate = flat(vec(center.x, center.y, z * reach));
    const end = flat(vec(center.x, center.y, z * (reach + 6)));
    const rod = bar(`bar${String(side)}`, onBack ? BEHIND + 1 : middle.depth - 0.5, middle, end, 4);
    if (empty) return [rod];
    return [
      part(
        BEHIND,
        <rect
          key={`plate${String(side)}`}
          x={plate.x - 3.5}
          y={plate.y - PLATE}
          width={7}
          height={PLATE * 2}
          rx={3.5}
          fill={COLOR}
          stroke="none"
        />,
      ),
      rod,
    ];
  });
}

function dumbbell({ joints, flat, fromSide }: Scene, handIndex: 0 | 1): Parts {
  const hand = joints.arms[handIndex].end;
  const first = flat(vec(hand.x, hand.y, hand.z - 9));
  const second = flat(vec(hand.x, hand.y, hand.z + 9));
  const head = (key: string, end: FlatPoint) =>
    fromSide
      ? disc(key, end.depth, end, 7)
      : part(
          end.depth,
          <rect
            key={key}
            x={end.x - 3.5}
            y={end.y - 7}
            width={7}
            height={14}
            rx={2.5}
            fill={COLOR}
            stroke="none"
          />,
        );
  return [
    bar("handle", flat(hand).depth - 0.5, first, second, 3.5),
    head("head0", first),
    head("head1", second),
  ];
}

/** A medicine ball in both hands: its center is above the middle of the hands. */
function medicineBall(scene: Scene): Parts {
  // In a step with `throw`, the ball is in the air (a ball slam).
  const ball = scene.flat(ballCenter(scene.joints, scene.thrown));
  return [disc("medicineball", ball.depth, ball, BALL.radius)];
}

/**
 * A sandbag in a bear hug: it lies across the chest. From the side its round end with a seam, from
 * the front a long round shape with a seam where each end begins. So it reads as a roll. A bag
 * `along` the way is the other way round. A thrown bag flies (`thrown`) or lies on the floor
 * (`resting`), and a bag along the way turns in the air (`spin`).
 */
function sandbag(scene: Scene, along: boolean): Parts {
  const { fromSide, joints, thrown, spin } = scene;
  const [near, far] = joints.arms;
  const center =
    thrown ??
    vec(
      (near.end.x + far.end.x) / 2 + (along ? 0 : SANDBAG.dx),
      (near.end.y + far.end.y) / 2 - SANDBAG.above,
      0,
    );
  const flat = scene.resting ? scene.floor : scene.flat;
  const c = flat(center);
  const turn = (spin * Math.PI) / 180;
  // Half the bag along its length: front and back, or from side to side.
  const half = along
    ? vec(Math.cos(turn) * SANDBAG.half, -Math.sin(turn) * SANDBAG.half, 0)
    : vec(0, 0, SANDBAG.half);
  const left = flat(vec(center.x - half.x, center.y - half.y, center.z - half.z));
  const right = flat(vec(center.x + half.x, center.y + half.y, center.z + half.z));
  const body = bar("sandbag", c.depth - 1, left, right, SANDBAG.radius * 2);
  // A seam across the bag where each end begins.
  const seam = along
    ? {
        x: (-half.y / SANDBAG.half) * (SANDBAG.radius - 3),
        y: (half.x / SANDBAG.half) * (SANDBAG.radius - 3),
      }
    : { x: 0, y: SANDBAG.radius - 3 };
  const seams =
    fromSide !== along
      ? [
          part(
            c.depth - 0.9,
            <circle
              key="sandbagSeam"
              cx={c.x}
              cy={c.y}
              r={SANDBAG.radius - 5}
              fill="none"
              stroke={BACK}
              strokeWidth={1.5}
            />,
          ),
        ]
      : [left, right].map((end, index) =>
          part(
            c.depth - 0.9,
            <line
              key={`sandbagSeam${String(index)}`}
              x1={end.x - seam.x}
              y1={end.y - seam.y}
              x2={end.x + seam.x}
              y2={end.y + seam.y}
              stroke={BACK}
              strokeWidth={1.5}
            />,
          ),
        );
  return [body, ...seams];
}

/** A plate in both hands: a thin bar from the side, a circle with a hole from the front. */
function heldPlate(scene: Scene): Parts {
  const { flat, fromSide } = scene;
  const center = flat(handsMiddle(scene));
  if (fromSide) {
    return [
      part(
        center.depth,
        <rect
          key="plate"
          x={center.x - 3}
          y={center.y - HELD_PLATE}
          width={6}
          height={HELD_PLATE * 2}
          rx={3}
          fill={COLOR}
          stroke="none"
        />,
      ),
    ];
  }
  return [
    disc("plate", center.depth - 1, center, HELD_PLATE),
    part(
      center.depth - 0.9,
      <circle key="plateHole" cx={center.x} cy={center.y} r={3.5} fill={BACK} stroke="none" />,
    ),
  ];
}

/** A flat bench, behind the figure and behind the plates. */
function bench({ fromSide }: Scene, x: number): Parts {
  const top = GROUND - BENCH.height;
  const leg = (key: string, at: number) =>
    part(
      BEHIND - 1,
      <line
        key={key}
        x1={at}
        y1={top}
        x2={at}
        y2={GROUND}
        stroke={FAR}
        strokeWidth={5}
        strokeLinecap="butt"
      />,
    );
  const left = fromSide ? x : -BENCH.halfWidth;
  const width = fromSide ? BENCH.length : BENCH.halfWidth * 2;
  const [first, second]: readonly [number, number] = fromSide
    ? [x + 16, x + BENCH.length - 16]
    : [-BENCH.halfWidth + 3, BENCH.halfWidth - 3];
  return [
    leg("benchLeg0", first),
    leg("benchLeg1", second),
    part(
      BEHIND - 1,
      <rect
        key="benchPad"
        x={left}
        y={top}
        width={width}
        height={BENCH.pad}
        rx={3}
        fill={FAR}
        stroke="none"
      />,
    ),
  ];
}

/** A loaded backpack on the floor, on its back: a round body, a flap and a handle on top. */
function backpack(x: number): Parts {
  const { half, height } = BACKPACK;
  const top = GROUND - height;
  return [
    part(
      BEHIND,
      <rect
        key="backpack"
        x={x - half}
        y={top}
        width={half * 2}
        height={height}
        rx={9}
        fill={COLOR}
        stroke="none"
      />,
    ),
    part(
      BEHIND + 1,
      <path
        key="backpackFlap"
        d={`M ${String(x - half + 4)} ${String(top + 9)} H ${String(x + half - 4)}`}
        stroke={BACK}
        strokeWidth={2}
        fill="none"
      />,
    ),
    part(
      BEHIND + 1,
      <path
        key="backpackHandle"
        d={`M ${String(x - 5)} ${String(top)} q 5 -7 10 0`}
        stroke={COLOR}
        strokeWidth={2.5}
        fill="none"
      />,
    ),
  ];
}

/** The end of the rail of a rower that crosses the way, on a post with a foot. */
function rowerRail(x: number): Parts {
  const { half, top, depth, foot } = ROWER_RAIL;
  return [
    part(
      BEHIND,
      <rect
        key="railPost"
        x={x - 2}
        y={GROUND - top + depth}
        width={4}
        height={top - depth}
        fill={COLOR}
        stroke="none"
      />,
    ),
    part(
      BEHIND,
      <rect
        key="railFoot"
        x={x - foot}
        y={GROUND - 3}
        width={foot * 2}
        height={3}
        rx={1}
        fill={COLOR}
        stroke="none"
      />,
    ),
    part(
      BEHIND + 1,
      <rect
        key="rail"
        x={x - half}
        y={GROUND - top}
        width={half * 2}
        height={depth}
        rx={1.5}
        fill={COLOR}
        stroke="none"
      />,
    ),
  ];
}

/**
 * A barbell, a backpack or the rail of a rower on the floor. It stays on its spot when the figure
 * turns around.
 */
function floorBar({ fromSide }: Scene, x: number, item: "backpack" | "rower" | undefined): Parts {
  if (!fromSide) return [];
  if (item === "backpack") return backpack(x);
  if (item === "rower") return rowerRail(x);
  const center = { x, y: GROUND - PLATE, depth: BEHIND };
  return [disc("plate", BEHIND, center, PLATE), grip("bar", BEHIND + 1, center, 3, 2)];
}

function dumbbells({ joints, flat, fromSide }: Scene, only: 0 | 1 | undefined): Parts {
  return SIDES.flatMap((side) => {
    if (only !== undefined && side !== only) return [];
    const hand = joints.arms[side].end;
    const back = flat(vec(hand.x - 9, hand.y, hand.z));
    const front = flat(vec(hand.x + 9, hand.y, hand.z));
    // From the front, an elbow in front of the hand hides the dumbbell. The head stays over the
    // forearm, so the load is visible.
    const elbow = flat(joints.arms[side].mid).depth;
    const head = (key: string, end: FlatPoint) =>
      fromSide
        ? part(
            end.depth,
            <rect
              key={key}
              x={end.x - 3.5}
              y={end.y - 7}
              width={7}
              height={14}
              rx={2.5}
              fill={COLOR}
              stroke="none"
            />,
          )
        : disc(key, Math.max(end.depth, elbow + 0.5), end, 7);
    return [
      bar(`handle${String(side)}`, flat(hand).depth - 0.5, back, front, 3.5),
      head(`back${String(side)}`, back),
      head(`front${String(side)}`, front),
    ];
  });
}

/** A barbell in each hand at the side, along the way (a barbell farmers carry). */
function carryBars({ flat, fromSide, joints }: Scene, only: 0 | 1 | undefined): Parts {
  return SIDES.flatMap((side) => {
    if (only !== undefined && side !== only) return [];
    const hand = joints.arms[side].end;
    const at = (dx: number) => flat(vec(hand.x + dx, hand.y, hand.z));
    const plate = (key: string, center: FlatPoint) =>
      fromSide
        ? part(
            center.depth,
            <rect
              key={key}
              x={center.x - 3.5}
              y={center.y - PLATE}
              width={7}
              height={PLATE * 2}
              rx={3.5}
              fill={COLOR}
              stroke="none"
            />,
          )
        : disc(key, center.depth, center, PLATE);
    return [
      bar(
        `carrybar${String(side)}`,
        flat(hand).depth - 0.5,
        at(-CARRY_BAR.end),
        at(CARRY_BAR.end),
        4,
      ),
      plate(`carryback${String(side)}`, at(-CARRY_BAR.plates)),
      plate(`carryfront${String(side)}`, at(CARRY_BAR.plates)),
    ];
  });
}

function kettlebells({ joints, flat, fromSide }: Scene, hand: 0 | 1 | undefined): Parts {
  return SIDES.flatMap((side) => {
    if (hand !== undefined && side !== hand) return [];
    const end = joints.arms[side].end;
    const ball = flat(heldBell(joints.arms[side]));
    return [
      bar(`handle${String(side)}`, ball.depth - 0.5, flat(end), ball, fromSide ? 4 : 7, "butt"),
      disc(`bell${String(side)}`, ball.depth, ball, BELL.radius),
    ];
  });
}

function kettlebell({ joints, flat, fromSide }: Scene, hangs: boolean): Parts {
  const [near, far] = joints.arms;
  const hand = flat(
    vec((near.end.x + far.end.x) / 2, (near.end.y + far.end.y) / 2, (near.end.z + far.end.z) / 2),
  );
  const ball = flat(bellCenter(joints, hangs));
  // The handle goes from the hands to the ball. From the front, it is as wide as the two hands.
  return [
    bar("handle", ball.depth - 0.5, hand, ball, fromSide ? 4 : 11, "butt"),
    disc("bell", ball.depth, ball, BELL.radius),
  ];
}

const wallLine = (x: number) =>
  part(
    BEHIND,
    <line
      key="wall"
      x1={x + 3}
      y1={-1000}
      x2={x + 3}
      y2={GROUND + 1}
      stroke={FAR}
      strokeWidth={6}
      strokeLinecap="butt"
    />,
  );

function wallBall({ joints, flat, fromSide, thrown }: Scene, wall: number, target: number): Parts {
  const ball = flat(ballCenter(joints, thrown));
  const place = (x: number) => ({ x, y: target, depth: 0 });
  const marks = fromSide
    ? [wallLine(wall), bar("target", BEHIND + 1, place(wall - 7), place(wall + 6), 3, "butt")]
    : // From the front, the camera looks through the wall. Only the target line shows.
      [bar("target", BEHIND, place(-24), place(24), 3, "butt")];
  return [...marks, disc("ball", ball.depth, ball, BALL.radius)];
}

function abMat({ fromSide }: Scene, x: number): Parts {
  return [
    part(
      BEHIND,
      fromSide ? (
        <path
          key="abmat"
          d={`M ${String(x - 30)} ${String(GROUND)} Q ${String(x - 9)} ${String(GROUND - 13)} ${String(x)} ${String(GROUND)} Z`}
          fill={COLOR}
          stroke="none"
        />
      ) : (
        <rect
          key="abmat"
          x={-18}
          y={GROUND - 6}
          width={36}
          height={6}
          rx={2}
          fill={COLOR}
          stroke="none"
        />
      ),
    ),
  ];
}

function rope({ flat }: Scene, x: number): Parts {
  const place = flat(vec(x, 0, 0));
  return [
    part(
      -0.5,
      <line
        key="rope"
        x1={place.x}
        y1={-1000}
        x2={place.x}
        y2={1000}
        stroke={COLOR}
        strokeWidth={5}
        strokeDasharray="8 3.75"
        strokeLinecap="butt"
      />,
    ),
  ];
}

/** A plate on a strap from the rig, behind the figure. Its lower edge is the target line. */
function target({ fromSide }: Scene, x: number, y: number): Parts {
  const top = y - 2 * TARGET.radius;
  const strap = bar(
    "targetStrap",
    BEHIND,
    { x, y: -1000, depth: 0 },
    { x, y: top + 2, depth: 0 },
    3,
    "butt",
  );
  if (!fromSide) {
    return [
      strap,
      part(
        BEHIND + 1,
        <rect
          key="target"
          x={-3.5}
          y={top}
          width={7}
          height={TARGET.radius * 2}
          rx={3.5}
          fill={COLOR}
          stroke="none"
        />,
      ),
    ];
  }
  const center = { x, y: y - TARGET.radius, depth: 0 };
  return [
    strap,
    disc("target", BEHIND + 1, center, TARGET.radius),
    part(
      BEHIND + 2,
      <circle key="targetHole" cx={center.x} cy={center.y} r={3.5} fill={BACK} stroke="none" />,
    ),
  ];
}

type Sled = Extract<Equipment, { kind: "sled" }>;
type SledRope = NonNullable<Sled["rope"]>;

/** A push sled: the base on the ground, the load post with two plates in the middle, and the push bars at one end. */
function sled(scene: Scene, equipment: Sled): Parts {
  if (!scene.fromSide) return [];
  const x = sledAt(equipment, scene.progress);
  const middle = x + SLED.length / 2;
  const posts = equipment.posts === "near" ? x : x + SLED.length;
  const body = part(
    BEHIND,
    <g key="sled" opacity={sledOpacity(equipment, scene.progress)}>
      <rect
        x={x - 2}
        y={GROUND - SLED.base}
        width={SLED.length + 4}
        height={SLED.base}
        rx={2}
        fill={COLOR}
        stroke="none"
      />
      <line
        x1={middle}
        y1={GROUND - SLED.base}
        x2={middle}
        y2={GROUND - SLED.base - SLED.load}
        stroke={COLOR}
        strokeWidth={4}
        strokeLinecap="round"
      />
      {[0, 1].map((index) => (
        <rect
          key={index}
          x={middle - SLED.radius}
          y={GROUND - SLED.base - (index + 1) * (SLED.plate + 0.5)}
          width={SLED.radius * 2}
          height={SLED.plate}
          rx={2}
          fill={COLOR}
          stroke={BACK}
          strokeWidth={1}
        />
      ))}
      <line
        x1={posts}
        y1={GROUND - SLED.base}
        x2={posts}
        y2={GROUND - SLED.posts}
        stroke={COLOR}
        strokeWidth={4.5}
        strokeLinecap="round"
      />
    </g>,
  );
  return equipment.rope === undefined
    ? [body]
    : [body, ...sledRope(scene, equipment, equipment.rope, x)];
}

const ropeLine = (key: string, d: string, opacity: number) =>
  part(
    -0.6,
    <path
      key={key}
      d={d}
      stroke={COLOR}
      strokeWidth={3}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
    />,
  );

/**
 * The rope of a pulled sled. It is under tension: nearly straight from the hitch to the front hand that holds it,
 * straight on to the other hand that holds it, and from there down to the pile. When the hand at `top` lets go, the
 * piece of rope above the other hand falls: it turns around that hand, from `top` over the side of the body to
 * straight down, and gets shorter, while the free hand moves away (`FALL` of its way). So the rope does not jump.
 */
function sledRope({ joints, progress }: Scene, equipment: Sled, rope: SledRope, x: number): Parts {
  const FALL = 30;
  const { top } = rope;
  const hands = joints.arms.map((arm) => arm.end);
  const holding = sledRopeHands(rope.holds, progress).map((hold) => item(hands, hold.hand));
  const free = hands.filter((hand) => !holding.includes(hand));
  const front = holding[0] ?? vec(top.x, top.y, 0);
  const last = holding.at(-1) ?? front;
  const between = holding
    .slice(1)
    .map((hand) => `L ${hand.x.toFixed(2)} ${hand.y.toFixed(2)}`)
    .join(" ");
  /** The tight rope from a hitch to the hands: a little sag in the middle. */
  const tight = (hitch: { x: number; y: number }) => {
    const length = Math.hypot(front.x - hitch.x, front.y - hitch.y);
    const middleX = (front.x + hitch.x) / 2;
    const middleY = (front.y + hitch.y) / 2 + 0.03 * length;
    return `M ${hitch.x.toFixed(2)} ${hitch.y.toFixed(2)} Q ${middleX.toFixed(2)} ${middleY.toFixed(2)} ${front.x.toFixed(2)} ${front.y.toFixed(2)} ${between}`;
  };
  const opacity = sledOpacity(equipment, progress);
  const taut = tight(sledHitch(x));
  // The marks start at the hitch and move with it. The pull of one loop is a whole number of gaps: no jump.
  const gap = rope.pull / Math.max(1, Math.round(rope.pull / 12));
  const marks = part(
    -0.5,
    <path
      key="sledRopeMarks"
      d={taut}
      stroke={BACK}
      strokeWidth={1.6}
      fill="none"
      strokeDasharray={`2 ${(gap - 2).toFixed(3)}`}
      opacity={opacity}
    />,
  );
  // At the end of the loop the rope to the next sled, far away, shows while this one fades out.
  const next =
    opacity < 1
      ? [ropeLine("sledRopeNext", tight(sledHitch(sledAt(equipment, 0))), 1 - opacity)]
      : [];
  const away = Math.min(
    Infinity,
    ...free.map((hand) => Math.hypot(hand.x - top.x, hand.y - top.y)),
  );
  const fall = Math.min(1, away / FALL);
  const piece = Math.hypot(top.x - last.x, top.y - last.y);
  const from = Math.atan2(top.y - last.y, top.x - last.x);
  // Straight down, reached over the back side (the angle gets smaller).
  const angle = from + (Math.PI / 2 - 2 * Math.PI - from) * fall;
  const radius = piece * (1 - 0.5 * fall);
  const endX = last.x + Math.cos(angle) * radius;
  const endY = last.y + Math.sin(angle) * radius;
  const loose = `M ${last.x.toFixed(2)} ${last.y.toFixed(2)} L ${endX.toFixed(2)} ${endY.toFixed(2)} Q ${(endX + 8).toFixed(2)} ${String(GROUND - 12)} ${String(rope.pile)} ${String(GROUND - 3)}`;
  return [
    ropeLine("sledRope", taut, opacity),
    marks,
    ...next,
    ropeLine("sledSlack", loose, 1),
    part(
      BEHIND + 3,
      <ellipse
        key="sledPile"
        cx={rope.pile}
        cy={GROUND - 3}
        rx={11}
        ry={3}
        fill="none"
        stroke={COLOR}
        strokeWidth={3}
      />,
    ),
  ];
}

function pullUpBar({ flat, fromSide }: Scene, x: number, y: number): Parts {
  const center = flat(vec(x, y, 0));
  if (fromSide) return [grip("pullupbar", IN_FRONT, center, 3.5, 2.5)];
  return [bar("pullupbar", center.depth - 0.5, flat(vec(x, y, -48)), flat(vec(x, y, 48)), 5)];
}

/**
 * Two gymnastic rings. The hand holds the bottom of the ring, and the ring hangs in the line of its strap. Its
 * plane goes from the front to the back of the body (a neutral grip): from the side it is a circle, from the
 * front a bar. Each piece of the strap is compared with the body parts where they overlap: the near strap goes
 * over the near arm, the far strap behind the body. Each ring is drawn over the forearm of its side.
 */
function rings(
  scene: Scene,
  at: { x: number; y: number; held?: readonly [number, number] },
): Parts {
  const { flat, joints } = scene;
  const held = ringsHeld(at, scene.progress);
  return SIDES.flatMap((side) => {
    // A ring that the hand does not hold hangs still at its grip spot, on a straight strap.
    const hand = held
      ? joints.arms[side].end
      : vec(at.x, at.y, side === 0 ? RINGS.half : -RINGS.half);
    const strap = held
      ? strapOf(at, joints, side)
      : { points: [ringAnchor(at, hand), hand], up: vec(0, -1, 0) };
    const rise = strap.up;
    // In the plane of the ring: `rise` along the strap, and the forward direction at a right angle to it.
    const ahead = vec(1 - rise.x * rise.x, -rise.x * rise.y, -rise.x * rise.z);
    const size = Math.hypot(ahead.x, ahead.y, ahead.z) || 1;
    const forward = vec(ahead.x / size, ahead.y / size, ahead.z / size);
    const { radius } = RINGS;
    const center = vec(
      hand.x + rise.x * radius,
      hand.y + rise.y * radius,
      hand.z + rise.z * radius,
    );
    const points = Array.from({ length: 24 }, (_, index) => {
      const angle = (index / 24) * 2 * Math.PI;
      const cos = Math.cos(angle) * radius;
      const sin = Math.sin(angle) * radius;
      const p = flat(
        vec(
          center.x + forward.x * cos + rise.x * sin,
          center.y + forward.y * cos + rise.y * sin,
          center.z + forward.z * cos + rise.z * sin,
        ),
      );
      return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
    });
    const pieces = strap.points.slice(1).map((to, index): Part<ReactNode> => {
      const a = flat(item(strap.points, index));
      const b = flat(to);
      const id = `strap${String(side)}-${String(index)}`;
      return {
        ...bar(id, (a.depth + b.depth) / 2, a, b, 3, "butt"),
        id,
        shape: { a, b, half: 1.5 },
      };
    });
    // The ring is always outside its forearm, like the strap: it is drawn over the forearm of its side. Only by
    // depth, it would change sides when the elbow goes out (the bottom of a ring push-up).
    const ring: Part<ReactNode> = {
      ...part(
        flat(hand).depth + 0.5,
        <polygon
          key={`ring${String(side)}`}
          points={points.join(" ")}
          fill="none"
          stroke={COLOR}
          strokeWidth={RINGS.thick}
          strokeLinejoin="round"
        />,
      ),
      over: [`forearm${String(side)}`],
    };
    return [...pieces, ring];
  });
}

/**
 * The two bars of a dip station: each bar under its hand, the posts at its ends down to the floor.
 * From the side, the near bar covers the far one. From the front, the bars are discs.
 */
function dipBars({ flat, fromSide, joints }: Scene, at: { x: number; y: number }): Parts {
  return SIDES.flatMap((side) => {
    const z = side === 0 ? DIP_BARS.z : -DIP_BARS.z;
    const end = (dx: number, y: number) => flat(vec(at.x + dx, y, z));
    const back = end(-DIP_BARS.half, at.y + 3);
    const front = end(DIP_BARS.half, at.y + 3);
    const posts = [-DIP_BARS.half, DIP_BARS.half].map((dx) =>
      bar(
        `dipPost${String(side)}${String(dx)}`,
        BEHIND,
        end(dx, at.y + 3),
        end(dx, GROUND),
        4,
        "butt",
      ),
    );
    const top = fromSide
      ? bar(`dipBar${String(side)}`, flat(joints.arms[side].end).depth - 0.5, back, front, 5)
      : disc(`dipBar${String(side)}`, front.depth, front, 3);
    return [...posts, top];
  });
}

/**
 * A dumbbell on the floor, as a dumbbell in the hand: the handle goes along x, a head (radius 7) at
 * each end. It goes under the figure to the other side in the parts of the loop in `crossings`.
 */
function floorDumbbell(
  { flat, fromSide, progress }: Scene,
  equipment: { x: number; side: number; crossings: readonly (readonly [number, number])[] },
): Parts {
  const z = floorDumbbellZ(equipment, progress);
  const y = GROUND - 7;
  const back = flat(vec(equipment.x - 9, y, z));
  const front = flat(vec(equipment.x + 9, y, z));
  const head = (key: string, end: FlatPoint) =>
    fromSide
      ? part(
          end.depth,
          <rect
            key={key}
            x={end.x - 3.5}
            y={end.y - 7}
            width={7}
            height={14}
            rx={2.5}
            fill={COLOR}
            stroke="none"
          />,
        )
      : disc(key, end.depth, end, 7);
  return [
    bar("floorHandle", flat(vec(equipment.x, y, z)).depth - 0.5, back, front, 3.5),
    head("floorBack", back),
    head("floorFront", front),
  ];
}

function jumpRope(
  { joints, flat, fromSide, progress }: Scene,
  turns: number,
  phase: number,
  radius: number,
): Parts {
  // The rope is half an ellipse from hand to hand. It turns around the line between the hands.
  const a = joints.arms[0].end;
  const b = joints.arms[1].end;
  const angle = 2 * Math.PI * (turns * progress + phase);
  const out = vec(Math.sin(angle), -Math.cos(angle), 0);
  const points = Array.from({ length: 17 }, (_, index) => {
    const s = index / 16;
    const far = Math.sin(Math.PI * s) * radius;
    const q = flat(
      vec(
        a.x + (b.x - a.x) * s + out.x * far,
        a.y + (b.y - a.y) * s + out.y * far,
        a.z + (b.z - a.z) * s,
      ),
    );
    return `${String(q.x)},${String(q.y)}`;
  });
  return [
    part(
      fromSide || out.x > 0 ? IN_FRONT : BEHIND,
      <polyline
        key="jumprope"
        points={points.join(" ")}
        stroke={COLOR}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />,
    ),
  ];
}

/**
 * A glute-ham developer. From the side: a beam with feet, a rear post with the half round hip pad, a
 * tube to the front post, a vertical foot plate and two rollers. The rollers are in front of the
 * legs: they hold the ankles. From the front: the pad, the rear post and the beam.
 */
function ghd(
  { flat, fromSide }: Scene,
  equipment: { x: number; mirror?: boolean; foot?: number },
): Parts {
  const { x } = equipment;
  // The pad is the same both ways. With `mirror`, all other parts are on the other side of it.
  const sign = equipment.mirror === true ? -1 : 1;
  const at = (dx: number, y: number, z = 0) => flat(vec(x + sign * dx, y, z));
  const foot = { dx: equipment.foot ?? GHD.foot.dx, y: GHD.foot.y };
  const front = foot.dx + 20;
  const tube = GHD.padTop + 42;
  if (!fromSide) {
    const a = at(-GHD.padHalf, GHD.padTop, -24);
    const b = at(GHD.padHalf, GHD.padTop + GHD.padThick, 24);
    return [
      part(
        BEHIND + 2,
        <rect
          key="ghdPad"
          x={Math.min(a.x, b.x)}
          y={a.y}
          width={Math.abs(b.x - a.x)}
          height={GHD.padThick}
          rx={GHD.padThick / 2}
          fill={COLOR}
          stroke="none"
        />,
      ),
      bar("ghdRearPost", BEHIND, at(0, GROUND - 4), at(0, GHD.padTop + GHD.padThick), 7, "butt"),
      bar("ghdBeam", BEHIND, at(0, GROUND - 4, -30), at(0, GROUND - 4, 30), 6, "butt"),
    ];
  }
  const rubber = (key: string, dx: number) => {
    const p = at(dx, GROUND - 3);
    return part(
      BEHIND + 1,
      <rect
        key={key}
        x={p.x - 5}
        y={p.y - 1}
        width={10}
        height={4}
        rx={1.5}
        fill={COLOR}
        stroke="none"
      />,
    );
  };
  const plate = at(foot.dx + 9.5, foot.y - 22);
  // The hip pad: a half round, flat below and arched on top, so the pelvis rolls over its back.
  const left = flat(vec(x - GHD.padHalf, GHD.padTop + GHD.padThick, 0));
  const right = flat(vec(x + GHD.padHalf, GHD.padTop + GHD.padThick, 0));
  const arch = GHD.padThick - 4;
  const roller = (key: string, dx: number, dy: number) => {
    const c = at(foot.dx + dx, foot.y + dy);
    return part(
      IN_FRONT - 1,
      <circle key={key} cx={c.x} cy={c.y} r={6} fill={COLOR} stroke="none" />,
    );
  };
  return [
    bar("ghdBeam", BEHIND, at(-72, GROUND - 4), at(front + 14, GROUND - 4), 6, "butt"),
    rubber("ghdFootBack", -72),
    rubber("ghdFootFront", front + 14),
    bar("ghdRearPost", BEHIND, at(0, GROUND - 4), at(0, GHD.padTop + GHD.padThick - 2), 7, "butt"),
    bar("ghdTube", BEHIND, at(0, tube), at(front, tube), 6, "butt"),
    bar("ghdFrontPost", BEHIND, at(front, GROUND - 4), at(front, foot.y + 18), 6, "butt"),
    bar("ghdBracket", BEHIND, at(front, foot.y + 18), at(foot.dx - 8, foot.y + 18), 4, "butt"),
    part(
      BEHIND + 1,
      <rect
        key="ghdPlate"
        x={plate.x - 2.5}
        y={plate.y}
        width={5}
        height={40}
        rx={1.5}
        fill={COLOR}
        stroke="none"
      />,
    ),
    part(
      BEHIND + 2,
      <path
        key="ghdPad"
        d={`M ${String(left.x)} ${String(left.y)} L ${String(right.x)} ${String(right.y)} L ${String(right.x)} ${String(right.y - 4)} A ${String(GHD.padHalf)} ${String(arch)} 0 0 0 ${String(left.x)} ${String(left.y - 4)} Z`}
        fill={COLOR}
        stroke="none"
      />,
    ),
    roller("ghdRollerTop", -1, -11),
    roller("ghdRollerLow", -3, 11),
  ];
}

/** Marks on the floor. From the side, they stay on their spots when the figure turns around. */
function lines({ flat, fromSide }: Scene, at: readonly number[]): Parts {
  return at.map((x, index) => {
    const key = `line${String(index)}`;
    if (fromSide) {
      return part(
        BEHIND,
        <rect
          key={key}
          x={x - 5}
          y={GROUND - 1.5}
          width={10}
          height={3}
          rx={1}
          fill={COLOR}
          stroke="none"
        />,
      );
    }
    return bar(key, BEHIND, flat(vec(x, GROUND, -40)), flat(vec(x, GROUND, 40)), 3);
  });
}

function box({ flat, fromSide }: Scene, x: number, width: number, height: number): Parts {
  // From the side, the box stays on its spot when the figure turns around.
  const corners = [x, x + width].flatMap((edge) =>
    fromSide ? [{ x: edge }] : [flat(vec(edge, 0, -26)), flat(vec(edge, 0, 26))],
  );
  const left = Math.min(...corners.map((corner) => corner.x));
  const right = Math.max(...corners.map((corner) => corner.x));
  return [
    part(
      BEHIND,
      <rect
        key="box"
        x={left}
        y={GROUND - height}
        width={right - left}
        height={height}
        rx={3}
        fill={COLOR}
        stroke="none"
      />,
    ),
  ];
}

function rower(scene: Scene, x: number): Parts {
  const { flat, fromSide, joints } = scene;
  const middle = handsMiddle(scene);
  const seat = flat(vec(joints.hip.x, ROWER.railY - 3, 0));
  const seatPart = part(
    BEHIND + 3,
    <rect
      key="seat"
      x={seat.x - 10}
      y={seat.y - 2.5}
      width={20}
      height={5}
      rx={2}
      fill={COLOR}
      stroke="none"
    />,
  );
  // From the front, the camera looks through the machine: only the parts at the body show.
  if (!fromSide) {
    return [
      seatPart,
      bar(
        "handle",
        flat(middle).depth - 0.5,
        flat(vec(middle.x, middle.y, -17)),
        flat(vec(middle.x, middle.y, 17)),
        4,
      ),
    ];
  }
  const at = (dx: number, y: number) => flat(vec(x + dx, y, 0));
  const { wheel, chain, railY, ankleY, toes } = ROWER;
  // The foot plate is under the sole of the foot on the plate.
  const forward = up(toes);
  const sole = (along: number) =>
    at(forward.x * along - forward.y * 7.5, ankleY + forward.y * along + forward.x * 7.5);
  return [
    seatPart,
    bar("rail", BEHIND, at(-140, railY + 2), at(-2, railY + 2), 4, "butt"),
    bar("rearLeg", BEHIND, at(-136, railY + 2), at(-136, GROUND - 1), 4, "butt"),
    bar("beam", BEHIND, at(-2, railY + 2), at(wheel.dx, wheel.y), 4, "butt"),
    bar("frontLeg", BEHIND, at(20, railY + 1), at(wheel.dx - 14, GROUND - 2), 4, "butt"),
    bar("foot", BEHIND, at(wheel.dx - 30, GROUND - 2), at(wheel.dx + 16, GROUND - 2), 4, "butt"),
    disc("wheel", BEHIND + 1, at(wheel.dx, wheel.y), wheel.radius),
    bar(
      "monitorArm",
      BEHIND,
      at(wheel.dx - 6, wheel.y - wheel.radius + 2),
      at(wheel.dx - 12, chain.y - 34),
      3,
    ),
    bar(
      "monitor",
      BEHIND,
      at(wheel.dx - 16, chain.y - 30),
      at(wheel.dx - 9, chain.y - 41),
      7,
      "butt",
    ),
    bar("plate", BEHIND + 2, sole(-7), sole(18), 3, "butt"),
    bar("chain", BEHIND + 2, flat(middle), at(chain.dx, chain.y), 1.5, "butt"),
    grip("handle", IN_FRONT, flat(middle), 3, 2),
  ];
}

function skiErg({ joints, flat, fromSide }: Scene, x: number): Parts {
  const at = (dx: number, y: number, z = 0) => flat(vec(x + dx, y, z));
  const { top, base, monitor, wheel } = SKIERG;
  const machine = fromSide
    ? [
        // The post goes from the floor to the pulleys. The V at the top is one line from the side.
        bar("tower", BEHIND, at(0, GROUND - 3), at(0, top.y + 2), 6, "butt"),
        bar("top", BEHIND, at(2, top.y), at(top.dx - 2, top.y), 4),
        bar("base", BEHIND, at(base.from, GROUND - 1.5), at(base.to, GROUND - 1.5), 3, "butt"),
        bar("brace", BEHIND, at(-1, GROUND - 88), at(-58, GROUND - 3), 3),
        bar(
          "monitor",
          BEHIND,
          at(monitor.dx - 2, monitor.y + 6),
          at(monitor.dx + 2, monitor.y - 6),
          6,
          "butt",
        ),
        disc("wheel", BEHIND + 1, at(wheel.dx, wheel.y), wheel.radius),
      ]
    : [];
  const cords = SIDES.flatMap((side) => {
    const hand = flat(joints.arms[side].end);
    const name = String(side);
    return [
      bar(
        `cord${name}`,
        BEHIND + 2,
        at(top.dx, top.y, side === 0 ? top.half : -top.half),
        hand,
        1.5,
        "butt",
      ),
      grip(`grip${name}`, hand.depth + 0.5, hand, 2.5, 2),
    ];
  });
  return [...machine, ...cords];
}

function airBike({ joints, flat, fromSide }: Scene, x: number): Parts {
  const at = (dx: number, y: number, z = 0) => flat(vec(x + dx, y, z));
  const axle = at(BIKE.crank.dx, BIKE.crank.y);
  const fan = at(BIKE.fan.dx, BIKE.fan.y);
  const frame = fromSide
    ? [
        disc("fan", BEHIND, fan, BIKE.fan.radius),
        bar("base", BEHIND, at(-14, GROUND - 2), at(BIKE.fan.dx + 30, GROUND - 2), 4, "butt"),
        bar("seatTube", BEHIND + 1, axle, at(-1, BIKE.hipY + 13), 4),
        bar("saddle", BEHIND + 1, at(-11, BIKE.hipY + 12), at(8, BIKE.hipY + 12), 5),
        bar("downTube", BEHIND + 1, axle, fan, 4),
        bar("stand", BEHIND + 1, axle, at(BIKE.crank.dx - 4, GROUND - 2), 4, "butt"),
        bar("post", BEHIND + 1, at(BIKE.lever.dx, BIKE.lever.y), fan, 4),
      ]
    : [];
  const limbs = SIDES.flatMap((side) => {
    const name = String(side);
    const leg = joints.legs[side];
    const pedal = pedalOf(leg.end, joints.toes[side]);
    const forward = up(joints.toes[side]);
    const z = leg.end.z;
    const depth = flat(leg.end).depth - 0.5;
    const hand = joints.arms[side].end;
    return [
      ...(fromSide ? [bar(`crank${name}`, depth, axle, flat(vec(pedal.x, pedal.y, z)), 3)] : []),
      bar(
        `pedal${name}`,
        depth,
        flat(vec(pedal.x - forward.x * 6, pedal.y - forward.y * 6, z)),
        flat(vec(pedal.x + forward.x * 6, pedal.y + forward.y * 6, z)),
        3,
      ),
      bar(
        `lever${name}`,
        flat(hand).depth - 0.5,
        at(BIKE.lever.dx, BIKE.lever.y, hand.z),
        flat(hand),
        3,
      ),
    ];
  });
  return [...frame, ...limbs];
}

/** The parts of the equipment at this moment, for the draw order of the figure. */
export function equipmentParts(equipment: Equipment, scene: Scene): Parts {
  switch (equipment.kind) {
    case "none":
      return [];
    case "barbell":
      return barbell(scene, equipment.onBack === true, equipment.empty === true);
    case "sandbag":
      return sandbag(scene, equipment.along === true);
    case "medicineball":
      return medicineBall(scene);
    case "lines":
      return lines(scene, equipment.x);
    case "ghd":
      return ghd(scene, equipment);
    case "dumbbell":
      return dumbbell(scene, dumbbellHand(equipment, scene.progress));
    case "dumbbells":
      return dumbbells(scene, equipment.hand);
    case "carrybars":
      return carryBars(scene, equipment.hand);
    case "kettlebells":
      return kettlebells(scene, equipment.hand);
    case "kettlebell":
      return kettlebell(scene, equipment.hangs === true);
    case "wall":
      return scene.fromSide
        ? [wallLine(equipment.side === "left" ? equipment.wall - 6 : equipment.wall)]
        : [];
    case "wallball":
      return wallBall(scene, equipment.wall, equipment.target);
    case "abmat":
      return abMat(scene, equipment.x);
    case "rower":
      return rower(scene, equipment.x);
    case "skierg":
      return skiErg(scene, equipment.x);
    case "bike":
      return airBike(scene, equipment.x);
    case "plate":
      return heldPlate(scene);
    case "bench":
      return [...bench(scene, equipment.x), ...barbell(scene, false)];
    case "floorbar":
      return floorBar(scene, equipment.x, equipment.item);
    case "box":
      return box(scene, equipment.x, equipment.width, equipment.height);
    case "rope":
      return rope(scene, equipment.x);
    case "sled":
      return sled(scene, equipment);
    case "target":
      return target(scene, equipment.x, equipment.y);
    case "pullupbar":
      return pullUpBar(scene, equipment.x, equipment.y);
    case "rings":
      return rings(scene, equipment);
    case "jumprope":
      return jumpRope(scene, equipment.turns, equipment.phase, equipment.radius);
    case "dipbars":
      return dipBars(scene, equipment);
    case "floordumbbell":
      return floorDumbbell(scene, equipment);
  }
}
