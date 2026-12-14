import type { Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";

/**
 * Four shapes of a block (chapter 3, 2026-12-13): "windmill", "daisy", "chevrons" and "hourglass". `formations.ts` has
 * the older ones. Each function gives the place of the member number `slot` of `count` members, with the middle of the
 * block at x = 0. `room` is the least distance of two members (`roomOf()`): each shape keeps it at each time.
 */

/** The highest place of these shapes: they are tall, and the motions that go down need room under them. */
export const TOP = FIELD.height / 2 - 60;

/** The whole turns of a shape at a tick, if one turn takes `seconds`. */
export const turnsAt = (tick: number, seconds: number): number => (tick * TICK_SECONDS) / seconds;

/** The members of `count` spread evenly over `groups`: the group of a slot, its number in it, and the members of it. */
export function inGroup(
  slot: number,
  count: number,
  groups: number,
): { group: number; index: number; members: number } {
  const group = Math.floor((slot * groups) / count);
  const first = Math.ceil((group * count) / groups);
  return { group, index: slot - first, members: Math.ceil(((group + 1) * count) / groups) - first };
}

// The windmill.

/**
 * "windmill": straight arms turn around a hub. A large block makes up to `most` mills side by side. Two neighbors turn
 * in opposite ways, and the arms of one go through the gaps of the other, as the two whisks of a mixer.
 * - `arms`: a mill has 4 arms, or more if it would be too high for the field (`highest` is its largest radius).
 * - `size`: about this many members per mill.
 */
export const WINDMILL = { most: 3, size: 14, arms: [4, 5, 6], highest: 310, turnSeconds: 12 };

/** The distance from the hub to the first member of an arm, in rooms: the first members of two arms keep the room. */
const hubOf = (arms: number): number => 1 / (2 * Math.sin(Math.PI / arms));

/** The plan of the mills: their number, the arms of each, and the distance of two hubs, all in rooms. */
type Mills = { mills: number; arms: number; radius: number; apart: number };
const MILLS = new Map<string, Mills>();

/**
 * The least distance of two hubs (in rooms) at which the arms of two mills that turn in opposite ways keep the room at
 * each time. The right mill is half a gap behind: its arms go through the gaps of the left one.
 */
function hubsApart(arms: number, perArm: number): number {
  const steps = 48;
  const gap = (2 * Math.PI) / arms;
  const radii = Array.from({ length: perArm }, (_, index) => hubOf(arms) + index);
  const armsAt = (turn: number): Point[] =>
    Array.from({ length: arms }, (_, arm) => turn + arm * gap).flatMap((angle) =>
      radii.map((radius) => ({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius })),
    );
  const pictures = Array.from({ length: steps }, (_, step) => {
    const turn = (gap * step) / steps;
    return { left: armsAt(turn), right: armsAt(Math.PI - turn + gap / 2) };
  });
  const fits = (apart: number) =>
    pictures.every(({ left, right }) =>
      left.every((one) =>
        right.every((two) => Math.hypot(one.x - two.x - apart, one.y - two.y) >= 1.01),
      ),
    );
  let apart = hubOf(arms) + perArm;
  while (!fits(apart)) apart += 0.05;
  return apart;
}

function millsOf(count: number, room: number): Mills {
  const key = `${String(count)}:${String(room)}`;
  const known = MILLS.get(key);
  if (known !== undefined) return known;
  const mills = Math.min(Math.max(Math.round(count / WINDMILL.size), 1), WINDMILL.most);
  const perMill = Math.ceil(count / mills);
  const armsWith = (arms: number) => ({ arms, perArm: Math.ceil(perMill / arms) });
  const fitting = WINDMILL.arms
    .map(armsWith)
    .find(({ arms, perArm }) => (hubOf(arms) + perArm - 1) * room <= WINDMILL.highest);
  const { arms, perArm } = fitting ?? armsWith(Math.max(...WINDMILL.arms));
  const plan = {
    mills,
    arms,
    radius: hubOf(arms) + perArm - 1,
    apart: mills === 1 ? 0 : hubsApart(arms, perArm),
  };
  MILLS.set(key, plan);
  return plan;
}

export function windmillPlace(slot: number, count: number, room: number, tick: number): Point {
  const { mills, arms, radius, apart } = millsOf(count, room);
  const { group, index } = inGroup(slot, count, mills);
  const hub = { x: (group - (mills - 1) / 2) * apart * room, y: TOP - radius * room };
  const way = group % 2 === 0 ? 1 : -1;
  const gap = (2 * Math.PI) / arms;
  const start = group % 2 === 0 ? 0 : Math.PI + gap / 2;
  const angle =
    start + way * 2 * Math.PI * turnsAt(tick, WINDMILL.turnSeconds) + (index % arms) * gap;
  const far = (hubOf(arms) + Math.floor(index / arms)) * room;
  return { x: hub.x + Math.cos(angle) * far, y: hub.y + Math.sin(angle) * far };
}

// The daisy.

/**
 * "daisy": flowers that turn slowly, neighbors in opposite ways. A flower has a heart that turns the other way, and up
 * to `petals` petals. A petal is three members: two side by side (`shoulder` rooms from the middle), and a tip.
 * Five petals, not six: six pointed petals are a star that means something else.
 */
export const DAISY = { size: 20, petals: 5, shoulder: 2, turnSeconds: 14, heartSeconds: 6 };

/** The tip of a petal is this far in front of its two shoulders, in rooms: a room from both. */
const TIP = 0.9;

/** The radius of the heart of a flower with `members` in it, in rooms. */
const heartOf = (members: number): number =>
  members <= 1 ? 0 : 1 / (2 * Math.sin(Math.PI / members));

/** The place of a member in its flower, in rooms from the middle, at the turns of the petals and of the heart. */
function inFlower(index: number, members: number, turns: number, heartTurns: number): Point {
  const at = (radius: number, angle: number): Point => ({
    x: Math.cos(angle) * radius,
    y: Math.sin(angle) * radius,
  });
  const petals = Math.min(Math.floor((members - 1) / 3), DAISY.petals);
  const heart = members - 3 * petals;
  if (petals < 3) {
    // A bud: one member in the middle, the others around it.
    if (index === 0) return { x: 0, y: 0 };
    const around = members - 1;
    const part = (index - 1) / around;
    return at(Math.max(heartOf(around), 1), 2 * Math.PI * (part + turns));
  }
  if (index < heart) return at(heartOf(heart), 2 * Math.PI * (index / heart - heartTurns));
  const petal = Math.floor((index - heart) / 3);
  const part = (index - heart) % 3;
  const middle = Math.PI / 2 + 2 * Math.PI * (petal / petals + turns);
  const shoulder = Math.max(DAISY.shoulder, heartOf(heart) + 1.02);
  // The two shoulders are a little more than a room apart; the tip is a room in front of both.
  const half = Math.asin(0.51 / shoulder);
  if (part < 2) return at(shoulder, middle + (part === 0 ? -half : half));
  return at(shoulder * Math.cos(half) + TIP, middle);
}

export function daisyPlace(slot: number, count: number, room: number, tick: number): Point {
  const flowers = Math.max(Math.ceil(count / DAISY.size), 1);
  const { group, index, members } = inGroup(slot, count, flowers);
  const way = group % 2 === 0 ? 1 : -1;
  const local = inFlower(
    index,
    members,
    way * turnsAt(tick, DAISY.turnSeconds),
    way * turnsAt(tick, DAISY.heartSeconds),
  );
  const radius = Math.cos(Math.asin(0.51 / DAISY.shoulder)) * DAISY.shoulder + TIP;
  const apart = 2 * radius + 1;
  return {
    x: ((group - (flowers - 1) / 2) * apart + local.x) * room,
    y: TOP - radius * room + local.y * room,
  };
}

// The chevrons.

/**
 * "chevrons": squadrons of five, each one a V with its point down at Seven, side by side. A large block has more rows:
 * the squadrons stand one behind the other, as the stripes on the sleeve of a sergeant. `across` and `up` are the steps
 * of an arm of the V, in rooms; `deep` is the distance of two rows of squadrons, and `apart` the free room between two
 * squadrons in a row.
 */
export const CHEVRONS = { size: 5, perRow: 4, across: 0.74, up: 0.72, deep: 1.8, apart: 2 };

/** The places in a squadron: the point, then the two arms. */
const CHEVRON_STEPS = [0, -1, 1, -2, 2] as const;

export function chevronPlace(slot: number, count: number, room: number): Point {
  const { across, up, deep, apart, size, perRow } = CHEVRONS;
  const squads = Math.ceil(count / size);
  const wide = 4 * across + apart;
  // A block of big ants has fewer squadrons side by side: the block stays in the field.
  const fitting = Math.floor(((FIELD.width - 40) / room - 1 + apart) / wide);
  const rows = Math.ceil(squads / Math.min(perRow, fitting));
  const squad = Math.floor(slot / size);
  // The squadrons spread evenly over the rows.
  const { group: row, index, members: inRow } = inGroup(squad, squads, rows);
  const step = CHEVRON_STEPS[slot % size] ?? 0;
  const x = (index - (inRow - 1) / 2) * wide + step * across;
  return {
    x: x * room,
    y: Math.min(TOP, 330 + 2 * up * room) - (2 * up - Math.abs(step) * up + row * deep) * room,
  };
}

// The hourglass.

/**
 * "hourglass": rows from side to side, wide at the top, narrow in the middle, wide again at the bottom. It has 3, 5 or
 * 7 rows (`rows`: from this many members on).
 */
export const HOURGLASS = {
  rows: [
    { from: 26, rows: 7 },
    { from: 11, rows: 5 },
    { from: 0, rows: 3 },
  ],
  spacing: 1.12,
};

const HOURGLASSES = new Map<number, number[]>();

/** The members in each row of an hourglass of `count` members, from the top. */
export function hourglassRows(count: number): number[] {
  const known = HOURGLASSES.get(count);
  if (known !== undefined) return known;
  const rows = HOURGLASS.rows.find(({ from }) => count >= from)?.rows ?? 3;
  const half = (rows - 1) / 2;
  // The waist has one member, or two. Each row away from it is wider by the same step.
  const waist = count % 2 === 0 ? 2 : 1;
  const perSide = (count - waist) / 2;
  const weight = (half * (half + 1)) / 2;
  const widths = Array.from({ length: half }, (_, index) =>
    Math.max(Math.round((perSide * (index + 1)) / weight), 1),
  );
  // The widest row takes what is left.
  const inner = widths.slice(0, -1).reduce((sum, width) => sum + width, 0);
  widths[half - 1] = Math.max(Math.round(perSide - inner), 1);
  const plan = [...widths.toReversed(), waist, ...widths];
  HOURGLASSES.set(count, plan);
  return plan;
}

export function hourglassPlace(slot: number, count: number, room: number): Point {
  const widths = hourglassRows(count);
  let first = 0;
  let row = 0;
  while (slot >= first + (widths[row] ?? count)) {
    first += widths[row] ?? count;
    row += 1;
  }
  const width = widths[row] ?? 1;
  return {
    x: (slot - first - (width - 1) / 2) * HOURGLASS.spacing * room,
    y: TOP - row * room,
  };
}
