import { describe, expect, test } from "vitest";
import { COURTIER, PUPA } from "../content/flylord.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import {
  callCourtiers,
  courtierLine,
  courtiersLeave,
  hatchFlies,
  moveCourtier,
} from "./courtiers.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { hurt } from "./hits.ts";
import { movePupa, pupaeHatch, rollPupae } from "./pupae.ts";
import type { SimEvent } from "./events.ts";
import { createState, type Courtier, type Enemy, type GameState, type Pupa } from "./state.ts";

/** A field with Seven at his usual place, and no enemy. */
function field(): GameState {
  const state = createState(1, BOSS_WAVES.flylord);
  state.enemies = [];
  Object.assign(state.player, { x: 0, y: -250 });
  return state;
}

const courtiersOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is Courtier => enemy.kind === "courtier");
const pupaeOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is Pupa => enemy.kind === "pupa");

/** Moves an enemy for some ticks, as the step does. */
function run<Kind extends Enemy>(enemy: Kind, move: (enemy: Kind) => void, seconds: number): void {
  for (let tick = 0; tick < ticksOf(seconds); tick++) {
    enemy.stateTicks += 1;
    move(enemy);
  }
}

describe("the courtiers", () => {
  test("a wave has no courtiers and no pupae at its start", () => {
    const { enemies } = createState(1, BOSS_WAVES.flylord);
    expect(enemies.map(({ kind }) => kind)).toEqual(["flylord"]);
  });

  test("they fly in a ring around their king, then one after the other blinks, darts at Seven and is gone", () => {
    const state = field();
    callCourtiers(state, { x: 0, y: 230 }, 3);
    const [first, second] = courtiersOf(state);
    expect(courtiersOf(state)).toHaveLength(3);
    expect(new Set(courtiersOf(state).map(({ id }) => id)).size).toBe(3);
    const move = (courtier: Courtier) => {
      moveCourtier(state, courtier);
    };
    run(first!, move, 1);
    run(second!, move, 1);
    expect(Math.hypot(first!.x, first!.y - 230)).toBeCloseTo(COURTIER.ring);
    expect(courtierLine(first!)).toBeNull();
    run(first!, move, COURTIER.firstSeconds - 1);
    run(second!, move, COURTIER.firstSeconds - 1);
    expect(first!.state).toBe("blinking");
    expect(second!.state).toBe("circling");
    expect(courtierLine(first!)).toBe(first);
    run(first!, move, COURTIER.blinkSeconds);
    expect(first!.state).toBe("darting");
    courtiersLeave(state);
    expect(courtiersOf(state)).toHaveLength(3);
    run(first!, move, 2.5);
    courtiersLeave(state);
    expect(courtiersOf(state)).not.toContain(first);
  });

  test("two fly out of a pupa, to its two sides, and stretch their wings before they blink", () => {
    const state = field();
    hatchFlies(state, { x: 100, y: 0 });
    for (const courtier of courtiersOf(state)) {
      run(
        courtier,
        (each) => {
          moveCourtier(state, each);
        },
        COURTIER.hatchSeconds,
      );
    }
    const [right, left] = courtiersOf(state);
    expect([right!.x, left!.x]).toEqual([170, 30]);
    expect(right!.state).toBe("blinking");
  });
});

describe("the pupae", () => {
  test("they roll out of the cake to columns around Seven, in the field", () => {
    const state = field();
    state.player.x = 700;
    rollPupae(state, 3);
    const pupae = pupaeOf(state);
    expect(pupae.map(({ x }) => x)).toEqual([-110, 0, 110]);
    expect(pupae.every(({ homeX }) => Math.abs(homeX) <= 670)).toBe(true);
    const [first] = pupae;
    run(first!, movePupa, PUPA.spreadSeconds);
    expect(Math.abs(first!.x - first!.homeX)).toBeLessThanOrEqual(PUPA.swing);
    expect(first!.y).toBeLessThan(PUPA.startY - 150);
    expect(first!.state).toBe("rolling");
    run(first!, movePupa, PUPA.hatchSeconds - PUPA.spreadSeconds - PUPA.warnSeconds);
    expect(first!.state).toBe("trembling");
  });

  test("one that nobody breaks hatches into two flies; a broken one does not", () => {
    const state = field();
    rollPupae(state, 2);
    const [ripe, broken] = pupaeOf(state);
    const events: SimEvent[] = [];
    pupaeHatch(state, pupaeOf(state), events);
    expect(events).toEqual([]);
    hurt(state, broken!, PUPA.hitPoints, []);
    ripe!.age = ticksOf(PUPA.hatchSeconds);
    pupaeHatch(state, [ripe!], events);
    expect(events).toEqual([{ type: "flylord-hatch", x: ripe!.x, y: ripe!.y }]);
    expect(courtiersOf(state)).toHaveLength(PUPA.flies);
    expect(state.enemies).not.toContain(ripe);
  });

  test("one that rolls out of the field is gone without flies", () => {
    const state = field();
    rollPupae(state, 1);
    pupaeOf(state)[0]!.y = -700;
    pupaeHatch(state, pupaeOf(state), []);
    expect(state.enemies).toEqual([]);
  });
});
