import { HARVESTMAN } from "../content/harvestman.ts";
import { HIPS } from "../models/harvestman.ts";
import { clamp, smooth } from "../sim/curves.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import { lostEnds, lostMoment, sweepAngle, sweepOf, sweepParts } from "../sim/harvestman-legs.ts";
import type { Harvestman, HarvestmanLeg, HarvestmanSweep } from "../sim/state.ts";
import { liftScale } from "./tree-perspective.ts";

// The shape of the legs of the harvestman (`sim/harvestman.ts`): pure geometry for `harvestman-legs-view.ts`. A leg goes
// from the hip at its body up to the knee high over the field, and down to the foot. The camera looks straight down
// (see `tree-perspective.ts`): a high joint looks larger, and it leans away from the middle of the picture.

/** A joint of a leg: its place over the ground, and its height. */
export type Joint = { x: number; y: number; h: number };

/** The joints of a leg, from its body to its tip. Two of them only bend the thigh, the shin and the foot. */
export const JOINTS = ["hip", "thigh", "knee", "shin", "ankle", "heel", "arch", "toe"] as const;

/** A knee does not go higher: the camera is at 1800. */
const HIGHEST = 1250;
/** A foot in the air is this high. */
const FOOT_LIFT = 150;
/** The foot lies on the ground: this far to both sides of its place. */
const HALF_FOOT = 27;

const mix = (a: number, b: number, part: number) => a + (b - a) * part;

/** A joint between two joints. */
export function mixJoint(a: Joint, b: Joint, part: number): Joint {
  return { x: mix(a.x, b.x, part), y: mix(a.y, b.y, part), h: mix(a.h, b.h, part) };
}

/** A leg between two poses of it. */
export function mixLegs(from: readonly Joint[], to: readonly Joint[], part: number): Joint[] {
  return from.map((joint, index) => mixJoint(joint, to[index] ?? joint, part));
}

/** The place of a joint in the picture, and how much larger it looks there. */
export function inPicture({ x, y, h }: Joint): Point & { size: number } {
  const size = liftScale(clamp(h, 0, HIGHEST));
  return { x: x * size, y: y * size, size };
}

/**
 * The depth of a part of a leg at this height. The feet are under the shots. The parts over the knees of a low leg are
 * over Seven: he flies under them.
 */
export function depthOf(h: number): number {
  if (h < 60) return 12 + Math.max(h, 0) * 0.3;
  if (h < 170) return 30 + ((h - 60) / 110) * 305;
  return 335 + Math.min((h - 170) * 0.03, 30);
}

/** The place over the ground of a hip. `body` is the place of the body in the picture. */
function hipOf(body: Point, height: number, leg: HarvestmanLeg): Joint {
  const h = clamp(height, 0, HIGHEST);
  const size = liftScale(h);
  const hip = HIPS[leg.row] ?? { x: 0, y: 0 };
  return { x: (body.x + leg.side * hip.x) / size, y: (body.y + hip.y) / size, h };
}

/** A leg that stands, or that lifts its foot. `stem`: 1 is a grass stem with no foot, 0 is a leg. */
export function standingLeg(
  leg: HarvestmanLeg,
  foot: Point,
  body: Point,
  height: number,
  stem = 0,
): Joint[] {
  const hip = hipOf(body, height, leg);
  const dx = foot.x - hip.x;
  const dy = foot.y - hip.y;
  const far = Math.max(Math.hypot(dx, dy), 1);
  const out = { x: dx / far, y: dy / far };
  // The knees of the front legs bend to the front, the ones of the back legs to the back.
  const bend = (leg.row - 1.4) * 0.055 * far * leg.side;
  const rise = clamp(430 - 0.35 * far, 140, 430);
  const kneeHeight = Math.min(Math.max(height, 0) + rise, HIGHEST);
  const at = (part: number, h: number, aside: number): Joint => ({
    x: hip.x + dx * part - out.y * aside,
    y: hip.y + dy * part + out.x * aside,
    h,
  });
  const lift = leg.lift * FOOT_LIFT;
  const knee = at(0.42, kneeHeight, bend);
  const ankle = at(Math.max(1 - 46 / far, 0.7), 92 + lift, 0);
  const thigh = mixJoint(hip, knee, 0.5);
  const shin = mixJoint(knee, ankle, 0.5);
  const half = HALF_FOOT * (1 - stem);
  const along = (way: number, h: number): Joint => ({
    x: foot.x + out.x * way,
    y: foot.y + out.y * way,
    h: h + lift,
  });
  return [
    hip,
    { ...thigh, h: thigh.h + (kneeHeight - hip.h) * 0.16 },
    knee,
    shin,
    ankle,
    along(-half, 9),
    along(half * 0.15, 5),
    // A foot in the air hangs down.
    along(half, 3 - 45 * leg.lift * (1 - stem)),
  ];
}

