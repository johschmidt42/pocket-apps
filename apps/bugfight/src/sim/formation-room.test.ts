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
import { FLYBY, LOWEST_BODY } from "./motions.ts";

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

/** The names of the waves whose bodies come closer than the gap (with half a unit of rounding). */
const tooClose = (waves: { name: string; wave: Wave }[], seconds: number): string[] =>
  waves.filter(({ wave }) => leastGap(wave, seconds) < BODY_GAP - 1).map(({ name }) => name);

describe("the room between the members of a formation", () => {
  test.each(BLOCK_KINDS)(
    "each formation with each motion keeps the room between two %s ants, at each time",
    (kind) => {
      const waves = BLOCK_FORMATIONS.flatMap((formation) =>
        BLOCK_MOTIONS.map((motion) => ({
          name: `${formation} ${motion}`,
          wave: blockWith(kind, { formation, motion }),
        })),
      );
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

  test.each(BLOCK_KINDS)(
    "a block of %s ants keeps each body in the field: in a flyby only while it holds over the field, in the lanes only from top to bottom",
    (kind) => {
      const out: string[] = [];
      for (const formation of BLOCK_FORMATIONS) {
        for (const motion of BLOCK_MOTIONS) {
          const wave = blockWith(kind, { formation, motion });
          const radius = bodyOf(kind).radius;
          for (let tick = 0; tick <= 20 * TICKS_PER_SECOND; tick += TICKS_PER_SECOND / 4) {
            if (motion === "flyby" && !holding(tick)) continue;
            // It stays over the bottom part of the field, where Seven flies: a dive comes near, not down to him.
            // The rows of the lanes leave the field at the sides and come back at the other side.
            const outside = placesOf(wave, tick).some(
              (place) =>
                (motion !== "lanes" && Math.abs(place.x) + radius > FIELD.width / 2) ||
                place.y + radius > FIELD.height / 2 ||
                place.y - radius < LOWEST_BODY,
            );
            if (outside) out.push(`${kind} ${formation} ${motion}`);
          }
        }
      }
      expect(out).toEqual([]);
    },
  );

  test.each(BLOCK_KINDS)(
    "with many %s ants (the free play with many enemies), no motion takes a body into the part of Seven",
    (kind) => {
      // A large squad or wheel can be lower than the line already at rest: then no motion takes it lower than at rest.
      const lowestOf = (wave: Wave) => {
        let lowest = Infinity;
        for (let tick = 0; tick <= 20 * TICKS_PER_SECOND; tick += TICKS_PER_SECOND / 4) {
          for (const place of placesOf(wave, tick)) lowest = Math.min(lowest, place.y);
        }
        return lowest - bodyOf(kind).radius;
      };
      const out = BLOCK_PATTERNS.filter((pattern) => {
        const many = waveOfChoices([CHOICE_OF[kind]], 1.5);
        const atRest = lowestOf(withPattern(many, { ...pattern, motion: "sway" }));
        return lowestOf(withPattern(many, pattern)) < Math.min(LOWEST_BODY, atRest) - 1;
      });
      expect(out).toEqual([]);
    },
  );

  test("the room of a kind is its two radii and the gap", () => {
    expect(roomOf("ant")).toBe(2 * bodyOf("ant").radius + BODY_GAP);
    expect(roomOf("carpenter")).toBeGreaterThan(roomOf("fireant"));
  });
});
