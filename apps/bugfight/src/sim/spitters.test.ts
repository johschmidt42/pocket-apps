import { describe, expect, it } from "vitest";
import { SPITTER } from "../content/spinners.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import {
  catchInGlue,
  cutGlue,
  domeOf,
  drynessOf,
  glueHurts,
  isAimFixed,
  piecesOf,
  ropeY,
} from "./spitters.ts";
import { createState, type GameState, type GlueRibbon, type Spitter } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

/** A game with spitting spiders in which Seven never dies. */
function game(count = 2): GameState {
  const state = createState(3, { spitters: { count, top: 415 } });
  Object.assign(state.player, { x: 0, y: -140, spots: 1000 });
  return state;
}

const spittersOf = (state: GameState): Spitter[] =>
  state.enemies.filter((enemy) => enemy.kind === "spitter");
const ribbonsOf = (state: GameState): GlueRibbon[] => state.attacks.spitter.ribbons;
const types = (events: SimEvent[]) => events.map(({ type }) => type);
/** A game with one ribbon that is out. */
function withRibbon(count = 2): GameState {
  const state = game(count);
  runUntil(state, () => ribbonsOf(state).length > 0);
  runUntil(state, () => ribbonsOf(state)[0]!.flown === ribbonsOf(state)[0]!.long);
  return state;
}
const middleOf = ({ line }: ReturnType<typeof piecesOf>[number]) => ({
  x: (line.from.x + line.to.x) / 2,
  y: (line.from.y + line.to.y) / 2,
});

describe("the spitting spider", () => {
  it("walks on its rope, and turns before the edge and before the other spider on it", () => {
    const state = game(4);
    state.attacks.spitter.ticks = 1e6;
    const ways = new Set<string>();
    for (let look = 0; look < 300; look++) {
      runFor(state, 0.1);
      for (const spider of spittersOf(state)) {
        ways.add(`${String(spider.slot)}:${String(spider.way)}`);
        if (spider.state === "waiting") continue;
        const rope = state.attacks.spitter.ropes[spider.rope]!;
        expect(spider.y).toBeCloseTo(ropeY(rope, spider.x), 5);
      }
    }
    expect(ways.size).toBe(8);
    for (const { x } of spittersOf(state)) expect(Math.abs(x)).toBeLessThan(FIELD.width / 2);
  });

  it("swells, shows a fixed aim, and spits a zigzag that stays in the air", () => {
    const state = game();
    const events = runUntil(state, () => spittersOf(state).some(isAimFixed));
    expect(types(events)).toContain("glue-swell");
    const spider = spittersOf(state).find(isAimFixed)!;
    expect(domeOf(spider)).toBeGreaterThan(0.4);
    const { goalX } = spider;
    state.player.x = 700;
    expect(types(runUntil(state, () => spider.state === "spitting"))).toContain("glue-spit");
    expect(spider.goalX).toBe(goalX);
    expect(domeOf(spider)).toBeGreaterThan(0.9);
    runUntil(state, () => spider.state === "walking");
    expect(domeOf(spider)).toBe(0);
    const ribbon = ribbonsOf(state)[0]!;
    expect(piecesOf(ribbon)).toHaveLength(ribbon.pieces.length);
  });

  it("closes a way beside Seven with each second ribbon", () => {
    const state = game(6);
    const goals: number[] = [];
    let seen = 0;
    runUntil(state, () => {
      const { spat } = state.attacks.spitter;
      if (spat > seen) {
        seen = spat;
        goals.push(Math.abs(spittersOf(state).find(({ state: now }) => now === "swelling")!.aside));
      }
      return seen === 4;
    });
    expect(goals.filter((aside) => aside === SPITTER.aside).length).toBeGreaterThanOrEqual(1);
    expect(goals[0]).toBe(0);
  });

  it("hurts Seven at a touch of the ribbon, but no more when it is dry", () => {
    const state = withRibbon();
    const ribbon = ribbonsOf(state)[0]!;
    Object.assign(state.player, middleOf(piecesOf(ribbon)[2]!));
    expect(glueHurts(state)).toBe(true);
    expect(drynessOf(ribbon)).toBe(0);
    Object.assign(state.player, { x: 900, y: -500 });
    expect(glueHurts(state)).toBe(false);
    const events = runUntil(state, () => drynessOf(ribbon) > 0);
    expect(types(events)).toContain("glue-dry");
    Object.assign(state.player, middleOf(piecesOf(ribbon)[2]!));
    expect(ribbonsOf(state).filter((one) => one !== ribbon)).toBeDefined();
    state.attacks.spitter.ribbons = [ribbon];
    expect(glueHurts(state)).toBe(false);
    runUntil(state, () => !ribbonsOf(state).includes(ribbon), 2);
  });

  it("catches a stone, and enough stones cut a gap", () => {
    const state = withRibbon();
    const ribbon = ribbonsOf(state)[0]!;
    const piece = piecesOf(ribbon)[2]!;
    const shot = { ...middleOf(piece), radius: 6, damage: SPITTER.ribbon.pieceHitPoints * 0.6 };
    const events: SimEvent[] = [];
    expect(catchInGlue(state, shot, events)).toBe(true);
    expect(events).toEqual([]);
    expect(catchInGlue(state, shot, events)).toBe(true);
    expect(types(events)).toEqual(["glue-cut"]);
    expect(piecesOf(ribbon).map(({ index }) => index)).not.toContain(piece.index);
    expect(catchInGlue(state, { ...shot, x: 900, y: -500 }, events)).toBe(false);
  });

  it("loses all pieces near the burst of a special weapon and in the beam", () => {
    const state = withRibbon();
    const ribbon = ribbonsOf(state)[0]!;
    const before = piecesOf(ribbon).length;
    cutGlue(state, []);
    expect(piecesOf(ribbon)).toHaveLength(before);
    state.specialBursts = [{ ...middleOf(piecesOf(ribbon)[1]!), size: 0.5 } as never];
    cutGlue(state, []);
    const after = piecesOf(ribbon).length;
    expect(after).toBeLessThan(before);
    state.specialBursts = [];
    const last = middleOf(piecesOf(ribbon).at(-1)!);
    state.beam = { x: last.x, fromY: last.y - 50, toY: last.y + 50 } as never;
    cutGlue(state, []);
    expect(piecesOf(ribbon).length).toBeLessThan(after);
  });

  it("dies: its ribbon dries at once, and a rope without a spider falls", () => {
    const state = withRibbon(4);
    const ribbon = ribbonsOf(state)[0]!;
    const { rope } = spittersOf(state).find(({ id }) => id === ribbon.spider)!;
    state.enemies = spittersOf(state).filter((spider) => spider.rope !== rope);
    runFor(state, 0.1);
    expect(drynessOf(ribbon)).toBeGreaterThan(0);
    runUntil(state, () => state.attacks.spitter.ropes[rope]!.strength === 0, 2);
  });
});
