import { describe, expect, test } from "vitest";
import { CAMPAIGN_LEVELS, wavesOfLevel } from "../content/campaign.ts";
import {
  BAND_MOTIONS,
  BLOCK_FORMATIONS,
  BLOCK_KINDS,
  BLOCK_MOTIONS,
  BODY_GAP,
  bodyOf,
  roomOf,
  type AntGroup,
  type BlockKind,
} from "../content/enemies.ts";
import { waveOfChoices } from "../content/rounds.ts";
import { groupOf, withMoves, withPattern, type EnemyChoice, type Wave } from "../content/waves.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { blockStarts, placeOf, type InBlock } from "./formations.ts";
import { FLYBY, isCrossing, LOWEST_BODY } from "./motions.ts";

// The rule of the room (the user, 2026-12-10: the ants were sometimes much too close): no two members of a formation
// come closer than their bodies and the gap (`BODY_GAP`), at each time, for each pattern and each kind. Also the
// blocks of a mixed wave keep it to each other.

/** The choice of the enemies of each kind of a block. */
const CHOICE_OF = {
  ant: "ants",
  carpenter: "carpenters",
  fireant: "fireants",
  leafcutter: "leafcutters",
  woodant: "woodants",
  kamikaze: "kamikazes",
  hoverfly: "hoverflies",
  mealybug: "mealybugs",
} as const satisfies Record<BlockKind, EnemyChoice>;

/** The blocks of a wave with their members, once for each wave: a test asks for them in each tick. */
type Blocks = { kind: BlockKind; block: AntGroup; members: InBlock[] }[];
const MEMBERS = new WeakMap<Wave, Blocks>();
function membersOf(wave: Wave): Blocks {
  const known = MEMBERS.get(wave);
  if (known !== undefined) return known;
  const blocks = BLOCK_KINDS.flatMap((kind) => {
    const block = groupOf(wave, kind);
    if (block === undefined) return [];
    const members = blockStarts(block, kind).map(({ column, row, side }) => ({
      kind,
      column,
      row,
      side,
      stateTicks: 0,
    }));
    return [{ kind, block, members }];
  });
  MEMBERS.set(wave, blocks);
  return blocks;
}

/**
 * The places of all members of the blocks of a wave at a tick, in arrays that the next call uses again: `x`, `y` and the
 * radius of each body. The tests ask for millions of places: an object for each of them took half of their time.
 */
const MOST = 400;
const PLACES = {
  count: 0,
  x: new Float64Array(MOST),
  y: new Float64Array(MOST),
  radius: new Float64Array(MOST),
};
function placesOf(wave: Wave, tick: number): typeof PLACES {
  let count = 0;
  for (const { kind, block, members } of membersOf(wave)) {
    const { radius } = bodyOf(kind);
    for (const member of members) {
      const place = placeOf(block, member, tick);
      PLACES.x[count] = place.x;
      PLACES.y[count] = place.y;
      PLACES.radius[count] = radius;
      count += 1;
    }
  }
  if (count > MOST) throw new Error("The arrays of the places are too short.");
  PLACES.count = count;
  return PLACES;
}

/** The least room between two bodies: the gap that is left, up to `BODY_GAP`. Only near ones need their true distance. */
function gapIn({ count, x, y, radius }: typeof PLACES): number {
  let least: number = BODY_GAP;
  for (let one = 0; one < count; one++) {
    const oneX = x[one]!;
    const oneY = y[one]!;
    const oneRadius = radius[one]!;
    for (let two = one + 1; two < count; two++) {
      const bodies = oneRadius + radius[two]!;
      const dx = oneX - x[two]!;
      const dy = oneY - y[two]!;
      const near = dx * dx + dy * dy;
      if (near < (bodies + least) ** 2) least = Math.sqrt(near) - bodies;
    }
  }
  return least;
}

/** The times at which a test looks at a wave: four in each second. */
const ticksIn = (seconds: number): number[] =>
  Array.from({ length: seconds * 4 + 1 }, (_, step) => (step * TICKS_PER_SECOND) / 4);

/** The least room between two bodies at their places, over the first `seconds` of the wave. */
function leastGap(wave: Wave, seconds: number): number {
  const gaps = ticksIn(seconds)
    .filter((tick) => !crosses(wave, tick))
    .map((tick) => gapIn(placesOf(wave, tick)));
  return Math.min(BODY_GAP, ...gaps);
}