/** A leg in its sweep: the knee is high near its body, the low end lies on the ground and covers the band. */
export function sweepingLeg(
  leg: HarvestmanLeg,
  sweep: HarvestmanSweep,
  body: Point,
  height: number,
): Joint[] {
  const hip = hipOf(body, height, leg);
  const angle = sweepAngle(sweep);
  const at = (distance: number, h: number): Joint => ({
    x: sweep.x + Math.cos(angle) * distance,
    y: sweep.y + Math.sin(angle) * distance,
    h,
  });
  const { inner, outer } = sweep;
  const knee = mixJoint(hip, at(inner, 0), 0.5);
  knee.h = Math.max(height, 0) * 0.8 + 130;
  const ankle = at(inner - 16, 26);
  const thigh = mixJoint(hip, knee, 0.5);
  const shin = mixJoint(knee, ankle, 0.5);
  return [
    hip,
    { ...thigh, h: thigh.h + 30 },
    knee,
    shin,
    ankle,
    at(inner, 12),
    at((inner + outer) / 2, 9),
    at(outer, 7),
  ];
}

/** A lost leg on the ground: it lies in a bow, its foot curls up. */
export function lyingLeg(place: Point & { angle: number }, curl: number): Joint[] {
  const { root, foot } = lostEnds(place);
  const out = { x: Math.cos(place.angle), y: Math.sin(place.angle) };
  const at = (part: number, aside: number): Joint => ({
    x: mix(root.x, foot.x, part) - out.y * aside,
    y: mix(root.y, foot.y, part) + out.x * aside,
    h: 8,
  });
  return [
    at(0, 0),
    at(0.16, 9),
    at(0.34, 15),
    at(0.5, 4),
    at(0.68, -9),
    at(0.8, -11 * (1 - curl)),
    at(0.9, 6 * curl),
    at(1, 22 * curl),
  ];
}

/** A leg of the dead harvestman: it gives way, and the whole leg lies on the ground. */
export function fallenLeg(joints: readonly Joint[], side: number): Joint[] {
  return joints.map((joint, index) => {
    // The knee breaks to one side, the ankle to the other one: a zigzag on the ground.
    const aside = side * (index === 2 ? 95 : index === 4 ? -60 : index > 4 ? -20 : 0);
    return { x: joint.x * 0.94 + aside * 0.7, y: joint.y * 0.94 - 12 + aside * 0.7, h: 7 };
  });
}

/** What the view needs to draw a leg: its joints, how much its low part can hurt, and how clear it is. */
export type LegPicture = {
  joints: Joint[];
  /** From 0 to 1: its foot is pink. */
  danger: number;
  /** From 0 to 1: its foot is a bar on the ground that sweeps or twitches: it is thicker. */
  low: number;
  /** True for a leg on the ground that twitches: the whole leg can hurt, so the whole leg is pink. */
  lying: boolean;
  /** From 1 to 0: a lost leg that lies still gets thin and goes. */
  thick: number;
};

/** The low end of a leg lies down in this part of the warning of its sweep. */
function lowPart(sweep: HarvestmanSweep): number {
  return smooth((sweepParts(sweep).warned - 0.5) / 0.4);
}

/** The picture of a leg now. `before` is its last pose on its body: a leg that breaks off falls from there. */
export function legPicture(
  boss: Harvestman,
  leg: HarvestmanLeg,
  places: { foot: Point; body: Point },
  options: { calm: boolean; stem: number; time: number; before: readonly Joint[] | null },
): LegPicture | null {
  const { foot, body } = places;
  if (leg.lost !== null) {
    const moment = lostMoment(leg.lost);
    // It gets thin and goes: the last bit would only be its dark outline.
    if (moment.doing === "gone" || (moment.doing === "still" && moment.part > 0.85)) return null;
    const quick = options.time * 47 + leg.row * 2;
    const shake =
      moment.doing === "trembling" ? 5 * moment.part : moment.doing === "jerking" ? 4 : 0;
    const curl = moment.doing === "still" ? 1 : 0.5 + 0.5 * Math.sin(options.time * 17);
    const { x, y, angle } = leg.lost;
    const lying = lyingLeg(
      {
        x: x + Math.sin(quick) * shake,
        y: y + Math.cos(quick * 1.3) * shake,
        angle: angle + Math.sin(quick * 0.7) * shake * 0.008,
      },
      curl,
    );
    const hot = moment.doing === "trembling" || moment.doing === "jerking" ? 1 : 0;
    const falls = moment.doing === "falling" && options.before !== null;
    return {
      joints: falls ? mixLegs(options.before ?? lying, lying, moment.part ** 2) : lying,
      danger: hot,
      low: hot,
      lying: hot === 1,
      thick: moment.doing === "still" ? 1 - smooth((moment.part - 0.45) / 0.55) : 1,
    };
  }
  const standing = standingLeg(leg, foot, body, boss.height, options.stem);
  const sweep = sweepOf(boss, leg);
  if (sweep === undefined) {
    const danger = options.calm ? 0 : 1 - smooth(leg.lift * 2.5);
    return { joints: standing, danger, low: 0, lying: false, thick: 1 };
  }
  const low = lowPart(sweep);
  return {
    joints: mixLegs(standing, sweepingLeg(leg, sweep, body, boss.height), low),
    danger: low,
    low: low * (sweepParts(sweep).warned < 1 ? 0.6 : 1),
    lying: false,
    thick: 1,
  };
}

/** The size of its body in the picture at this height: 1 at the height of its last phase. */
export function bodySize(height: number): number {
  const usual = liftScale(HARVESTMAN.phases[3].height);
  return liftScale(clamp(height, 0, HIGHEST)) / usual;
}
