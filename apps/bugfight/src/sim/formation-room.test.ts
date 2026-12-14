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
import {
  BLOCK_PATTERNS,
  groupOf,
  WAVES,
  withMoves,
  withPattern,
  type EnemyChoice,
  type Wave,
} from "../content/waves.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { blockStarts, placeOf, type BlockStart } from "./formations.ts";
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
} as const satisfies Record<BlockKind, EnemyChoice>;

/** The blocks of a wave with their places at the start, once for each wave: a test asks for them in each tick. */
const MEMBERS = new WeakMap<Wave, { kind: BlockKind; block: AntGroup; starts: BlockStart[] }[]>();
function membersOf(wave: Wave): { kind: BlockKind; block: AntGroup; starts: BlockStart[] }[] {
  const known = MEMBERS.get(wave);
  if (known !== undefined) return known;
  const members = BLOCK_KINDS.flatMap((kind) => {
    const block = groupOf(wave, kind);
    return block === undefined ? [] : [{ kind, block, starts: blockStarts(block, kind) }];
  });
  MEMBERS.set(wave, members);
  return members;
}

/** The places of all members of the blocks of a wave at a tick, each with its kind. */
function placesOf(wave: Wave, tick: number): { kind: BlockKind; x: number; y: number }[] {
  return membersOf(wave).flatMap(({ kind, block, starts }) =>
    starts.map((start) => ({ kind, ...placeOf(block, { ...start, kind, stateTicks: 0 }, tick) })),
  );
}

/**
 * The least room between two bodies at their places, over the first `seconds` of the wave: the gap that is left, up to
 * `BODY_GAP`. Two members that are farther apart from left to right than two of the largest bodies and the gap cannot
 * be too close: the test compares only nearer members (the places sorted from left to right). Else the test took more
 * than 5 seconds in the CI.
 */
const NEAR = 2 * Math.max(...BLOCK_KINDS.map((kind) => bodyOf(kind).radius)) + BODY_GAP;
function leastGap(wave: Wave, seconds: number): number {
  let least: number = BODY_GAP;
  for (let tick = 0; tick <= seconds * TICKS_PER_SECOND; tick += TICKS_PER_SECOND / 4) {
    if (crosses(wave, tick)) continue;
    const places = placesOf(wave, tick).sort((a, b) => a.x - b.x);
    for (let index = 0; index < places.length; index++) {
      const one = places[index]!;
      for (let other = index + 1; other < places.length; other++) {
        const two = places[other]!;
        if (two.x - one.x >= NEAR) break;
        const between = Math.hypot(one.x - two.x, one.y - two.y);
        least = Math.min(least, between - bodyOf(one.kind).radius - bodyOf(two.kind).radius);
      }
    }
  }
  return least;
}

/** True while a block that flies by holds over the field. */
function holding(tick: number): boolean {
  const { inSeconds, holdSeconds, outSeconds, awaySeconds } = FLYBY;
  const at = (tick / TICKS_PER_SECOND) % (inSeconds + holdSeconds + outSeconds + awaySeconds);
  return at >= inSeconds && at <= inSeconds + holdSeconds;
}

/** The free-play wave of a kind, with a pattern for its block. */
const blockWith = (kind: BlockKind, pattern: Partial<AntGroup>): Wave =>
  withPattern(WAVES[CHOICE_OF[kind]], pattern);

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

describe("the room between the members of a formation", () => {
  test.each(PAIRS)(
    "the formation $formation with each motion keeps the room between two of the kind $kind, at each time",
    ({ kind, formation }) => {
      const waves = BLOCK_MOTIONS.map((motion) => ({
        name: `${formation} ${motion}`,
        wave: blockWith(kind, { formation, motion }),
      }));
      expect(tooClose(waves, 20)).toEqual([]);
    },
  );

  test.each(BLOCK_KINDS)(
    "the patterns of the free play keep the room between %s ants, with few and with many members",
    (kind) => {
      const waves = [0.5, 1.5].flatMap((amount) =>
        BLOCK_PATTERNS.map((pattern) => ({
          name: `${kind} ${String(amount)} ${JSON.stringify(pattern)}`,
          wave: withPattern(waveOfChoices([CHOICE_OF[kind]], amount), pattern),
        })),
      );
      expect(tooClose(waves, 12)).toEqual([]);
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

  test.each(PAIRS)(
    "a block of the kind $kind in the formation $formation keeps each body in the field, with few, usual and many members: in a flyby only while it holds over the field, in the lanes only from top to bottom",
    ({ kind, formation }) => {
      const out: string[] = [];
      const radius = bodyOf(kind).radius;
      for (const amount of [0.5, 1, 1.5]) {
        const scaled = waveOfChoices([CHOICE_OF[kind]], amount);
        for (const motion of BLOCK_MOTIONS) {
          const wave = withPattern(scaled, { formation, motion });
          for (let tick = 0; tick <= 20 * TICKS_PER_SECOND; tick += TICKS_PER_SECOND / 4) {
            if (motion === "flyby" && !holding(tick)) continue;
            // It stays over the bottom part of the field, where Seven flies: a dive comes near, not down to him.
            // The rows of the lanes leave the field at the sides and come back at the other side.
            const outside = placesOf(wave, tick).some(
              (place) =>
                (motion !== "lanes" && Math.abs(place.x) + radius > FIELD.width / 2 + ROUNDING) ||
                place.y + radius > FIELD.height / 2 + ROUNDING ||
                place.y - radius < LOWEST_BODY - ROUNDING,
            );
            if (outside) {
              out.push(`${kind} ${String(amount)} ${formation} ${motion}`);
              break;
            }
          }
        }
      }
      expect(out).toEqual([]);
    },
  );

  test("the room of a kind is its two radii and the gap", () => {
    expect(roomOf("ant")).toBe(2 * bodyOf("ant").radius + BODY_GAP);
    expect(roomOf("carpenter")).toBeGreaterThan(roomOf("fireant"));
  });
});