/** True while a block that flies by holds over the field. */
function holding(tick: number): boolean {
  const { inSeconds, holdSeconds, outSeconds, awaySeconds } = FLYBY;
  const at = (tick / TICKS_PER_SECOND) % (inSeconds + holdSeconds + outSeconds + awaySeconds);
  return at >= inSeconds && at <= inSeconds + holdSeconds;
}

/**
 * True while a block of the wave flies through itself: in "scatter", the members burst apart and come together again,
 * as a swarm. On these two short flights they cross each other, as on some ways in. At their places and in the cloud,
 * they keep their room.
 */
const crosses = (wave: Wave, tick: number): boolean =>
  membersOf(wave).some(({ block }) => isCrossing(block.motion, tick));

/** Some motions use their room to its very edge: the last digit of a sum is then a little over it. */
const ROUNDING = 1e-6;

/** The names of the waves whose bodies come closer than the gap (with half a unit of rounding). */
const tooClose = (waves: { name: string; wave: Wave }[], seconds: number): string[] =>
  waves.filter(({ wave }) => leastGap(wave, seconds) < BODY_GAP - 1).map(({ name }) => name);

/** Each kind with each formation. One test for each pair: a test of a whole kind took too long for the CI. */
const PAIRS = BLOCK_KINDS.flatMap((kind) =>
  BLOCK_FORMATIONS.map((formation) => ({ kind, formation })),
);

/** True if a body of the wave is out of its part of the field, or under it, where Seven flies. */
function outside({ count, x, y, radius }: typeof PLACES, inLanes: boolean): boolean {
  for (let one = 0; one < count; one++) {
    const body = radius[one]!;
    // The rows of the lanes leave the field at the sides and come back at the other side.
    if (!inLanes && Math.abs(x[one]!) + body > FIELD.width / 2 + ROUNDING) return true;
    if (y[one]! + body > FIELD.height / 2 + ROUNDING) return true;
    // It stays over the bottom part of the field, where Seven flies: a dive comes near, not down to him.
    if (y[one]! - body < LOWEST_BODY - ROUNDING) return true;
  }
  return false;
}

describe("the room between the members of a formation", () => {
  // One test for both rules: they need the same places, and these take nearly all of the time (2026-12-14: before, this
  // file took 55 s in the CI). The patterns of the
  // free play are pairs of these formations and motions: they need no own test.
  test.each(PAIRS)(
    "the formation $formation of the kind $kind with each motion, with usual, few and many members: each two keep their room, and each body stays in the field (in a flyby only while it holds over the field, in the lanes only from top to bottom)",
    ({ kind, formation }) => {
      const wrong = new Set<string>();
      for (const amount of [1, 0.5, 1.5]) {
        const scaled = waveOfChoices([CHOICE_OF[kind]], amount);
        for (const motion of BLOCK_MOTIONS) {
          const wave = withPattern(scaled, { formation, motion });
          const name = `${kind} ${String(amount)} ${formation} ${motion}`;
          for (const tick of ticksIn(20)) {
            const places = placesOf(wave, tick);
            if (!crosses(wave, tick) && gapIn(places) < BODY_GAP - 1) wrong.add(`${name}: room`);
            if (motion === "flyby" && !holding(tick)) continue;
            if (outside(places, motion === "lanes")) wrong.add(`${name}: field`);
          }
        }
      }
      expect([...wrong].join()).toBe("");
    },
  );

  test("the blocks of each mixed wave of the campaign keep the room to each other, at each time", () => {
    const waves = CAMPAIGN_LEVELS.flatMap(({ level }) =>
      wavesOfLevel(level).map((wave, index) => ({ name: `${level.id} ${String(index)}`, wave })),
    );
    expect(tooClose(waves, 20)).toEqual([]);
  });

  test("three blocks in their bands keep the room with each motion of the bands, also with many members", () => {
    const mixes = [
      ["ants", "fireants", "leafcutters"],
      ["woodants", "leafcutters", "carpenters"],
      ["kamikazes", "carpenters", "ants"],
      ["hoverflies", "fireants", "kamikazes"],
    ] as const;
    const waves = [1, 1.5].flatMap((amount) =>
      mixes.flatMap((choices) =>
        BAND_MOTIONS.map((motion) => ({
          name: `${choices.join()} ${String(amount)} ${motion}`,
          wave: withMoves(waveOfChoices([...choices], amount), { entry: "corners", motion }),
        })),
      ),
    );
    expect(tooClose(waves, 20)).toEqual([]);
  });

  test("the room of a kind is its two radii and the gap", () => {
    expect(roomOf("ant")).toBe(2 * bodyOf("ant").radius + BODY_GAP);
    expect(roomOf("carpenter")).toBeGreaterThan(roomOf("fireant"));
  });
});
